/**
 * Estado do treino ativo para a interface, espelho do SQLite.
 *
 * Toda ação grava primeiro no banco (`repository.ts`) e só então atualiza o estado; ao abrir, o
 * `hydrate()` relê do banco. O tempo (duração, descanso) não é guardado aqui: a tela calcula a
 * partir de `startedAt` e `restEndsAt` com o relógio (`useNow`).
 */
import { create } from 'zustand';

import { PROFILE_CACHE_KEY } from '@/features/profile/queries';
import type { UserProfileResponse } from '@/features/profile/types';
import type { WorkoutResponse } from '@/features/workouts/types';
import { readCache } from '@/lib/db/cache';
import {
  cancelScheduledNotification,
  ensureNotificationPermission,
  scheduleRestEnd,
} from '@/lib/notifications';
import { syncPendingUploads } from '@/lib/sync/pendingQueue';
import { generateUuid } from '@/utils/uuid';

import { readLastPerformance } from './lastPerformance';
import { buildWorkoutSessionPayload, validateWorkoutSessionPayload } from './logic/payload';
import { resolveRestSeconds } from './logic/restDuration';
import { adjust, restEndsAtFrom } from './logic/restTimer';
import type { ParsedRowInputs } from './logic/rowInputs';
import { orderedExercises, type SessionRow } from './logic/sessionRows';
import * as repository from './repository';
import type {
  ActiveSession,
  CompletedSet,
  CompletedSetPatch,
  CreateWorkoutSessionRequest,
  LastPerformanceResponse,
  RowDraft,
  SessionDraft,
  WorkoutSessionResponse,
} from './types';

/** Valores já validados de uma linha (`parseRowInputs`). */
export type CompletedValues = Omit<Extract<ParsedRowInputs, { ok: true }>, 'ok'>;

export type SessionStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Situação do envio do treino recém-finalizado. */
export type FinishedUpload =
  | { status: 'sending' }
  | { status: 'synced'; response: WorkoutSessionResponse }
  /** Ficou na fila (sem rede ou servidor fora): vai quando der. */
  | { status: 'pending' }
  /** A API recusou (4xx): fica na fila, parado, até o usuário pedir de novo. */
  | { status: 'rejected'; error: string };

/** Treino que acabou de ser finalizado, para o resumo. Só em memória. */
export interface FinishedSession {
  payload: CreateWorkoutSessionRequest;
  upload: FinishedUpload;
  workoutName: string;
  /** Nome de cada exercício (`exerciseId` → nome), da ficha usada no treino. */
  exerciseNames: Record<number, string>;
}

export type FinishOutcome =
  { ok: true; payload: CreateWorkoutSessionRequest } | { ok: false; errors: string[] };

interface ActiveSessionState {
  status: SessionStatus;
  session: ActiveSession | null;
  /** Séries concluídas, em ordem de conclusão. */
  sets: CompletedSet[];
  /** Descanso padrão do perfil gravado no aparelho (`null` sem perfil). */
  profileRestSeconds: number | null;
  finished: FinishedSession | null;

  /** Relê o treino em andamento do SQLite. */
  hydrate: () => Promise<void>;
  /** Começa um treino com a ficha (já lida do cache/API). Se já há um em andamento, mantém ele. */
  start: (workout: WorkoutResponse, now?: Date) => Promise<void>;
  /** Preenche as dicas do treino que começou sem elas. As que já existem não mudam. */
  fillLastPerformance: (lastPerformance: LastPerformanceResponse[]) => Promise<void>;
  /** Conclui a linha e dispara o descanso do exercício. */
  completeSet: (row: SessionRow, values: CompletedValues, now?: Date) => Promise<void>;
  /** Corrige os campos informados de uma série já concluída. */
  updateSet: (rowKey: string, patch: CompletedSetPatch) => Promise<void>;
  undoSet: (rowKey: string) => Promise<void>;
  setRowDraft: (rowKey: string, draft: RowDraft) => Promise<void>;
  addExtraRow: (workoutExerciseId: number) => Promise<void>;
  removeExtraRow: (workoutExerciseId: number) => Promise<void>;
  /** −15 s / +15 s: cancela o aviso agendado e agenda outro. */
  adjustRest: (deltaSeconds: number, now?: Date) => Promise<void>;
  /** Pular ou dispensar o aviso de "descanso terminado". */
  clearRest: () => Promise<void>;
  discard: () => Promise<void>;
  /** Monta o payload, valida e põe na fila. O envio é de quem chamou (`syncPendingUploads`). */
  finish: (now?: Date, observations?: string | null) => Promise<FinishOutcome>;
  setFinishedUpload: (clientId: string, upload: FinishedUpload) => void;
  clearFinished: () => void;
}

const initialState = {
  status: 'idle' as SessionStatus,
  session: null,
  sets: [],
  profileRestSeconds: null,
  finished: null,
};

async function readProfileRestSeconds(): Promise<number | null> {
  try {
    const cached = await readCache<UserProfileResponse | null>(PROFILE_CACHE_KEY);
    return cached?.data?.defaultRestTimeSeconds ?? null;
  } catch {
    return null;
  }
}

function restSecondsFor(
  session: ActiveSession,
  workoutExerciseId: number,
  profileRestSeconds: number | null,
): number {
  const exercise = session.workout.exercises.find((item) => item.id === workoutExerciseId);
  return resolveRestSeconds(exercise?.restSeconds, profileRestSeconds);
}

export const useActiveSessionStore = create<ActiveSessionState>()((set, get) => {
  /** Grava o rascunho e atualiza o estado. */
  const writeDraft = async (draft: SessionDraft) => {
    const { session } = get();
    if (!session) {
      return;
    }
    set({ session: { ...session, draft } });
    await repository.saveDraft(draft);
  };

  /** Troca o descanso: cancela o aviso anterior, agenda o novo e grava os dois no banco. */
  const replaceRest = async (restEndsAt: Date | null) => {
    const { session } = get();
    if (!session) {
      return;
    }
    await cancelScheduledNotification(session.restNotificationId);
    const notificationId = restEndsAt ? await scheduleRestEnd(restEndsAt) : null;
    const restEndsAtIso = restEndsAt ? restEndsAt.toISOString() : null;
    await repository.saveRest(restEndsAtIso, notificationId);

    const current = get().session;
    if (current) {
      set({
        session: { ...current, restEndsAt: restEndsAtIso, restNotificationId: notificationId },
      });
    }
  };

  return {
    ...initialState,

    hydrate: async () => {
      if (get().status === 'idle') {
        set({ status: 'loading' });
      }
      try {
        const [loaded, profileRestSeconds] = await Promise.all([
          repository.loadActiveSession(),
          readProfileRestSeconds(),
        ]);
        set({
          status: 'ready',
          session: loaded?.session ?? null,
          sets: loaded?.sets ?? [],
          profileRestSeconds,
        });
      } catch {
        set({ status: 'error' });
      }
    },

    start: async (workout, now = new Date()) => {
      let started: boolean;
      try {
        started = await repository.startActiveSession({
          clientId: generateUuid(),
          workout,
          startedAt: now.toISOString(),
          lastPerformance: await readLastPerformance(workout.id),
        });
      } catch {
        // A tela mostra o erro com "Tentar de novo" (que relê do banco).
        set({ status: 'error' });
        return;
      }
      await get().hydrate();
      if (started) {
        // Pedida no primeiro treino; depois o sistema lembra a resposta.
        void ensureNotificationPermission();
      }
    },

    fillLastPerformance: async (lastPerformance) => {
      const { session } = get();
      if (!session || session.lastPerformance !== null) {
        return;
      }
      set({ session: { ...session, lastPerformance } });
      try {
        await repository.fillLastPerformance(session.clientId, lastPerformance);
      } catch {
        // Ficam só na memória: ao reabrir o treino, a tela busca de novo.
      }
    },

    completeSet: async (row, values, now = new Date()) => {
      const { session, sets, profileRestSeconds } = get();
      if (!session) {
        return;
      }

      const existing = sets.find((item) => item.rowKey === row.key);
      const order = existing?.order ?? sets.reduce((max, item) => Math.max(max, item.order), 0) + 1;
      const completed: CompletedSet = {
        rowKey: row.key,
        exerciseId: row.exerciseId,
        plannedSetId: row.plannedSetId,
        order,
        setType: row.setType,
        weight: values.weight,
        weightType: values.weightType,
        reps: values.reps,
        completedAt: now.toISOString(),
        observations: values.observations,
      };
      await repository.saveCompletedSet(session.clientId, completed);

      // O que estava digitado já virou série: o rascunho da linha sai.
      const { [row.key]: _removed, ...inputs } = session.draft.inputs;
      const draft = { ...session.draft, inputs };
      await repository.saveDraft(draft);

      const exerciseIndex = orderedExercises(session.workout).findIndex(
        (exercise) => exercise.id === row.workoutExerciseId,
      );
      if (exerciseIndex >= 0 && exerciseIndex !== session.currentExerciseIndex) {
        await repository.saveCurrentExerciseIndex(exerciseIndex);
      }

      set({
        sets: [...sets.filter((item) => item.rowKey !== row.key), completed].sort(
          (a, b) => a.order - b.order,
        ),
        session: {
          ...session,
          draft,
          currentExerciseIndex: exerciseIndex >= 0 ? exerciseIndex : session.currentExerciseIndex,
        },
      });

      const restSeconds = restSecondsFor(session, row.workoutExerciseId, profileRestSeconds);
      await replaceRest(restEndsAtFrom(now, restSeconds));
    },

    updateSet: async (rowKey, patch) => {
      const { session } = get();
      if (!session) {
        return;
      }
      await repository.updateCompletedSet(session.clientId, rowKey, patch);
      set({
        sets: get().sets.map((item) => (item.rowKey === rowKey ? { ...item, ...patch } : item)),
      });
    },

    undoSet: async (rowKey) => {
      const { session, sets } = get();
      if (!session) {
        return;
      }
      await repository.deleteCompletedSet(session.clientId, rowKey);
      set({ sets: sets.filter((item) => item.rowKey !== rowKey) });

      // A observação digitada volta para o rascunho: desfazer por engano não pode apagar o texto.
      const observations = sets.find((item) => item.rowKey === rowKey)?.observations;
      if (observations && session.draft.inputs[rowKey]?.observations === undefined) {
        await get().setRowDraft(rowKey, { observations });
      }
    },

    setRowDraft: async (rowKey, rowDraft) => {
      const { session } = get();
      if (!session) {
        return;
      }
      const previous = session.draft.inputs[rowKey] ?? {};
      await writeDraft({
        ...session.draft,
        inputs: { ...session.draft.inputs, [rowKey]: { ...previous, ...rowDraft } },
      });
    },

    addExtraRow: async (workoutExerciseId) => {
      const { session } = get();
      if (!session) {
        return;
      }
      const key = String(workoutExerciseId);
      await writeDraft({
        ...session.draft,
        extraRows: { ...session.draft.extraRows, [key]: (session.draft.extraRows[key] ?? 0) + 1 },
      });
    },

    removeExtraRow: async (workoutExerciseId) => {
      const { session } = get();
      if (!session) {
        return;
      }
      const key = String(workoutExerciseId);
      const count = session.draft.extraRows[key] ?? 0;
      if (count <= 0) {
        return;
      }
      await writeDraft({
        ...session.draft,
        extraRows: { ...session.draft.extraRows, [key]: count - 1 },
      });
    },

    adjustRest: async (deltaSeconds, now = new Date()) => {
      const { session } = get();
      if (!session?.restEndsAt) {
        return;
      }
      await replaceRest(adjust(session.restEndsAt, deltaSeconds, now));
    },

    clearRest: async () => {
      await replaceRest(null);
    },

    discard: async () => {
      const { session } = get();
      if (!session) {
        return;
      }
      await cancelScheduledNotification(session.restNotificationId);
      await repository.discardActiveSession(session.clientId);
      set({ session: null, sets: [], status: 'ready' });
    },

    finish: async (now = new Date(), observations = null) => {
      const { session, sets } = get();
      if (!session) {
        return { ok: false, errors: ['Nenhum treino em andamento.'] };
      }

      const payload = buildWorkoutSessionPayload({
        clientId: session.clientId,
        workoutId: session.workoutId,
        startedAt: session.startedAt,
        finishedAt: now,
        observations,
        sets,
      });
      const errors = validateWorkoutSessionPayload(payload, now);
      if (errors.length > 0) {
        return { ok: false, errors };
      }

      await cancelScheduledNotification(session.restNotificationId);
      await repository.finishActiveSession(payload);

      const exerciseNames: Record<number, string> = {};
      for (const exercise of session.workout.exercises) {
        exerciseNames[exercise.exerciseId] = exercise.exerciseName;
      }
      set({
        session: null,
        sets: [],
        status: 'ready',
        finished: {
          payload,
          upload: { status: 'sending' },
          workoutName: session.workout.name,
          exerciseNames,
        },
      });
      return { ok: true, payload };
    },

    setFinishedUpload: (clientId, upload) => {
      const { finished } = get();
      if (finished?.payload.clientId === clientId) {
        set({ finished: { ...finished, upload } });
      }
    },

    clearFinished: () => set({ finished: null }),
  };
});

/**
 * Finaliza o treino e já tenta enviar. O resultado do envio vai para `finished.upload`, que o
 * resumo mostra (recordes da API, "pendente" ou a recusa).
 */
export async function finishAndSync(now: Date = new Date()): Promise<FinishOutcome> {
  const store = useActiveSessionStore.getState();
  const outcome = await store.finish(now);
  if (!outcome.ok) {
    return outcome;
  }

  const { clientId } = outcome.payload;
  let upload: FinishedUpload = { status: 'pending' };
  try {
    const result = await syncPendingUploads();
    const sent = result.sent.find((item) => item.clientId === clientId);
    const failed = result.failed.find((item) => item.clientId === clientId);
    if (sent) {
      upload = { status: 'synced', response: sent.response as WorkoutSessionResponse };
    } else if (failed) {
      upload = { status: 'rejected', error: failed.error };
    }
  } catch {
    // Continua na fila; o próximo gatilho tenta de novo.
  }
  useActiveSessionStore.getState().setFinishedUpload(clientId, upload);
  return outcome;
}

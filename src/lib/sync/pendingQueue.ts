/**
 * Fila de envio de treinos e cardios (`pending_uploads`).
 *
 * Treino e cardio gravam só no aparelho. Ao finalizar, o payload entra na fila e o envio é tentado
 * na hora; sem sucesso, fica para depois. A fila é reprocessada ao abrir o app, ao voltar do
 * segundo plano e depois de cada finalização. Reenviar é seguro: a API deduplica por `clientId`.
 */
import { useQuery } from '@tanstack/react-query';

import { createCardioSession } from '@/features/cardio/api';
import type { CreateCardioSessionRequest } from '@/features/cardio/types';
import { createWorkoutSession } from '@/features/sessions/api';
import { lastPerformanceKeys, refreshLastPerformance } from '@/features/sessions/lastPerformance';
import { upgradeWorkoutPayload } from '@/features/sessions/logic/upgradePayload';
import type {
  CreateWorkoutSessionRequest,
  WorkoutSessionResponse,
} from '@/features/sessions/types';
import { useAuthStore } from '@/lib/auth/authStore';
import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { queryClient } from '@/lib/query/queryClient';

import {
  clearPendingUploadErrors,
  deletePendingUpload,
  incrementPendingUploadAttempts,
  insertPendingUpload,
  listPendingUploads,
  markPendingUploadError,
  type PendingUpload,
  type UploadKind,
} from './pendingStore';

export type { PendingUpload, UploadKind } from './pendingStore';

type Sender = (payload: unknown) => Promise<unknown>;

/**
 * Quem envia cada tipo. O payload foi montado e validado pela feature ao finalizar; o treino gravado
 * por uma versão antiga do app é convertido aqui, inclusive o que estava parado com erro.
 */
const senders: Record<UploadKind, Sender> = {
  workout: (payload) =>
    createWorkoutSession(upgradeWorkoutPayload(payload) as CreateWorkoutSessionRequest),
  cardio: (payload) => createCardioSession(payload as CreateCardioSessionRequest),
};

/** Chaves do TanStack Query. */
export const pendingUploadKeys = {
  all: ['pendingUploads'] as const,
};

/** Consultas que mudam quando uma sessão chega à API. */
const SYNCED_QUERY_KEYS = [
  ['dashboard'],
  ['workoutSessions'],
  ['cardioSessions'],
  ['exerciseProgress'],
  lastPerformanceKeys.all,
] as const;

export interface SentUpload {
  clientId: string;
  kind: UploadKind;
  /** Resposta da API (`WorkoutSessionResponse` ou `CardioSessionResponse`, conforme `kind`). */
  response: unknown;
}

export interface FailedUpload {
  clientId: string;
  kind: UploadKind;
  /** Mensagem em português, gravada em `last_error`. */
  error: string;
}

export interface ProcessResult {
  sent: SentUpload[];
  /** Recusadas pela API nesta rodada (4xx): ficam paradas até o usuário pedir de novo. */
  failed: FailedUpload[];
  /** A rodada parou por falta de rede. */
  offline: boolean;
  /** Não rodou: ninguém logado. */
  skipped: boolean;
}

export interface ProcessOptions {
  /** Inclui as entradas recusadas antes (o usuário viu o erro e pediu "Enviar agora"). */
  retryFailed?: boolean;
}

/** Põe um treino ou cardio finalizado na fila. Não envia: chame `syncPendingUploads` depois. */
export async function enqueue(kind: UploadKind, clientId: string, payload: unknown): Promise<void> {
  await insertPendingUpload(kind, clientId, payload);
  void queryClient.invalidateQueries({ queryKey: pendingUploadKeys.all });
}

/** O usuário desistiu de um envio recusado: sai da fila e do aparelho. */
export async function discardPendingUpload(clientId: string): Promise<void> {
  await deletePendingUpload(clientId);
  void queryClient.invalidateQueries({ queryKey: pendingUploadKeys.all });
}

type Outcome = 'sent' | 'rejected' | 'retryLater' | 'offline' | 'unauthorized';

/**
 * Classifica a falha do envio:
 * - rede: tenta de novo depois e para a rodada (as próximas também falhariam);
 * - 401/403: problema da sessão, não da entrada (o refresh recusado já desloga): para sem marcar;
 * - 408/429 e 5xx: servidor indisponível no momento, tenta de novo depois;
 * - demais 4xx (validação, ficha ou exercício inexistente): recusa definitiva.
 */
function classify(error: unknown): Exclude<Outcome, 'sent'> {
  if (error instanceof NetworkError) {
    return 'offline';
  }
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) {
      return 'unauthorized';
    }
    if (error.status === 408 || error.status === 429 || error.status >= 500) {
      return 'retryLater';
    }
    if (error.status >= 400) {
      return 'rejected';
    }
  }
  return 'retryLater';
}

async function runQueue({ retryFailed = false }: ProcessOptions): Promise<ProcessResult> {
  const result: ProcessResult = { sent: [], failed: [], offline: false, skipped: false };

  if (useAuthStore.getState().status !== 'signedIn') {
    return { ...result, skipped: true };
  }

  if (retryFailed) {
    await clearPendingUploadErrors();
  }

  const entries = await listPendingUploads();

  for (const entry of entries) {
    if (entry.lastError !== null) {
      continue;
    }

    const sender = senders[entry.kind];

    if (entry.payload === null) {
      const message = 'Os dados gravados no aparelho estão corrompidos.';
      await markPendingUploadError(entry.clientId, message);
      result.failed.push({ clientId: entry.clientId, kind: entry.kind, error: message });
      continue;
    }

    try {
      const response = await sender(entry.payload);
      await deletePendingUpload(entry.clientId);
      result.sent.push({ clientId: entry.clientId, kind: entry.kind, response });
    } catch (error) {
      const outcome = classify(error);

      if (outcome === 'rejected') {
        const message = getErrorMessage(error);
        await markPendingUploadError(entry.clientId, message);
        result.failed.push({ clientId: entry.clientId, kind: entry.kind, error: message });
        continue;
      }
      if (outcome === 'unauthorized') {
        break;
      }

      await incrementPendingUploadAttempts(entry.clientId);
      if (outcome === 'offline') {
        result.offline = true;
        break;
      }
    }
  }

  return result;
}

let inFlight: Promise<ProcessResult> | null = null;

/**
 * Envia a fila, em ordem. Sucesso remove a entrada e devolve a resposta; 4xx marca `last_error` e
 * pula a entrada nas próximas rodadas; rede e 5xx somam uma tentativa e mantêm.
 *
 * Uma rodada por vez: quem chamar durante uma rodada espera ela terminar e roda outra (a entrada
 * recém-finalizada pode ter chegado depois da leitura da fila).
 */
export async function processQueue(options: ProcessOptions = {}): Promise<ProcessResult> {
  while (inFlight) {
    await inFlight.catch(() => undefined);
  }
  const run = runQueue(options);
  inFlight = run;
  try {
    return await run;
  } finally {
    inFlight = null;
  }
}

/** `processQueue` + atualização das telas: a fila e, se algo chegou à API, dashboard e históricos. */
export async function syncPendingUploads(options: ProcessOptions = {}): Promise<ProcessResult> {
  try {
    const result = await processQueue(options);
    if (result.sent.length > 0) {
      await Promise.all(
        SYNCED_QUERY_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
      // Em segundo plano: o resumo do treino não espera as dicas do próximo.
      const workoutIds = result.sent
        .filter((item) => item.kind === 'workout')
        .map((item) => (item.response as WorkoutSessionResponse).workoutId);
      for (const workoutId of new Set(workoutIds)) {
        void refreshLastPerformance(workoutId);
      }
    }
    return result;
  } finally {
    void queryClient.invalidateQueries({ queryKey: pendingUploadKeys.all });
  }
}

export interface PendingUploadsState {
  entries: PendingUpload[];
  count: number;
  /** Entradas recusadas pela API, que esperam o usuário. */
  failed: PendingUpload[];
  isPending: boolean;
}

/** Fila de envio para a tela (contagem e lista). Lê o SQLite; não depende de rede. */
export function usePendingUploads(): PendingUploadsState {
  const query = useQuery({
    queryKey: pendingUploadKeys.all,
    queryFn: listPendingUploads,
    // Leitura local: roda mesmo sem conexão.
    networkMode: 'always',
    staleTime: 0,
  });
  const entries = query.data ?? [];

  return {
    entries,
    count: entries.length,
    failed: entries.filter((entry) => entry.lastError !== null),
    isPending: query.isPending,
  };
}

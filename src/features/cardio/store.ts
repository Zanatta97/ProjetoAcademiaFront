/**
 * Cardio em andamento para a interface, espelho do SQLite. O cronômetro não é guardado aqui: a tela
 * calcula de `startedAt` com o relógio (`useNow`).
 */
import { create } from 'zustand';

import { syncPendingUploads } from '@/lib/sync/pendingQueue';
import { generateUuid } from '@/utils/uuid';

import { buildCardioPayload, validateCardioPayload } from './logic/payload';
import * as repository from './repository';
import type { ActiveCardio, CardioSessionResponse, CreateCardioSessionRequest } from './types';

export type CardioStatus = 'idle' | 'loading' | 'ready' | 'error';

/** Situação do envio do cardio recém-finalizado. */
export type CardioUpload =
  | { status: 'sending' }
  | { status: 'synced'; response: CardioSessionResponse }
  | { status: 'pending' }
  | { status: 'rejected'; error: string };

export interface FinishedCardio {
  payload: CreateCardioSessionRequest;
  upload: CardioUpload;
}

export type CardioFinishOutcome =
  { ok: true; payload: CreateCardioSessionRequest } | { ok: false; errors: string[] };

interface ActiveCardioState {
  status: CardioStatus;
  cardio: ActiveCardio | null;
  /** Resumo curto do cardio recém-finalizado. Só em memória. */
  finished: FinishedCardio | null;
  hydrate: () => Promise<void>;
  start: (now?: Date) => Promise<void>;
  discard: () => Promise<void>;
  /** Monta, valida e põe na fila. O envio é de quem chamou (`finishCardioAndSync`). */
  finish: (now?: Date) => Promise<CardioFinishOutcome>;
  setFinishedUpload: (clientId: string, upload: CardioUpload) => void;
  clearFinished: () => void;
}

export const useActiveCardioStore = create<ActiveCardioState>()((set, get) => ({
  status: 'idle',
  cardio: null,
  finished: null,

  hydrate: async () => {
    if (get().status === 'idle') {
      set({ status: 'loading' });
    }
    try {
      set({ status: 'ready', cardio: await repository.loadActiveCardio() });
    } catch {
      set({ status: 'error' });
    }
  },

  start: async (now = new Date()) => {
    try {
      await repository.startActiveCardio({
        clientId: generateUuid(),
        startedAt: now.toISOString(),
      });
    } catch {
      set({ status: 'error' });
      return;
    }
    set({ finished: null });
    await get().hydrate();
  },

  discard: async () => {
    await repository.discardActiveCardio();
    set({ cardio: null, status: 'ready' });
  },

  finish: async (now = new Date()) => {
    const { cardio } = get();
    if (!cardio) {
      return { ok: false, errors: ['Nenhum cardio em andamento.'] };
    }
    const payload = buildCardioPayload({
      clientId: cardio.clientId,
      startedAt: cardio.startedAt,
      finishedAt: now,
    });
    const errors = validateCardioPayload(payload, now);
    if (errors.length > 0) {
      return { ok: false, errors };
    }
    await repository.finishActiveCardio(payload);
    set({ cardio: null, status: 'ready', finished: { payload, upload: { status: 'sending' } } });
    return { ok: true, payload };
  },

  setFinishedUpload: (clientId, upload) => {
    const { finished } = get();
    if (finished?.payload.clientId === clientId) {
      set({ finished: { ...finished, upload } });
    }
  },

  clearFinished: () => set({ finished: null }),
}));

/** Finaliza o cardio e já tenta enviar; o resultado vai para `finished.upload`. */
export async function finishCardioAndSync(now: Date = new Date()): Promise<CardioFinishOutcome> {
  const outcome = await useActiveCardioStore.getState().finish(now);
  if (!outcome.ok) {
    return outcome;
  }

  const { clientId } = outcome.payload;
  let upload: CardioUpload = { status: 'pending' };
  try {
    const result = await syncPendingUploads();
    const sent = result.sent.find((item) => item.clientId === clientId);
    const failed = result.failed.find((item) => item.clientId === clientId);
    if (sent) {
      upload = { status: 'synced', response: sent.response as CardioSessionResponse };
    } else if (failed) {
      upload = { status: 'rejected', error: failed.error };
    }
  } catch {
    // Continua na fila; o próximo gatilho tenta de novo.
  }
  useActiveCardioStore.getState().setFinishedUpload(clientId, upload);
  return outcome;
}

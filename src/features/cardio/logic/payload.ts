import type { CreateCardioSessionRequest } from '../types';

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

export interface BuildCardioInput {
  clientId: string;
  startedAt: string;
  finishedAt: Date;
}

/**
 * Monta o `POST /api/cardio-sessions`. O fim nunca fica antes do início (relógio do aparelho
 * ajustado durante o cardio): nesse caso vale o início.
 */
export function buildCardioPayload({
  clientId,
  startedAt,
  finishedAt,
}: BuildCardioInput): CreateCardioSessionRequest {
  const startedMs = Date.parse(startedAt);
  const finishedMs = Math.max(finishedAt.getTime(), startedMs);
  return {
    clientId,
    startedAt: new Date(startedMs).toISOString(),
    finishedAt: new Date(finishedMs).toISOString(),
  };
}

/**
 * Regras do `CreateCardioSessionRequestValidator`: `clientId` preenchido, início e fim não podem
 * estar no futuro (a API **não tem tolerância de relógio** aqui) e o fim não vem antes do início.
 * Devolve as mensagens em português; lista vazia = válido.
 */
export function validateCardioPayload(
  payload: CreateCardioSessionRequest,
  now: Date = new Date(),
): string[] {
  const errors: string[] = [];
  const started = Date.parse(payload.startedAt);
  const finished = Date.parse(payload.finishedAt);
  const limit = now.getTime();

  if (!GUID_PATTERN.test(payload.clientId) || payload.clientId === EMPTY_GUID) {
    errors.push('Identificador do cardio inválido.');
  }
  if (Number.isNaN(started)) {
    errors.push('Início do cardio inválido.');
  } else if (started > limit) {
    errors.push('O início do cardio está no futuro. Confira a data e a hora do aparelho.');
  }
  if (Number.isNaN(finished)) {
    errors.push('Fim do cardio inválido.');
  } else {
    if (!Number.isNaN(started) && finished < started) {
      errors.push('O fim do cardio precisa ser depois do início.');
    }
    if (finished > limit) {
      errors.push('O fim do cardio está no futuro. Confira a data e a hora do aparelho.');
    }
  }
  return errors;
}

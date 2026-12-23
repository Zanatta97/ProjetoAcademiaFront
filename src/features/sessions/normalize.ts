/** Respostas gravadas no aparelho antes do tipo de peso e das observações: completa o que falta. */
import type { LastPerformanceResponse, SessionSetResponse, WorkoutSessionResponse } from './types';
import { isWeightType, normalizeLoad } from './weightTypes';

export function normalizeSessionSet(set: SessionSetResponse): SessionSetResponse {
  return { ...set, ...normalizeLoad(set), observations: set.observations ?? null };
}

export function normalizeWorkoutSession(session: WorkoutSessionResponse): WorkoutSessionResponse {
  return { ...session, sets: (session.sets ?? []).map(normalizeSessionSet) };
}

/**
 * Confere as dicas lidas da API ou do aparelho. Formato inesperado vira `null` (treino sem dicas):
 * elas nunca podem impedir o treino.
 */
export function normalizeLastPerformance(value: unknown): LastPerformanceResponse[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  return (value as Partial<LastPerformanceResponse>[])
    .filter((item) => typeof item?.exerciseId === 'number' && Array.isArray(item.sets))
    .map((item) => ({
      exerciseId: item.exerciseId as number,
      sets: (item.sets ?? [])
        .filter((set) => typeof set?.weight === 'number' && isWeightType(set.weightType))
        .map((set) => ({ ...set, observations: set.observations ?? null })),
    }));
}

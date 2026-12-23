import { isSetType } from '@/features/workouts/setTypes';

import type { CompletedSet, CreateWorkoutSessionRequest } from '../types';
import { isWeightType } from '../weightTypes';
import { MAX_OBSERVATIONS_LENGTH, MAX_WEIGHT } from './rowInputs';

/** Tolerância de relógio da API para datas "no futuro" (`CreateWorkoutSessionRequestValidator`). */
export const CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

const GUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMPTY_GUID = '00000000-0000-0000-0000-000000000000';

export interface BuildWorkoutSessionInput {
  clientId: string;
  workoutId: number;
  startedAt: string;
  /** Instante em que o usuário finalizou. */
  finishedAt: Date;
  observations?: string | null;
  sets: readonly CompletedSet[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Monta o `POST /api/workout-sessions` com as séries concluídas, em ordem de conclusão.
 *
 * Ajustes para a API aceitar o que o aparelho registrou:
 * - `finishedAt` fica pelo menos 1 s depois de `startedAt` (a API exige estritamente maior);
 * - `completedAt` de cada série fica dentro de `[startedAt, finishedAt]` (o relógio do aparelho
 *   pode ter mudado no meio do treino);
 * - carga arredondada para 2 casas (`decimal(6,2)`).
 */
export function buildWorkoutSessionPayload(
  input: BuildWorkoutSessionInput,
): CreateWorkoutSessionRequest {
  const startedMs = Date.parse(input.startedAt);
  const finishedMs = Math.max(input.finishedAt.getTime(), startedMs + 1000);
  const observations = input.observations?.trim() ?? '';

  const sets = [...input.sets]
    .sort((a, b) => a.order - b.order)
    .map((set) => ({
      exerciseId: set.exerciseId,
      plannedSetId: set.plannedSetId,
      setType: set.setType,
      weight: Math.round(set.weight * 100) / 100,
      weightType: set.weightType,
      reps: set.reps,
      completedAt: new Date(
        clamp(Date.parse(set.completedAt), startedMs, finishedMs),
      ).toISOString(),
      observations: set.observations?.trim() || null,
    }));

  return {
    clientId: input.clientId,
    workoutId: input.workoutId,
    startedAt: new Date(startedMs).toISOString(),
    finishedAt: new Date(finishedMs).toISOString(),
    observations: observations || null,
    sets,
  };
}

/**
 * Confere o payload contra as regras dos validators da API (`CreateWorkoutSessionRequestValidator`
 * e `SessionSetRequestValidator`). Devolve as mensagens em português; lista vazia = válido.
 * Assim o app não manda para a fila algo que a API vai recusar para sempre.
 */
export function validateWorkoutSessionPayload(
  payload: CreateWorkoutSessionRequest,
  now: Date = new Date(),
): string[] {
  const errors: string[] = [];
  const limit = now.getTime() + CLOCK_TOLERANCE_MS;
  const started = Date.parse(payload.startedAt);
  const finished = Date.parse(payload.finishedAt);

  if (!GUID_PATTERN.test(payload.clientId) || payload.clientId === EMPTY_GUID) {
    errors.push('Identificador do treino inválido.');
  }
  if (!Number.isSafeInteger(payload.workoutId) || payload.workoutId <= 0) {
    errors.push('Ficha do treino inválida.');
  }
  if (Number.isNaN(started)) {
    errors.push('Início do treino inválido.');
  } else if (started > limit) {
    errors.push('O início do treino está no futuro. Confira a data e a hora do aparelho.');
  }
  if (Number.isNaN(finished)) {
    errors.push('Fim do treino inválido.');
  } else {
    if (!Number.isNaN(started) && finished <= started) {
      errors.push('O fim do treino precisa ser depois do início.');
    }
    if (finished > limit) {
      errors.push('O fim do treino está no futuro. Confira a data e a hora do aparelho.');
    }
  }
  if ((payload.observations?.length ?? 0) > MAX_OBSERVATIONS_LENGTH) {
    errors.push(`As observações aceitam até ${MAX_OBSERVATIONS_LENGTH} caracteres.`);
  }
  if (payload.sets.length === 0) {
    errors.push('Conclua ao menos uma série para finalizar o treino.');
  }

  payload.sets.forEach((set, index) => {
    const position = `Série ${index + 1}`;
    const completed = Date.parse(set.completedAt);

    if (!Number.isSafeInteger(set.exerciseId) || set.exerciseId <= 0) {
      errors.push(`${position}: exercício inválido.`);
    }
    if (set.plannedSetId !== null && set.plannedSetId === 0) {
      errors.push(`${position}: série planejada inválida.`);
    }
    if (!isSetType(set.setType)) {
      errors.push(`${position}: tipo de série inválido.`);
    }
    if (!Number.isFinite(set.weight) || set.weight < 0 || set.weight > MAX_WEIGHT) {
      errors.push(`${position}: carga inválida.`);
    }
    if (!isWeightType(set.weightType)) {
      errors.push(`${position}: tipo de peso inválido.`);
    }
    if (!Number.isSafeInteger(set.reps) || set.reps <= 0) {
      errors.push(`${position}: repetições precisam ser maiores que zero.`);
    }
    if (Number.isNaN(completed)) {
      errors.push(`${position}: horário de conclusão inválido.`);
    } else if (completed < started || completed > finished) {
      errors.push(`${position}: concluída fora do horário do treino.`);
    }
    if ((set.observations?.length ?? 0) > MAX_OBSERVATIONS_LENGTH) {
      errors.push(`${position}: a observação aceita até ${MAX_OBSERVATIONS_LENGTH} caracteres.`);
    }
  });

  return errors;
}

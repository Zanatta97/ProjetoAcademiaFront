/** Contrato de `/api/workouts`. */
import type { SetType } from './setTypes';

export type { SetType } from './setTypes';

/**
 * `DaysOfWeek` da API: enum `[Flags]` serializado como texto (`"Monday, Wednesday"`; sem dia,
 * `"None"`). Converta com `logic/daysOfWeek.ts`.
 */
export type DaysOfWeekValue = string;

/** Item de `GET /api/workouts`. */
export interface WorkoutSummaryResponse {
  /** `long` na API. */
  id: number;
  name: string;
  daysOfWeek: DaysOfWeekValue;
}

export interface PlannedSetResponse {
  id: number;
  /** Posição no exercício, a partir de 1. */
  order: number;
  /** Quantas séries iguais a esta. */
  quantity: number;
  setType: SetType;
  /** Repetições alvo; na faixa, o mínimo. */
  targetRepsMin: number | null;
  /** Máximo da faixa; `null` quando o alvo é um número único. */
  targetRepsMax: number | null;
  /** Repetições de cada etapa do drop (só `Drop`; vazio nos outros tipos). */
  dropTargetReps: number[] | null;
}

export interface WorkoutExerciseResponse {
  /** Id do exercício **dentro da ficha** (muda a cada edição: a API remonta a ficha). */
  id: number;
  exerciseId: number;
  exerciseName: string;
  /** Posição na ficha, a partir de 1. */
  order: number;
  /** Descanso entre séries, em segundos. `null` usa o padrão do perfil. */
  restSeconds: number | null;
  observations: string | null;
  plannedSets: PlannedSetResponse[];
}

/** `GET /api/workouts/{id}` e resposta de criar, editar, arquivar e desarquivar. */
export interface WorkoutResponse {
  id: number;
  name: string;
  observations: string | null;
  daysOfWeek: DaysOfWeekValue;
  /** Em ordem de execução. */
  exercises: WorkoutExerciseResponse[];
}

export interface PlannedSetRequest {
  quantity: number;
  setType: SetType;
  /** Número único, ou o mínimo da faixa. No drop, as repetições da primeira etapa. */
  targetRepsMin: number;
  /** Máximo da faixa (maior que o mínimo); `null` no número único e no drop. */
  targetRepsMax: number | null;
  /** Só no `Drop`: repetições de cada etapa, pelo menos duas. */
  dropTargetReps?: number[];
}

export interface WorkoutExerciseRequest {
  exerciseId: number;
  /** `null` usa o descanso padrão do perfil. */
  restSeconds: number | null;
  /** Até 500 caracteres. O `PUT` substitui a ficha: sem ela, a observação gravada é apagada. */
  observations: string | null;
  plannedSets: PlannedSetRequest[];
}

/** Corpo de `POST /api/workouts`. A ordem dos exercícios e das séries é a ordem das listas. */
export interface CreateWorkoutRequest {
  name: string;
  observations: string | null;
  daysOfWeek: DaysOfWeekValue;
  exercises: WorkoutExerciseRequest[];
}

/** Corpo de `PUT /api/workouts/{id}`: a ficha inteira, que a API remonta. */
export type UpdateWorkoutRequest = CreateWorkoutRequest;

/** Filtro da listagem. */
export interface WorkoutFilters {
  includeArchived?: boolean;
}

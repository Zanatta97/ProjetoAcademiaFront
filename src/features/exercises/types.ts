/** Contrato de `/api/exercises`. */
import type { MuscleGroup } from './muscleGroups';

export type { MuscleGroup } from './muscleGroups';

export interface ExerciseResponse {
  /** `long` na API. */
  id: number;
  name: string;
  muscleGroup: MuscleGroup;
  isArchived: boolean;
  observations: string | null;
  /** Exercício do catálogo padrão (sem dono): só leitura para o usuário. */
  isGlobal: boolean;
}

/** Corpo de `POST /api/exercises` e de `PUT /api/exercises/{id}`. */
export interface ExerciseRequest {
  name: string;
  muscleGroup: MuscleGroup;
  observations: string | null;
}

/** Filtros da listagem. */
export interface ExerciseFilters {
  /** Trecho do nome; vazio não filtra. */
  search?: string;
  /** `null` não filtra. */
  muscleGroup?: MuscleGroup | null;
  includeArchived?: boolean;
}

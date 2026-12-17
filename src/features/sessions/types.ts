/** Contrato de `/api/workout-sessions` e tipos do treino ativo no aparelho. */
import type { SetType } from '@/features/workouts/setTypes';
import type { WorkoutResponse } from '@/features/workouts/types';

export interface SessionSetRequest {
  exerciseId: number;
  /** Série da ficha que originou esta; `null` na série extra. */
  plannedSetId: number | null;
  setType: SetType;
  weightKg: number;
  reps: number;
  /** ISO 8601. Precisa estar entre `startedAt` e `finishedAt` da sessão. */
  completedAt: string;
}

/** Corpo de `POST /api/workout-sessions`. A API deduplica por `clientId`. */
export interface CreateWorkoutSessionRequest {
  /** GUID gerado no aparelho ao iniciar o treino. */
  clientId: string;
  workoutId: number;
  startedAt: string;
  finishedAt: string;
  observations: string | null;
  sets: SessionSetRequest[];
}

export interface SessionSetResponse {
  workoutSessionId: number;
  exerciseId: number;
  plannedSetId: number | null;
  order: number;
  setType: SetType;
  weightKg: number;
  reps: number;
  completedAt: string;
  /** Calculado pela API ao receber a sessão. */
  isPersonalRecord: boolean;
}

/** Resposta do `POST` (e do reenvio do mesmo `clientId`), do `GET /{id}` e item do `GET` paginado. */
export interface WorkoutSessionResponse {
  /** `long` na API. */
  id: number;
  clientId: string;
  workoutId: number;
  startedAt: string;
  finishedAt: string;
  durationSeconds: number;
  totalVolumeKg: number;
  observations: string | null;
  sets: SessionSetResponse[];
}

// ---------------------------------------------------------------------------------------------
// Treino ativo (SQLite)
// ---------------------------------------------------------------------------------------------

/** Valores digitados numa linha, como texto (o usuário pode estar no meio da digitação). */
export interface RowDraft {
  weight?: string;
  reps?: string;
}

/** Estado da tela que não é série concluída, gravado em `active_session.draft_json`. */
export interface SessionDraft {
  /** Por `rowKey`. */
  inputs: Record<string, RowDraft>;
  /** Séries extras por exercício da ficha (`WorkoutExerciseResponse.id`). */
  extraRows: Record<string, number>;
}

export const EMPTY_DRAFT: SessionDraft = { inputs: {}, extraRows: {} };

/** A sessão em andamento (no máximo uma). */
export interface ActiveSession {
  clientId: string;
  workoutId: number;
  /** A ficha como estava no início: editar a ficha depois não muda o treino em andamento. */
  workout: WorkoutResponse;
  startedAt: string;
  /** Fim do descanso atual (ISO 8601); `null` sem descanso. */
  restEndsAt: string | null;
  restNotificationId: string | null;
  currentExerciseIndex: number;
  draft: SessionDraft;
}

/** Série concluída, gravada em `session_sets`. */
export interface CompletedSet {
  /** Linha da tela (ver `logic/sessionRows.ts`). */
  rowKey: string;
  exerciseId: number;
  plannedSetId: number | null;
  /** Sequência de conclusão, a partir de 1. */
  order: number;
  setType: SetType;
  weightKg: number;
  reps: number;
  completedAt: string;
}

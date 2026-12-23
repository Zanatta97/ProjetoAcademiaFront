/** Contrato de `/api/workout-sessions` e tipos do treino ativo no aparelho. */
import type { SetType } from '@/features/workouts/setTypes';
import type { WorkoutResponse } from '@/features/workouts/types';

import type { WeightType } from './weightTypes';

export interface SessionSetRequest {
  exerciseId: number;
  /** Série da ficha que originou esta; `null` na série extra. */
  plannedSetId: number | null;
  setType: SetType;
  /** Na unidade de `weightType`; a API converte. */
  weight: number;
  weightType: WeightType;
  reps: number;
  /** ISO 8601. Precisa estar entre `startedAt` e `finishedAt` da sessão. */
  completedAt: string;
  /** Até 500 caracteres. */
  observations: string | null;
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
  /** Na unidade em que foi registrada. */
  weight: number;
  weightType: WeightType;
  /** Calculado pela API; `null` em `Plate`. */
  weightKg: number | null;
  reps: number;
  completedAt: string;
  observations: string | null;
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

/** Uma série da última execução de um exercício. */
export interface LastSetResponse {
  setType: SetType;
  /** Posição dentro do tipo, a partir de 1 (1ª de trabalho, 2ª de trabalho…). */
  setNumber: number;
  weight: number;
  weightType: WeightType;
  reps: number;
  observations: string | null;
}

/**
 * Item de `GET /api/workouts/{id}/last-performance`: por exercício, as séries da última vez em que
 * ele foi feito nesta ficha.
 */
export interface LastPerformanceResponse {
  exerciseId: number;
  sets: LastSetResponse[];
}

// ---------------------------------------------------------------------------------------------
// Treino ativo (SQLite)
// ---------------------------------------------------------------------------------------------

/** Valores digitados numa linha, como texto (o usuário pode estar no meio da digitação). */
export interface RowDraft {
  weight?: string;
  weightType?: WeightType;
  reps?: string;
  observations?: string;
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
  /**
   * Dicas da última execução, copiadas ao iniciar. `null`: não havia nada gravado no aparelho (podem
   * ser preenchidas depois); lista vazia: a ficha não tem histórico.
   */
  lastPerformance: LastPerformanceResponse[] | null;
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
  /** Na unidade de `weightType`. */
  weight: number;
  weightType: WeightType;
  reps: number;
  completedAt: string;
  observations: string | null;
}

/** Campos de uma série concluída que o usuário pode corrigir. */
export type CompletedSetPatch = Partial<
  Pick<CompletedSet, 'weight' | 'weightType' | 'reps' | 'observations'>
>;

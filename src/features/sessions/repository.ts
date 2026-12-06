/**
 * Treino ativo no SQLite (`active_session` + `session_sets`). Tudo o que acontece durante o treino
 * grava aqui primeiro: é o que deixa a sessão sobreviver a o app ser morto e funcionar sem rede.
 */
import type { SetType } from '@/features/workouts/setTypes';
import type { WorkoutResponse } from '@/features/workouts/types';
import { getDatabase } from '@/lib/db/database';
import { enqueue } from '@/lib/sync/pendingQueue';

import {
  EMPTY_DRAFT,
  type ActiveSession,
  type CompletedSet,
  type CreateWorkoutSessionRequest,
  type SessionDraft,
} from './types';

interface ActiveSessionRow {
  client_id: string;
  workout_id: string;
  workout_json: string;
  started_at: string;
  rest_ends_at: string | null;
  rest_notification_id: string | null;
  current_exercise_index: number;
  draft_json: string | null;
}

interface SessionSetRow {
  row_key: string | null;
  exercise_id: string;
  planned_set_id: string | null;
  order: number;
  set_type: SetType;
  weight_kg: number;
  reps: number;
  completed_at: string;
}

function parseDraft(json: string | null): SessionDraft {
  if (!json) {
    return EMPTY_DRAFT;
  }
  try {
    const value = JSON.parse(json) as Partial<SessionDraft>;
    return { inputs: value.inputs ?? {}, extraRows: value.extraRows ?? {} };
  } catch {
    return EMPTY_DRAFT;
  }
}

function toActiveSession(row: ActiveSessionRow): ActiveSession | null {
  let workout: WorkoutResponse;
  try {
    workout = JSON.parse(row.workout_json) as WorkoutResponse;
  } catch {
    return null;
  }
  return {
    clientId: row.client_id,
    workoutId: Number(row.workout_id),
    workout,
    startedAt: row.started_at,
    restEndsAt: row.rest_ends_at,
    restNotificationId: row.rest_notification_id,
    currentExerciseIndex: row.current_exercise_index,
    draft: parseDraft(row.draft_json),
  };
}

function toCompletedSet(row: SessionSetRow): CompletedSet {
  return {
    rowKey: row.row_key ?? '',
    exerciseId: Number(row.exercise_id),
    plannedSetId: row.planned_set_id === null ? null : Number(row.planned_set_id),
    order: row.order,
    setType: row.set_type,
    weightKg: row.weight_kg,
    reps: row.reps,
    completedAt: row.completed_at,
  };
}

/** Sessão ativa e as séries já concluídas; `null` sem treino em andamento. */
export async function loadActiveSession(): Promise<{
  session: ActiveSession;
  sets: CompletedSet[];
} | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ActiveSessionRow>(
    `SELECT client_id, workout_id, workout_json, started_at, rest_ends_at, rest_notification_id,
            current_exercise_index, draft_json
     FROM active_session WHERE id = 1`,
  );
  if (!row) {
    return null;
  }
  const session = toActiveSession(row);
  if (!session) {
    return null;
  }
  const sets = await db.getAllAsync<SessionSetRow>(
    `SELECT row_key, exercise_id, planned_set_id, "order", set_type, weight_kg, reps, completed_at
     FROM session_sets WHERE client_id = ? ORDER BY "order"`,
    session.clientId,
  );
  return { session, sets: sets.map(toCompletedSet) };
}

export interface StartSessionInput {
  clientId: string;
  workout: WorkoutResponse;
  startedAt: string;
}

/**
 * Começa o treino gravando a ficha como está agora. Se já existe uma sessão ativa, não substitui
 * (a tabela aceita uma linha só) e devolve `false`.
 */
export async function startActiveSession({
  clientId,
  workout,
  startedAt,
}: StartSessionInput): Promise<boolean> {
  const db = await getDatabase();
  const result = await db.runAsync(
    `INSERT OR IGNORE INTO active_session
       (id, client_id, workout_id, workout_json, started_at, current_exercise_index, draft_json)
     VALUES (1, ?, ?, ?, ?, 0, ?)`,
    clientId,
    String(workout.id),
    JSON.stringify(workout),
    startedAt,
    JSON.stringify(EMPTY_DRAFT),
  );
  return result.changes > 0;
}

/** Conclui uma linha (ou regrava a mesma linha, se já estava concluída). */
export async function saveCompletedSet(clientId: string, set: CompletedSet): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO session_sets
       (client_id, row_key, exercise_id, planned_set_id, "order", set_type, weight_kg, reps, completed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    clientId,
    set.rowKey,
    String(set.exerciseId),
    set.plannedSetId === null ? null : String(set.plannedSetId),
    set.order,
    set.setType,
    set.weightKg,
    set.reps,
    set.completedAt,
  );
}

/** Corrige carga e repetições de uma série já concluída (mantém o horário de conclusão). */
export async function updateCompletedSet(
  clientId: string,
  rowKey: string,
  weightKg: number,
  reps: number,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE session_sets SET weight_kg = ?, reps = ? WHERE client_id = ? AND row_key = ?',
    weightKg,
    reps,
    clientId,
    rowKey,
  );
}

/** Desfaz a conclusão de uma linha. */
export async function deleteCompletedSet(clientId: string, rowKey: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'DELETE FROM session_sets WHERE client_id = ? AND row_key = ?',
    clientId,
    rowKey,
  );
}

/** Grava (ou limpa, com `null`) o descanso atual e a notificação agendada para ele. */
export async function saveRest(
  restEndsAt: string | null,
  notificationId: string | null,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE active_session SET rest_ends_at = ?, rest_notification_id = ? WHERE id = 1',
    restEndsAt,
    notificationId,
  );
}

export async function saveCurrentExerciseIndex(index: number): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE active_session SET current_exercise_index = ? WHERE id = 1', index);
}

/** Valores digitados e séries extras. */
export async function saveDraft(draft: SessionDraft): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE active_session SET draft_json = ? WHERE id = 1', JSON.stringify(draft));
}

/** Descarta o treino: apaga a sessão e as séries. Nada vai para a API. */
export async function discardActiveSession(clientId: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM session_sets WHERE client_id = ?', clientId);
    await db.runAsync('DELETE FROM active_session WHERE id = 1');
  });
}

/**
 * Finaliza: o payload entra na fila de envio e a sessão ativa sai, na mesma transação. Se o app
 * morrer no meio, ou o treino continua ativo, ou já está na fila; nunca os dois nem nenhum.
 */
export async function finishActiveSession(payload: CreateWorkoutSessionRequest): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await enqueue('workout', payload.clientId, payload);
    await db.runAsync('DELETE FROM session_sets WHERE client_id = ?', payload.clientId);
    await db.runAsync('DELETE FROM active_session WHERE id = 1');
  });
}

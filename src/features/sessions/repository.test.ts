import type { WorkoutResponse } from '@/features/workouts/types';
import { enqueue } from '@/lib/sync/pendingQueue';

import {
  deleteCompletedSet,
  discardActiveSession,
  finishActiveSession,
  loadActiveSession,
  saveCompletedSet,
  saveDraft,
  saveRest,
  startActiveSession,
  updateCompletedSet,
} from './repository';
import type { CreateWorkoutSessionRequest } from './types';

const mockDb = {
  getFirstAsync: jest.fn(),
  getAllAsync: jest.fn(),
  runAsync: jest.fn(),
  withTransactionAsync: jest.fn(async (task: () => Promise<void>) => task()),
};

jest.mock('@/lib/db/database', () => ({ getDatabase: async () => mockDb }));
jest.mock('@/lib/sync/pendingQueue', () => ({ enqueue: jest.fn(async () => undefined) }));

const enqueueMock = jest.mocked(enqueue);

const workout: WorkoutResponse = {
  id: 7,
  name: 'Treino A',
  observations: null,
  daysOfWeek: 'Monday',
  exercises: [],
};

/** SQL normalizado (espaços colapsados) das chamadas a `runAsync`. */
const runSql = () =>
  mockDb.runAsync.mock.calls.map(([sql]) => String(sql).replace(/\s+/g, ' ').trim());

beforeEach(() => {
  mockDb.getFirstAsync.mockReset();
  mockDb.getAllAsync.mockReset();
  mockDb.runAsync.mockReset().mockResolvedValue({ changes: 1, lastInsertRowId: 1 });
  mockDb.withTransactionAsync.mockClear();
  enqueueMock.mockClear();
});

describe('loadActiveSession', () => {
  it('sem linha em active_session, não há treino', async () => {
    mockDb.getFirstAsync.mockResolvedValueOnce(null);

    await expect(loadActiveSession()).resolves.toBeNull();
    expect(mockDb.getAllAsync).not.toHaveBeenCalled();
  });

  it('lê a sessão, a ficha do início, o rascunho e as séries', async () => {
    mockDb.getFirstAsync.mockResolvedValueOnce({
      client_id: 'c1',
      workout_id: '7',
      workout_json: JSON.stringify(workout),
      started_at: '2026-12-05T19:00:00.000Z',
      rest_ends_at: '2026-12-05T19:11:30.000Z',
      rest_notification_id: 'n1',
      current_exercise_index: 1,
      draft_json: JSON.stringify({ inputs: { '10:1': { weight: '80' } }, extraRows: { '10': 1 } }),
    });
    mockDb.getAllAsync.mockResolvedValueOnce([
      {
        row_key: '10:0',
        exercise_id: '1',
        planned_set_id: '100',
        order: 1,
        set_type: 'Working',
        weight: 80,
        weight_type: 'Kg',
        observations: null,
        reps: 8,
        completed_at: '2026-12-05T19:10:00.000Z',
      },
    ]);

    const loaded = await loadActiveSession();

    expect(loaded?.session).toEqual({
      clientId: 'c1',
      workoutId: 7,
      workout,
      startedAt: '2026-12-05T19:00:00.000Z',
      restEndsAt: '2026-12-05T19:11:30.000Z',
      restNotificationId: 'n1',
      currentExerciseIndex: 1,
      draft: { inputs: { '10:1': { weight: '80' } }, extraRows: { '10': 1 } },
      lastPerformance: null,
    });
    expect(loaded?.sets).toEqual([
      {
        rowKey: '10:0',
        exerciseId: 1,
        plannedSetId: 100,
        order: 1,
        setType: 'Working',
        weight: 80,
        weightType: 'Kg',
        observations: null,
        reps: 8,
        completedAt: '2026-12-05T19:10:00.000Z',
      },
    ]);
    expect(mockDb.getAllAsync.mock.calls[0]?.[1]).toBe('c1');
  });

  it('rascunho corrompido vira rascunho vazio', async () => {
    mockDb.getFirstAsync.mockResolvedValueOnce({
      client_id: 'c1',
      workout_id: '7',
      workout_json: JSON.stringify(workout),
      started_at: '2026-12-05T19:00:00.000Z',
      rest_ends_at: null,
      rest_notification_id: null,
      current_exercise_index: 0,
      draft_json: '{quebrado',
    });
    mockDb.getAllAsync.mockResolvedValueOnce([]);

    const loaded = await loadActiveSession();

    expect(loaded?.session.draft).toEqual({ inputs: {}, extraRows: {} });
  });
});

describe('escrita', () => {
  it('iniciar grava a ficha e não substitui um treino em andamento', async () => {
    mockDb.runAsync.mockResolvedValueOnce({ changes: 0, lastInsertRowId: 0 });

    const started = await startActiveSession({
      clientId: 'c1',
      workout,
      startedAt: '2026-12-05T19:00:00.000Z',
      lastPerformance: null,
    });

    expect(started).toBe(false);
    expect(runSql()[0]).toContain('INSERT OR IGNORE INTO active_session');
    expect(mockDb.runAsync.mock.calls[0]?.slice(1)).toEqual([
      'c1',
      '7',
      JSON.stringify(workout),
      '2026-12-05T19:00:00.000Z',
      JSON.stringify({ inputs: {}, extraRows: {} }),
      null,
    ]);
  });

  it('concluir, corrigir e desfazer uma série', async () => {
    await saveCompletedSet('c1', {
      rowKey: '10:0',
      exerciseId: 1,
      plannedSetId: null,
      order: 3,
      setType: 'Drop',
      weight: 40,
      weightType: 'Lb',
      observations: 'Pegada aberta',
      reps: 10,
      completedAt: '2026-12-05T19:10:00.000Z',
    });
    await updateCompletedSet('c1', '10:0', { weight: 42.5, weightType: 'Kg', reps: 9 });
    await deleteCompletedSet('c1', '10:0');

    expect(runSql()).toEqual([
      expect.stringContaining('INSERT OR REPLACE INTO session_sets'),
      'UPDATE session_sets SET weight = ?, weight_type = ?, reps = ? WHERE client_id = ? AND row_key = ?',
      'DELETE FROM session_sets WHERE client_id = ? AND row_key = ?',
    ]);
    expect(mockDb.runAsync.mock.calls[0]?.slice(1)).toEqual([
      'c1',
      '10:0',
      '1',
      null,
      3,
      'Drop',
      40,
      'Lb',
      10,
      '2026-12-05T19:10:00.000Z',
      'Pegada aberta',
    ]);
    expect(mockDb.runAsync.mock.calls[1]?.slice(1)).toEqual([42.5, 'Kg', 9, 'c1', '10:0']);
  });

  it('grava o descanso com a notificação e o rascunho', async () => {
    await saveRest('2026-12-05T19:11:30.000Z', 'n1');
    await saveDraft({ inputs: { '10:1': { reps: '8' } }, extraRows: {} });

    expect(mockDb.runAsync.mock.calls[0]?.slice(1)).toEqual(['2026-12-05T19:11:30.000Z', 'n1']);
    expect(mockDb.runAsync.mock.calls[1]?.[1]).toBe(
      JSON.stringify({ inputs: { '10:1': { reps: '8' } }, extraRows: {} }),
    );
  });

  it('descartar apaga sessão e séries numa transação, sem enfileirar', async () => {
    await discardActiveSession('c1');

    expect(mockDb.withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(runSql()).toEqual([
      'DELETE FROM session_sets WHERE client_id = ?',
      'DELETE FROM active_session WHERE id = 1',
    ]);
    expect(enqueueMock).not.toHaveBeenCalled();
  });

  it('finalizar move o treino para a fila de envio na mesma transação', async () => {
    const payload = {
      clientId: 'c1',
      workoutId: 7,
      sets: [],
    } as unknown as CreateWorkoutSessionRequest;

    await finishActiveSession(payload);

    expect(mockDb.withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(enqueueMock).toHaveBeenCalledWith('workout', 'c1', payload);
    expect(runSql()).toEqual([
      'DELETE FROM session_sets WHERE client_id = ?',
      'DELETE FROM active_session WHERE id = 1',
    ]);
  });
});

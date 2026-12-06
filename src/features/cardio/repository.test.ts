import { enqueue } from '@/lib/sync/pendingQueue';

import {
  discardActiveCardio,
  finishActiveCardio,
  loadActiveCardio,
  startActiveCardio,
} from './repository';

const mockDb = {
  getFirstAsync: jest.fn(),
  runAsync: jest.fn(),
  withTransactionAsync: jest.fn(async (task: () => Promise<void>) => task()),
};

jest.mock('@/lib/db/database', () => ({ getDatabase: async () => mockDb }));
jest.mock('@/lib/sync/pendingQueue', () => ({ enqueue: jest.fn(async () => undefined) }));

const enqueueMock = jest.mocked(enqueue);

beforeEach(() => {
  mockDb.getFirstAsync.mockReset();
  mockDb.runAsync.mockReset().mockResolvedValue({ changes: 1, lastInsertRowId: 1 });
  mockDb.withTransactionAsync.mockClear();
  enqueueMock.mockClear();
});

describe('cardio no SQLite', () => {
  it('sem linha, não há cardio em andamento', async () => {
    mockDb.getFirstAsync.mockResolvedValueOnce(null);

    await expect(loadActiveCardio()).resolves.toBeNull();
  });

  it('lê o cardio em andamento', async () => {
    mockDb.getFirstAsync.mockResolvedValueOnce({
      client_id: 'c1',
      started_at: '2026-12-05T20:00:00.000Z',
    });

    await expect(loadActiveCardio()).resolves.toEqual({
      clientId: 'c1',
      startedAt: '2026-12-05T20:00:00.000Z',
    });
  });

  it('iniciar grava startedAt e não substitui um cardio em andamento', async () => {
    mockDb.runAsync.mockResolvedValueOnce({ changes: 0, lastInsertRowId: 0 });

    const started = await startActiveCardio({
      clientId: 'c1',
      startedAt: '2026-12-05T20:00:00.000Z',
    });

    expect(started).toBe(false);
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      'INSERT OR IGNORE INTO active_cardio (id, client_id, started_at) VALUES (1, ?, ?)',
      'c1',
      '2026-12-05T20:00:00.000Z',
    );
  });

  it('descartar apaga sem enfileirar', async () => {
    await discardActiveCardio();

    expect(mockDb.runAsync).toHaveBeenCalledWith('DELETE FROM active_cardio WHERE id = 1');
    expect(enqueueMock).not.toHaveBeenCalled();
  });

  it('finalizar enfileira e apaga na mesma transação', async () => {
    const payload = {
      clientId: 'c1',
      startedAt: '2026-12-05T20:00:00.000Z',
      finishedAt: '2026-12-05T20:45:00.000Z',
    };

    await finishActiveCardio(payload);

    expect(mockDb.withTransactionAsync).toHaveBeenCalledTimes(1);
    expect(enqueueMock).toHaveBeenCalledWith('cardio', 'c1', payload);
    expect(mockDb.runAsync).toHaveBeenCalledWith('DELETE FROM active_cardio WHERE id = 1');
  });
});

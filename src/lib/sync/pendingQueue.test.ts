import { createCardioSession } from '@/features/cardio/api';
import { createWorkoutSession } from '@/features/sessions/api';
import type { CreateWorkoutSessionRequest } from '@/features/sessions/types';
import { ApiError, NetworkError } from '@/lib/http/ApiError';

import type { PendingUpload } from './pendingStore';
import { enqueue, processQueue, syncPendingUploads } from './pendingQueue';

/** Fila em memória no lugar do SQLite. */
const mockRows: PendingUpload[] = [];
const mockAuth = { status: 'signedIn' as 'signedIn' | 'signedOut' | 'loading' };
const mockInvalidate = jest.fn(async () => undefined);

jest.mock('./pendingStore', () => ({
  insertPendingUpload: jest.fn(
    async (kind: 'workout' | 'cardio', clientId: string, payload: unknown) => {
      if (!mockRows.some((row) => row.clientId === clientId)) {
        mockRows.push({
          clientId,
          kind,
          payload,
          attempts: 0,
          lastError: null,
          createdAt: new Date().toISOString(),
        });
      }
    },
  ),
  listPendingUploads: jest.fn(async () => mockRows.map((row) => ({ ...row }))),
  deletePendingUpload: jest.fn(async (clientId: string) => {
    const index = mockRows.findIndex((row) => row.clientId === clientId);
    if (index >= 0) mockRows.splice(index, 1);
  }),
  markPendingUploadError: jest.fn(async (clientId: string, message: string) => {
    const row = mockRows.find((item) => item.clientId === clientId);
    if (row) row.lastError = message;
  }),
  incrementPendingUploadAttempts: jest.fn(async (clientId: string) => {
    const row = mockRows.find((item) => item.clientId === clientId);
    if (row) row.attempts += 1;
  }),
  clearPendingUploadErrors: jest.fn(async () => {
    for (const row of mockRows) row.lastError = null;
  }),
}));

jest.mock('@/features/sessions/api', () => ({ createWorkoutSession: jest.fn() }));
jest.mock('@/features/cardio/api', () => ({ createCardioSession: jest.fn() }));
jest.mock('@/lib/auth/authStore', () => ({
  useAuthStore: { getState: () => mockAuth },
}));
jest.mock('@/lib/query/queryClient', () => ({
  queryClient: { invalidateQueries: (...args: unknown[]) => mockInvalidate(...(args as [])) },
}));

const sendMock = jest.mocked(createWorkoutSession);
const sendCardioMock = jest.mocked(createCardioSession);

const payload = (clientId: string) =>
  ({ clientId, workoutId: 7, sets: [] }) as unknown as CreateWorkoutSessionRequest;

const response = (clientId: string) => ({ clientId, totalVolumeKg: 100 });

beforeEach(() => {
  mockRows.length = 0;
  mockAuth.status = 'signedIn';
  mockInvalidate.mockClear();
  sendMock.mockReset();
  sendCardioMock.mockReset();
});

describe('processQueue', () => {
  it('sucesso remove a entrada e devolve a resposta da API', async () => {
    await enqueue('workout', 'a', payload('a'));
    sendMock.mockResolvedValueOnce(response('a') as never);

    const result = await processQueue();

    expect(sendMock).toHaveBeenCalledWith(payload('a'));
    expect(result.sent).toEqual([{ clientId: 'a', kind: 'workout', response: response('a') }]);
    expect(mockRows).toEqual([]);
  });

  it('treino gravado no formato antigo vai convertido para kg, mesmo parado com erro', async () => {
    await enqueue('workout', 'a', {
      clientId: 'a',
      sets: [{ exerciseId: 1, weightKg: 80, reps: 8 }],
    });
    mockRows[0]!.lastError = 'A carga é obrigatória.';
    sendMock.mockResolvedValueOnce(response('a') as never);

    await processQueue({ retryFailed: true });

    expect(sendMock).toHaveBeenCalledWith({
      clientId: 'a',
      sets: [{ exerciseId: 1, weight: 80, weightType: 'Kg', reps: 8, observations: null }],
    });
  });

  it('envia em ordem de finalização', async () => {
    await enqueue('workout', 'a', payload('a'));
    await enqueue('workout', 'b', payload('b'));
    await enqueue('workout', 'c', payload('c'));
    sendMock.mockImplementation(async (request) => response(request.clientId) as never);

    const result = await processQueue();

    expect(sendMock.mock.calls.map(([request]) => request.clientId)).toEqual(['a', 'b', 'c']);
    expect(result.sent.map((item) => item.clientId)).toEqual(['a', 'b', 'c']);
  });

  it('sem rede mantém a entrada, soma uma tentativa e para a rodada', async () => {
    await enqueue('workout', 'a', payload('a'));
    await enqueue('workout', 'b', payload('b'));
    sendMock.mockRejectedValueOnce(new NetworkError('offline'));

    const result = await processQueue();

    expect(result.offline).toBe(true);
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(mockRows.map((row) => [row.clientId, row.attempts])).toEqual([
      ['a', 1],
      ['b', 0],
    ]);
  });

  it('5xx mantém a entrada, soma uma tentativa e segue para a próxima', async () => {
    await enqueue('workout', 'a', payload('a'));
    await enqueue('workout', 'b', payload('b'));
    sendMock
      .mockRejectedValueOnce(new ApiError(503, { status: 503 }))
      .mockResolvedValueOnce(response('b') as never);

    const result = await processQueue();

    expect(result.sent.map((item) => item.clientId)).toEqual(['b']);
    expect(mockRows).toEqual([
      expect.objectContaining({ clientId: 'a', attempts: 1, lastError: null }),
    ]);
  });

  it('4xx de validação marca o erro e deixa de tentar a entrada', async () => {
    await enqueue('workout', 'a', payload('a'));
    sendMock.mockRejectedValueOnce(
      new ApiError(400, {
        status: 400,
        errors: { Sets: ['A sessão de treino deve ter ao menos uma série.'] },
      }),
    );

    const first = await processQueue();

    expect(first.failed).toEqual([
      {
        clientId: 'a',
        kind: 'workout',
        error: 'A sessão de treino deve ter ao menos uma série.',
      },
    ]);
    expect(mockRows[0]).toMatchObject({
      attempts: 0,
      lastError: 'A sessão de treino deve ter ao menos uma série.',
    });

    // Próxima rodada automática: não tenta de novo.
    await processQueue();
    expect(sendMock).toHaveBeenCalledTimes(1);

    // O usuário viu e pediu "Enviar agora": tenta de novo.
    sendMock.mockResolvedValueOnce(response('a') as never);
    const retry = await processQueue({ retryFailed: true });
    expect(retry.sent.map((item) => item.clientId)).toEqual(['a']);
    expect(mockRows).toEqual([]);
  });

  it('401 para a rodada sem marcar a entrada (problema da sessão, não do treino)', async () => {
    await enqueue('workout', 'a', payload('a'));
    await enqueue('workout', 'b', payload('b'));
    sendMock.mockRejectedValueOnce(new ApiError(401, { status: 401 }));

    await processQueue();

    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(mockRows.every((row) => row.lastError === null && row.attempts === 0)).toBe(true);
  });

  it('não processa sem ninguém logado', async () => {
    await enqueue('workout', 'a', payload('a'));
    mockAuth.status = 'signedOut';

    const result = await processQueue();

    expect(result.skipped).toBe(true);
    expect(sendMock).not.toHaveBeenCalled();
    expect(mockRows).toHaveLength(1);
  });

  it('cardio vai pelo endpoint de cardio, na mesma ordem da fila', async () => {
    const cardio = {
      clientId: 'k',
      startedAt: '2026-12-05T20:00:00.000Z',
      finishedAt: '2026-12-05T20:30:00.000Z',
    };
    await enqueue('workout', 'a', payload('a'));
    await enqueue('cardio', 'k', cardio);
    sendMock.mockResolvedValueOnce(response('a') as never);
    sendCardioMock.mockResolvedValueOnce({
      id: 7,
      startedAt: cardio.startedAt,
      finishedAt: cardio.finishedAt,
    });

    const result = await processQueue();

    expect(sendCardioMock).toHaveBeenCalledWith(cardio);
    expect(result.sent.map((item) => [item.kind, item.clientId])).toEqual([
      ['workout', 'a'],
      ['cardio', 'k'],
    ]);
    expect(mockRows).toEqual([]);
  });

  it('o mesmo clientId não entra duas vezes na fila', async () => {
    await enqueue('workout', 'a', payload('a'));
    await enqueue('workout', 'a', payload('a'));

    expect(mockRows).toHaveLength(1);
  });

  it('rodadas simultâneas não enviam a mesma entrada duas vezes', async () => {
    await enqueue('workout', 'a', payload('a'));
    sendMock.mockImplementation(async (request) => response(request.clientId) as never);

    await Promise.all([processQueue(), processQueue()]);

    expect(sendMock).toHaveBeenCalledTimes(1);
  });
});

describe('syncPendingUploads', () => {
  it('com envio concluído, atualiza dashboard, históricos e a fila', async () => {
    await enqueue('workout', 'a', payload('a'));
    sendMock.mockResolvedValueOnce(response('a') as never);
    mockInvalidate.mockClear();

    await syncPendingUploads();

    const keys = mockInvalidate.mock.calls.map((call) => (call as unknown[])[0]);
    expect(keys).toEqual(
      expect.arrayContaining([
        { queryKey: ['dashboard'] },
        { queryKey: ['workoutSessions'] },
        { queryKey: ['cardioSessions'] },
        { queryKey: ['exerciseProgress'] },
        { queryKey: ['lastPerformance'] },
        { queryKey: ['pendingUploads'] },
      ]),
    );
  });

  it('sem envio, só atualiza a fila', async () => {
    await enqueue('workout', 'a', payload('a'));
    sendMock.mockRejectedValueOnce(new NetworkError('offline'));
    mockInvalidate.mockClear();

    await syncPendingUploads();

    expect(mockInvalidate.mock.calls.map((call) => (call as unknown[])[0])).toEqual([
      { queryKey: ['pendingUploads'] },
    ]);
  });
});

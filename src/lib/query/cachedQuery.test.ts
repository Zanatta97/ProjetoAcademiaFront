import { readCache, writeCache } from '@/lib/db/cache';
import { ApiError, NetworkError } from '@/lib/http/ApiError';
import { cachedQuery, getOfflineNotice, OFFLINE_NOTICE } from '@/lib/query/cachedQuery';

jest.mock('@/lib/db/cache', () => ({
  readCache: jest.fn(),
  writeCache: jest.fn(),
}));

const readCacheMock = jest.mocked(readCache);
const writeCacheMock = jest.mocked(writeCache);

const KEY = 'workouts';
const workouts = [{ id: '1', name: 'Treino A' }];

beforeEach(() => {
  readCacheMock.mockReset();
  writeCacheMock.mockReset().mockResolvedValue('2026-12-05T20:00:00.000Z');
});

describe('cachedQuery', () => {
  it('com rede, devolve o dado da API e grava no cache', async () => {
    const result = await cachedQuery(KEY, async () => workouts);

    expect(result.data).toEqual(workouts);
    expect(result.fromCache).toBe(false);
    expect(writeCacheMock).toHaveBeenCalledWith(KEY, workouts);
    expect(readCacheMock).not.toHaveBeenCalled();
  });

  it('falha ao gravar o cache não derruba a leitura', async () => {
    writeCacheMock.mockRejectedValueOnce(new Error('disco cheio'));

    await expect(cachedQuery(KEY, async () => workouts)).resolves.toMatchObject({
      data: workouts,
      fromCache: false,
    });
  });

  it('sem rede e com cache, devolve o cache marcado como fromCache', async () => {
    readCacheMock.mockResolvedValueOnce({ data: workouts, updatedAt: '2026-12-04T10:00:00.000Z' });

    const result = await cachedQuery(KEY, async () => {
      throw new NetworkError('offline');
    });

    expect(result).toEqual({
      data: workouts,
      fromCache: true,
      updatedAt: '2026-12-04T10:00:00.000Z',
    });
    expect(readCacheMock).toHaveBeenCalledWith(KEY);
    expect(writeCacheMock).not.toHaveBeenCalled();
  });

  it('sem rede e sem cache, relança o NetworkError', async () => {
    readCacheMock.mockResolvedValueOnce(null);
    const networkError = new NetworkError('timeout');

    await expect(
      cachedQuery(KEY, async () => {
        throw networkError;
      }),
    ).rejects.toBe(networkError);
  });

  it('erro da API não usa o cache', async () => {
    const apiError = new ApiError(500, { status: 500 });

    await expect(
      cachedQuery(KEY, async () => {
        throw apiError;
      }),
    ).rejects.toBe(apiError);
    expect(readCacheMock).not.toHaveBeenCalled();
  });
});

describe('getOfflineNotice', () => {
  it('mostra a faixa só quando o dado veio do cache', () => {
    expect(getOfflineNotice({ fromCache: true })).toBe(OFFLINE_NOTICE);
    expect(OFFLINE_NOTICE).toBe('Sem conexão — exibindo os últimos dados');
    expect(getOfflineNotice({ fromCache: false })).toBeNull();
    expect(getOfflineNotice(undefined)).toBeNull();
  });
});

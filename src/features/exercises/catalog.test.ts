import { listExercises } from '@/features/exercises/api';
import {
  ALL_EXERCISES_CACHE_KEY,
  CATALOG_PAGE_SIZE,
  fetchAllExercises,
} from '@/features/exercises/catalog';
import type { ExerciseResponse } from '@/features/exercises/types';
import { readCache, writeCache } from '@/lib/db/cache';
import type { PagedResponse } from '@/lib/http/types';
import { NetworkError } from '@/lib/http/ApiError';

jest.mock('@/features/exercises/api', () => ({ listExercises: jest.fn() }));
jest.mock('@/lib/db/cache', () => ({ readCache: jest.fn(), writeCache: jest.fn() }));

const listMock = jest.mocked(listExercises);
const readCacheMock = jest.mocked(readCache);
const writeCacheMock = jest.mocked(writeCache);

const exercise = (id: number): ExerciseResponse => ({
  id,
  name: `Exercício ${id}`,
  muscleGroup: 'Chest',
  isArchived: id === 3,
  observations: null,
  isGlobal: id === 1,
});

function page(number: number, items: ExerciseResponse[], totalPages: number) {
  const result: PagedResponse<ExerciseResponse> = {
    items,
    page: number,
    pageSize: CATALOG_PAGE_SIZE,
    totalCount: 5,
    totalPages,
    hasPreviousPage: number > 1,
    hasNextPage: number < totalPages,
  };
  return result;
}

beforeEach(() => {
  listMock.mockReset();
  readCacheMock.mockReset();
  writeCacheMock.mockReset().mockResolvedValue('2026-12-05T20:00:00.000Z');
});

describe('fetchAllExercises', () => {
  it('percorre todas as páginas de 100, com arquivados, e grava a lista completa', async () => {
    listMock
      .mockResolvedValueOnce(page(1, [exercise(1), exercise(2)], 3))
      .mockResolvedValueOnce(page(2, [exercise(3), exercise(4)], 3))
      .mockResolvedValueOnce(page(3, [exercise(5)], 3));

    const result = await fetchAllExercises();

    expect(listMock).toHaveBeenCalledTimes(3);
    expect(listMock).toHaveBeenNthCalledWith(
      1,
      { includeArchived: true },
      { page: 1, pageSize: 100 },
    );
    expect(listMock).toHaveBeenNthCalledWith(
      3,
      { includeArchived: true },
      { page: 3, pageSize: 100 },
    );
    expect(result.fromCache).toBe(false);
    expect(result.data.map((item) => item.id)).toEqual([1, 2, 3, 4, 5]);
    expect(writeCacheMock).toHaveBeenCalledTimes(1);
    expect(writeCacheMock).toHaveBeenCalledWith(ALL_EXERCISES_CACHE_KEY, result.data);
    expect(ALL_EXERCISES_CACHE_KEY).toBe('exercises:all');
  });

  it('com uma página só, faz uma chamada', async () => {
    listMock.mockResolvedValueOnce(page(1, [exercise(1)], 1));

    await expect(fetchAllExercises()).resolves.toMatchObject({ data: [exercise(1)] });
    expect(listMock).toHaveBeenCalledTimes(1);
  });

  it('sem rede no meio do caminho, devolve o catálogo gravado e não grava lista parcial', async () => {
    listMock
      .mockResolvedValueOnce(page(1, [exercise(1)], 2))
      .mockRejectedValueOnce(new NetworkError('offline'));
    readCacheMock.mockResolvedValueOnce({
      data: [exercise(9)],
      updatedAt: '2026-12-04T10:00:00.000Z',
    });

    const result = await fetchAllExercises();

    expect(result).toEqual({
      data: [exercise(9)],
      fromCache: true,
      updatedAt: '2026-12-04T10:00:00.000Z',
    });
    expect(readCacheMock).toHaveBeenCalledWith('exercises:all');
    expect(writeCacheMock).not.toHaveBeenCalled();
  });
});

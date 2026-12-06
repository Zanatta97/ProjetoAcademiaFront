import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { PagedResponse } from '@/lib/http/types';
import { cachedQuery, type Cached } from '@/lib/query/cachedQuery';

import {
  archiveExercise,
  createExercise,
  getExercise,
  listExercises,
  unarchiveExercise,
  updateExercise,
} from './api';
import { fetchAllExercises } from './catalog';
import type { ExerciseFilters, ExerciseRequest, ExerciseResponse } from './types';

export const EXERCISES_PAGE_SIZE = 30;

interface NormalizedFilters {
  search: string;
  muscleGroup: ExerciseFilters['muscleGroup'];
  includeArchived: boolean;
}

function normalize({ search, muscleGroup, includeArchived }: ExerciseFilters): NormalizedFilters {
  return {
    search: search?.trim() ?? '',
    muscleGroup: muscleGroup ?? null,
    includeArchived: includeArchived ?? false,
  };
}

export const exerciseKeys = {
  all: ['exercises'] as const,
  lists: () => [...exerciseKeys.all, 'list'] as const,
  list: (filters: ExerciseFilters) => [...exerciseKeys.lists(), normalize(filters)] as const,
  detail: (id: number) => [...exerciseKeys.all, 'detail', id] as const,
  catalog: () => [...exerciseKeys.all, 'catalog'] as const,
};

/** Chave do `api_cache` de uma página da listagem sem busca. */
export function exercisePageCacheKey(filters: NormalizedFilters, page: number): string {
  return `exercises:list:${filters.muscleGroup ?? 'all'}:${filters.includeArchived ? 'archived' : 'active'}:page:${page}`;
}

/**
 * Catálogo paginado com filtros ("carregar mais" ao rolar). Sem busca, cada página passa pelo
 * `cachedQuery` e abre offline. Com busca, vai sempre à API: cada termo digitado viraria uma linha
 * nova no cache.
 */
export function useExercisesQuery(filters: ExerciseFilters) {
  const normalized = normalize(filters);

  return useInfiniteQuery({
    queryKey: exerciseKeys.list(normalized),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }): Promise<Cached<PagedResponse<ExerciseResponse>>> => {
      const fetcher = () =>
        listExercises(normalized, { page: pageParam, pageSize: EXERCISES_PAGE_SIZE }, signal);

      if (normalized.search) {
        return { data: await fetcher(), fromCache: false, updatedAt: new Date().toISOString() };
      }
      return cachedQuery(exercisePageCacheKey(normalized, pageParam), fetcher);
    },
    getNextPageParam: (lastPage) =>
      lastPage.data.hasNextPage ? lastPage.data.page + 1 : undefined,
  });
}

export function useExerciseQuery(id: number) {
  return useQuery({
    queryKey: exerciseKeys.detail(id),
    queryFn: ({ signal }) => cachedQuery(`exercises:${id}`, () => getExercise(id, signal)),
    enabled: Number.isSafeInteger(id) && id > 0,
  });
}

/** Catálogo completo (ver `fetchAllExercises`), para o seletor da ficha e o treino offline. */
export function useAllExercisesQuery() {
  return useQuery({
    queryKey: exerciseKeys.catalog(),
    queryFn: () => fetchAllExercises(),
  });
}

/** Depois de qualquer mudança: o exercício alterado entra no detalhe e as listas recarregam. */
function useOnExerciseChanged() {
  const queryClient = useQueryClient();

  return async (exercise: ExerciseResponse) => {
    queryClient.setQueryData<Cached<ExerciseResponse>>(exerciseKeys.detail(exercise.id), {
      data: exercise,
      fromCache: false,
      updatedAt: new Date().toISOString(),
    });
    await queryClient.invalidateQueries({ queryKey: exerciseKeys.lists() });
    await queryClient.invalidateQueries({ queryKey: exerciseKeys.catalog() });
  };
}

export function useCreateExerciseMutation() {
  const onChanged = useOnExerciseChanged();
  return useMutation({
    mutationFn: (request: ExerciseRequest) => createExercise(request),
    onSuccess: onChanged,
  });
}

export function useUpdateExerciseMutation(id: number) {
  const onChanged = useOnExerciseChanged();
  return useMutation({
    mutationFn: (request: ExerciseRequest) => updateExercise(id, request),
    onSuccess: onChanged,
  });
}

/** Arquiva (`archived: true`) ou desarquiva (`false`). */
export function useSetExerciseArchivedMutation(id: number) {
  const onChanged = useOnExerciseChanged();
  return useMutation({
    mutationFn: (archived: boolean) => (archived ? archiveExercise(id) : unarchiveExercise(id)),
    onSuccess: onChanged,
  });
}

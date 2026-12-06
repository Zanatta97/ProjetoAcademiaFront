import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/queries';
import { ApiError } from '@/lib/http/ApiError';
import { cachedQuery } from '@/lib/query/cachedQuery';

import { createWeightEntry, deleteWeightEntry, listWeightEntries } from './api';
import type { WeightEntryRequest } from './types';

export const WEIGHT_PAGE_SIZE = 20;

export const weightKeys = {
  all: ['weight-entries'] as const,
  list: () => [...weightKeys.all, 'list'] as const,
};

/** Chave do `api_cache` de cada página do histórico. */
export const weightPageCacheKey = (page: number): string => `weight-entries:page:${page}`;

/**
 * Histórico de peso paginado ("carregar mais"). Cada página passa pelo `cachedQuery`, então o
 * histórico já visto abre sem rede.
 */
export function useWeightEntriesQuery() {
  return useInfiniteQuery({
    queryKey: weightKeys.list(),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      cachedQuery(weightPageCacheKey(pageParam), () =>
        listWeightEntries({ page: pageParam, pageSize: WEIGHT_PAGE_SIZE }, signal),
      ),
    getNextPageParam: (lastPage) =>
      lastPage.data.hasNextPage ? lastPage.data.page + 1 : undefined,
  });
}

/** Novo registro de peso. Recarrega o histórico e o IMC (que usa o peso mais recente). */
export function useCreateWeightEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: WeightEntryRequest) => createWeightEntry(request),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: weightKeys.all }),
        queryClient.invalidateQueries({ queryKey: profileKeys.bmi() }),
      ]);
    },
  });
}

/**
 * Apaga um registro de peso. 404 conta como sucesso: o registro já não existe (ex.: apagado em
 * outro aparelho), e a recarga tira ele da lista. Recarrega o histórico e o perfil com o IMC (o
 * peso mais recente pode ter mudado).
 */
export function useDeleteWeightEntryMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: number) => {
      try {
        await deleteWeightEntry(id);
      } catch (error) {
        if (!(error instanceof ApiError && error.status === 404)) {
          throw error;
        }
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: weightKeys.all }),
        queryClient.invalidateQueries({ queryKey: profileKeys.all }),
      ]);
    },
  });
}

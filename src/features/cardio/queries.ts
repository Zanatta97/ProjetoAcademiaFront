import { useInfiniteQuery } from '@tanstack/react-query';

import { cachedQuery } from '@/lib/query/cachedQuery';

import { listCardioSessions } from './api';

export const CARDIO_PAGE_SIZE = 20;

/** `['cardioSessions']` é invalidada pela fila quando um cardio chega à API. */
export const cardioKeys = {
  all: ['cardioSessions'] as const,
  list: () => [...cardioKeys.all, 'list'] as const,
};

/** Chave do `api_cache` de cada página do histórico. */
export const cardioPageCacheKey = (page: number): string => `cardio-sessions:page:${page}`;

/** Histórico de cardio paginado ("carregar mais"), com cada página no cache local. */
export function useCardioSessionsQuery() {
  return useInfiniteQuery({
    queryKey: cardioKeys.list(),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      cachedQuery(cardioPageCacheKey(pageParam), () =>
        listCardioSessions({ page: pageParam, pageSize: CARDIO_PAGE_SIZE }, signal),
      ),
    getNextPageParam: (lastPage) =>
      lastPage.data.hasNextPage ? lastPage.data.page + 1 : undefined,
  });
}

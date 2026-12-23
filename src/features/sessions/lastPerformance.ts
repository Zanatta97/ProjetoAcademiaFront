/**
 * Dicas do treino: as séries da última execução de cada exercício da ficha
 * (`GET /api/workouts/{id}/last-performance`).
 *
 * A última resposta fica no `api_cache` e é buscada onde a ficha também é (lista e detalhe), para o
 * treino iniciado sem rede ter as dicas. Ao iniciar, elas são copiadas para a sessão: uma recarga no
 * meio do treino não muda o que o usuário já vê. Falha ou 404 só deixa o treino sem dicas.
 */
import { useQueries, useQuery, type Query } from '@tanstack/react-query';

import { readCache } from '@/lib/db/cache';
import { NetworkError } from '@/lib/http/ApiError';
import { cachedQuery, type Cached } from '@/lib/query/cachedQuery';
import { queryClient } from '@/lib/query/queryClient';

import { getLastPerformance } from './api';
import { normalizeLastPerformance } from './normalize';
import type { LastPerformanceResponse } from './types';

export const lastPerformanceKeys = {
  all: ['lastPerformance'] as const,
  detail: (workoutId: number) => [...lastPerformanceKeys.all, workoutId] as const,
};

/** Chave do `api_cache`. */
export const lastPerformanceCacheKey = (workoutId: number): string =>
  `workouts:${workoutId}:last-performance`;

/** Sem rede durante o treino, tenta de novo neste intervalo até as dicas chegarem. */
const RETRY_INTERVAL_MS = 60_000;

const isValidId = (id: number) => Number.isSafeInteger(id) && id > 0;

function lastPerformanceOptions(workoutId: number) {
  return {
    queryKey: lastPerformanceKeys.detail(workoutId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      cachedQuery(lastPerformanceCacheKey(workoutId), async () => {
        const response = await getLastPerformance(workoutId, signal);
        return normalizeLastPerformance(response) ?? [];
      }),
    enabled: isValidId(workoutId),
  };
}

/** Deixa as dicas das fichas gravadas no aparelho. O resultado não é usado na tela. */
export function usePrefetchLastPerformance(workoutIds: readonly number[]): void {
  useQueries({ queries: workoutIds.map((id) => lastPerformanceOptions(id)) });
}

/**
 * Dicas para um treino que começou sem elas (nada gravado no aparelho). `workoutId` 0 não consulta.
 * Enquanto a falha for de rede, tenta de novo de tempos em tempos.
 */
export function useMissingLastPerformance(
  workoutId: number,
): LastPerformanceResponse[] | undefined {
  const query = useQuery({
    ...lastPerformanceOptions(workoutId),
    refetchInterval: (current: Query<Cached<LastPerformanceResponse[]>>) =>
      current.state.error instanceof NetworkError ? RETRY_INTERVAL_MS : false,
  });
  return query.data?.data;
}

/** Última resposta gravada no aparelho; `null` sem registro ou se a leitura falhar. */
export async function readLastPerformance(
  workoutId: number,
): Promise<LastPerformanceResponse[] | null> {
  try {
    const cached = await readCache<unknown>(lastPerformanceCacheKey(workoutId));
    return normalizeLastPerformance(cached?.data);
  } catch {
    return null;
  }
}

/**
 * Busca de novo depois que um treino da ficha chega à API, para o próximo já ter as dicas novas
 * mesmo sem rede. Se falhar, fica a resposta anterior.
 */
export async function refreshLastPerformance(workoutId: number): Promise<void> {
  if (!isValidId(workoutId)) {
    return;
  }
  try {
    await queryClient.fetchQuery({ ...lastPerformanceOptions(workoutId), staleTime: 0 });
  } catch {
    // Dica é opcional: a próxima abertura da ficha tenta de novo.
  }
}

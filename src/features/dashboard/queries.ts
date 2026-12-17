import { useQuery } from '@tanstack/react-query';

import { cachedQuery } from '@/lib/query/cachedQuery';

import { getWeeklyDashboard } from './api';

/** `['dashboard']` é invalidada pela fila quando um treino ou cardio chega à API. */
export const dashboardKeys = {
  all: ['dashboard'] as const,
  /** `null` é a semana atual (a API decide qual é, pelo fuso do perfil). */
  weekly: (weekStart: string | null) =>
    [...dashboardKeys.all, 'weekly', weekStart ?? 'current'] as const,
};

/** Chave do `api_cache` de cada semana. */
export const weeklyDashboardCacheKey = (weekStart: string | null): string =>
  `dashboard:weekly:${weekStart ?? 'current'}`;

/**
 * Dashboard de uma semana, com fallback para o cache local. `weekStart` é a segunda da semana
 * (`YYYY-MM-DD`); `null` pede a semana atual.
 */
export function useWeeklyDashboardQuery(weekStart: string | null) {
  return useQuery({
    queryKey: dashboardKeys.weekly(weekStart),
    queryFn: ({ signal }) =>
      cachedQuery(weeklyDashboardCacheKey(weekStart), () => getWeeklyDashboard(weekStart, signal)),
  });
}

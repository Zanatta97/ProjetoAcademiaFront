import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type { WeeklyDashboardResponse } from './types';

/**
 * Dashboard da semana. Sem `startDate`, a semana de hoje no fuso do perfil; com ela
 * (`YYYY-MM-DD`), a semana que contém a data.
 */
export function getWeeklyDashboard(
  startDate: string | null,
  signal?: AbortSignal,
): Promise<WeeklyDashboardResponse> {
  return apiRequest<WeeklyDashboardResponse>('GET', endpoints.dashboard.weekly, {
    query: { startDate },
    signal,
  });
}

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { listWorkoutSessions } from '@/features/sessions/api';
import { normalizeWorkoutSession } from '@/features/sessions/normalize';
import { normalizeLoad } from '@/features/sessions/weightTypes';
import { cachedQuery } from '@/lib/query/cachedQuery';
import { toDateOnly } from '@/utils/dates';

import { getAllExercisesProgress, getExerciseProgress } from './api';
import { periodRange, type PeriodId } from './logic/periods';
import type { DateRange, ExerciseProgressResponse } from './types';

/** `['exerciseProgress']` e `['workoutSessions']` são invalidadas pela fila ao enviar um treino. */
export const progressKeys = {
  all: ['exerciseProgress'] as const,
  list: (period: PeriodId, range: DateRange) =>
    [...progressKeys.all, 'list', period, range.startDate, range.endDate] as const,
  detail: (exerciseId: number, period: PeriodId, range: DateRange) =>
    [...progressKeys.all, 'detail', exerciseId, period, range.startDate, range.endDate] as const,
};

export const workoutSessionKeys = {
  all: ['workoutSessions'] as const,
  list: () => [...workoutSessionKeys.all, 'list'] as const,
};

/**
 * Chaves do `api_cache`. Vão pelo período (não pelas datas) para não criar uma linha nova por dia:
 * offline, o período mostra o último resultado gravado dele.
 */
export const exercisesProgressCacheKey = (period: PeriodId): string =>
  `exercises-progress:${period}`;
export const exerciseProgressCacheKey = (exerciseId: number, period: PeriodId): string =>
  `exercise-progress:${exerciseId}:${period}`;
export const workoutSessionsPageCacheKey = (page: number): string =>
  `workout-sessions:page:${page}`;

export const WORKOUT_SESSIONS_PAGE_SIZE = 20;

const isValidId = (id: number) => Number.isSafeInteger(id) && id > 0;

/** O progresso gravado no aparelho por uma versão antiga só tem `weightKg`. */
const normalizeProgress = (response: ExerciseProgressResponse): ExerciseProgressResponse => ({
  ...response,
  progress: response.progress.map((point) => ({ ...point, ...normalizeLoad(point) })),
});

/** Evolução de todos os exercícios treinados no período (até hoje). */
export function useExercisesProgressQuery(period: PeriodId) {
  const range = periodRange(period, toDateOnly());
  return useQuery({
    queryKey: progressKeys.list(period, range),
    queryFn: async ({ signal }) => {
      const result = await cachedQuery(exercisesProgressCacheKey(period), () =>
        getAllExercisesProgress(range, signal),
      );
      return { ...result, data: result.data.map(normalizeProgress) };
    },
  });
}

/** Evolução de um exercício no período (até hoje). */
export function useExerciseProgressQuery(exerciseId: number, period: PeriodId) {
  const range = periodRange(period, toDateOnly());
  return useQuery({
    queryKey: progressKeys.detail(exerciseId, period, range),
    queryFn: async ({ signal }) => {
      const result = await cachedQuery(exerciseProgressCacheKey(exerciseId, period), () =>
        getExerciseProgress(exerciseId, range, signal),
      );
      return { ...result, data: normalizeProgress(result.data) };
    },
    enabled: isValidId(exerciseId),
  });
}

/** Histórico de treinos paginado ("carregar mais"), com cada página no cache local. */
export function useWorkoutSessionsQuery() {
  return useInfiniteQuery({
    queryKey: workoutSessionKeys.list(),
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const result = await cachedQuery(workoutSessionsPageCacheKey(pageParam), () =>
        listWorkoutSessions({ page: pageParam, pageSize: WORKOUT_SESSIONS_PAGE_SIZE }, signal),
      );
      const items = result.data.items.map(normalizeWorkoutSession);
      return { ...result, data: { ...result.data, items } };
    },
    getNextPageParam: (lastPage) =>
      lastPage.data.hasNextPage ? lastPage.data.page + 1 : undefined,
  });
}

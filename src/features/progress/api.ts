import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type { DateRange, ExerciseProgressResponse } from './types';

/** Evolução de um exercício no período (um ponto por dia). 404 se o exercício não existe. */
export function getExerciseProgress(
  exerciseId: number,
  { startDate, endDate }: DateRange,
  signal?: AbortSignal,
): Promise<ExerciseProgressResponse> {
  return apiRequest<ExerciseProgressResponse>(
    'GET',
    endpoints.exercises.progress(String(exerciseId)),
    { query: { startDate, endDate }, signal },
  );
}

/**
 * Evolução de todos os exercícios treinados no período.
 *
 * `includeArchivedExercises` vai sempre `true`: o validator da API usa `NotEmpty()` num `bool`, e
 * `false` é recusado com 400 (lacuna documentada). O app mostra todos (o histórico de um exercício
 * arquivado continua valendo) e marca os arquivados pelo catálogo.
 */
export function getAllExercisesProgress(
  { startDate, endDate }: DateRange,
  signal?: AbortSignal,
): Promise<ExerciseProgressResponse[]> {
  return apiRequest<ExerciseProgressResponse[]>('GET', endpoints.dashboard.progress, {
    query: { startDate, endDate, includeArchivedExercises: true },
    signal,
  });
}

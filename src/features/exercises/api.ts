import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';
import type { PagedResponse, PageQuery } from '@/lib/http/types';

import type { ExerciseFilters, ExerciseRequest, ExerciseResponse } from './types';

/** Catálogo (globais + do usuário), em ordem alfabética. */
export function listExercises(
  { search, muscleGroup, includeArchived = false }: ExerciseFilters = {},
  { page = 1, pageSize = 20 }: PageQuery = {},
  signal?: AbortSignal,
): Promise<PagedResponse<ExerciseResponse>> {
  return apiRequest<PagedResponse<ExerciseResponse>>('GET', endpoints.exercises.root, {
    query: {
      search: search?.trim() || undefined,
      muscleGroup: muscleGroup ?? undefined,
      // Só envia quando liga: o padrão da API já é `false`.
      includeArchived: includeArchived || undefined,
      page,
      pageSize,
    },
    signal,
  });
}

export function getExercise(id: number, signal?: AbortSignal): Promise<ExerciseResponse> {
  return apiRequest<ExerciseResponse>('GET', endpoints.exercises.byId(String(id)), { signal });
}

export function createExercise(request: ExerciseRequest): Promise<ExerciseResponse> {
  return apiRequest<ExerciseResponse>('POST', endpoints.exercises.root, { body: request });
}

export function updateExercise(id: number, request: ExerciseRequest): Promise<ExerciseResponse> {
  return apiRequest<ExerciseResponse>('PUT', endpoints.exercises.byId(String(id)), {
    body: request,
  });
}

export function archiveExercise(id: number): Promise<ExerciseResponse> {
  return apiRequest<ExerciseResponse>('POST', endpoints.exercises.archive(String(id)));
}

export function unarchiveExercise(id: number): Promise<ExerciseResponse> {
  return apiRequest<ExerciseResponse>('POST', endpoints.exercises.unarchive(String(id)));
}

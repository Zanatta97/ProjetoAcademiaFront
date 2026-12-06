import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type {
  CreateWorkoutRequest,
  UpdateWorkoutRequest,
  WorkoutFilters,
  WorkoutResponse,
  WorkoutSummaryResponse,
} from './types';

/** Fichas do usuário, sem paginação. Com `includeArchived`, vêm também as arquivadas. */
export function listWorkouts(
  { includeArchived = false }: WorkoutFilters = {},
  signal?: AbortSignal,
): Promise<WorkoutSummaryResponse[]> {
  return apiRequest<WorkoutSummaryResponse[]>('GET', endpoints.workouts.root, {
    // Só envia quando liga: o padrão da API já é `false`.
    query: { includeArchived: includeArchived || undefined },
    signal,
  });
}

export function getWorkout(id: number, signal?: AbortSignal): Promise<WorkoutResponse> {
  return apiRequest<WorkoutResponse>('GET', endpoints.workouts.byId(String(id)), { signal });
}

export function createWorkout(request: CreateWorkoutRequest): Promise<WorkoutResponse> {
  return apiRequest<WorkoutResponse>('POST', endpoints.workouts.root, { body: request });
}

/** Substitui a ficha inteira: a API apaga exercícios e séries e recria na ordem enviada. */
export function updateWorkout(id: number, request: UpdateWorkoutRequest): Promise<WorkoutResponse> {
  return apiRequest<WorkoutResponse>('PUT', endpoints.workouts.byId(String(id)), {
    body: request,
  });
}

export function archiveWorkout(id: number): Promise<WorkoutResponse> {
  return apiRequest<WorkoutResponse>('POST', endpoints.workouts.archive(String(id)));
}

export function unarchiveWorkout(id: number): Promise<WorkoutResponse> {
  return apiRequest<WorkoutResponse>('POST', endpoints.workouts.unarchive(String(id)));
}

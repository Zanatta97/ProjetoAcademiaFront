import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';
import type { PagedResponse, PageQuery } from '@/lib/http/types';

import type {
  CreateWorkoutSessionRequest,
  LastPerformanceResponse,
  WorkoutSessionResponse,
} from './types';

/**
 * Envia o treino finalizado. Reenvio do mesmo `clientId` é seguro: a API devolve a sessão já
 * gravada, sem duplicar. A resposta traz os recordes pessoais (`isPersonalRecord`).
 */
export function createWorkoutSession(
  request: CreateWorkoutSessionRequest,
): Promise<WorkoutSessionResponse> {
  return apiRequest<WorkoutSessionResponse>('POST', endpoints.workoutSessions.root, {
    body: request,
  });
}

/** Séries da última execução de cada exercício da ficha. 404 sem a ficha; vazia sem histórico. */
export function getLastPerformance(
  workoutId: number,
  signal?: AbortSignal,
): Promise<LastPerformanceResponse[]> {
  return apiRequest<LastPerformanceResponse[]>(
    'GET',
    endpoints.workouts.lastPerformance(String(workoutId)),
    { signal },
  );
}

/** Histórico de treinos, do mais recente para o mais antigo, com as séries de cada um. */
export function listWorkoutSessions(
  { page = 1, pageSize = 20 }: PageQuery = {},
  signal?: AbortSignal,
): Promise<PagedResponse<WorkoutSessionResponse>> {
  return apiRequest<PagedResponse<WorkoutSessionResponse>>('GET', endpoints.workoutSessions.root, {
    query: { page, pageSize },
    signal,
  });
}

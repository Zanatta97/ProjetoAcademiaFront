import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type { CreateWorkoutSessionRequest, WorkoutSessionResponse } from './types';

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

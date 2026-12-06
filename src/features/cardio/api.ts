import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';
import type { PagedResponse, PageQuery } from '@/lib/http/types';

import type { CardioSessionResponse, CreateCardioSessionRequest } from './types';

/** Envia o cardio finalizado. Reenvio do mesmo `clientId` devolve o já gravado, sem duplicar. */
export function createCardioSession(
  request: CreateCardioSessionRequest,
): Promise<CardioSessionResponse> {
  return apiRequest<CardioSessionResponse>('POST', endpoints.cardioSessions.root, {
    body: request,
  });
}

/** Histórico de cardio, do mais recente para o mais antigo. */
export function listCardioSessions(
  { page = 1, pageSize = 20 }: PageQuery = {},
  signal?: AbortSignal,
): Promise<PagedResponse<CardioSessionResponse>> {
  return apiRequest<PagedResponse<CardioSessionResponse>>('GET', endpoints.cardioSessions.root, {
    query: { page, pageSize },
    signal,
  });
}

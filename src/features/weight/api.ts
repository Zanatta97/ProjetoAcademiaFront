import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';
import type { PagedResponse, PageQuery } from '@/lib/http/types';

import type { WeightEntryRequest, WeightEntryResponse } from './types';

/** Histórico de peso, do mais recente para o mais antigo. */
export function listWeightEntries(
  { page = 1, pageSize = 20 }: PageQuery = {},
  signal?: AbortSignal,
): Promise<PagedResponse<WeightEntryResponse>> {
  return apiRequest<PagedResponse<WeightEntryResponse>>('GET', endpoints.weightEntries.root, {
    query: { page, pageSize },
    signal,
  });
}

/** Novo registro. A API responde 201 com o registro criado. */
export function createWeightEntry(request: WeightEntryRequest): Promise<WeightEntryResponse> {
  return apiRequest<WeightEntryResponse>('POST', endpoints.weightEntries.root, { body: request });
}

/** Apaga um registro. A API responde 204; 404 quando o registro já não existe. */
export function deleteWeightEntry(id: number): Promise<void> {
  return apiRequest<void>('DELETE', endpoints.weightEntries.byId(String(id)));
}

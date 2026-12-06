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

export function createWeightEntry(request: WeightEntryRequest): Promise<WeightEntryResponse> {
  return apiRequest<WeightEntryResponse>('POST', endpoints.weightEntries.root, { body: request });
}

import { ApiError } from '@/lib/http/ApiError';
import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type {
  UpsertUserProfileRequest,
  UserProfileBmiResponse,
  UserProfileResponse,
} from './types';

/**
 * Perfil do usuário. Enquanto o perfil não foi salvo, a API devolve os padrões do domínio (sem
 * altura, meta 0, descanso 90 s, fuso `America/Sao_Paulo`): a resposta é sempre um perfil.
 */
export function getProfile(signal?: AbortSignal): Promise<UserProfileResponse> {
  return apiRequest<UserProfileResponse>('GET', endpoints.profile.root, { signal });
}

/** Cria o perfil no primeiro envio e atualiza nos seguintes. */
export function upsertProfile(request: UpsertUserProfileRequest): Promise<UserProfileResponse> {
  return apiRequest<UserProfileResponse>('PUT', endpoints.profile.root, { body: request });
}

/**
 * Peso mais recente e IMC, ou `null` quando a API não tem como calcular:
 * - 404: perfil nunca salvo ou nenhum registro de peso;
 * - 400: perfil sem altura (`DomainException` → "Regra de Negócio Violada"; a rota não recebe
 *   entrada, então é o único 400 possível).
 *
 * Qualquer outro erro sobe.
 */
export async function getBmi(signal?: AbortSignal): Promise<UserProfileBmiResponse | null> {
  try {
    return await apiRequest<UserProfileBmiResponse>('GET', endpoints.profile.bmi, { signal });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) {
      return null;
    }
    throw error;
  }
}

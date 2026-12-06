import { ApiError } from '@/lib/http/ApiError';
import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type {
  UpsertUserProfileRequest,
  UserProfileBmiResponse,
  UserProfileResponse,
} from './types';

/** 404 vira `null`; qualquer outro erro sobe. */
async function nullIfNotFound<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Perfil do usuário. A API responde 404 enquanto o perfil não foi salvo pela primeira vez (o
 * cadastro não cria o perfil): aqui isso vira `null`, e a tela mostra os valores padrão.
 */
export function getProfile(signal?: AbortSignal): Promise<UserProfileResponse | null> {
  return nullIfNotFound(apiRequest<UserProfileResponse>('GET', endpoints.profile.root, { signal }));
}

export function upsertProfile(request: UpsertUserProfileRequest): Promise<UserProfileResponse> {
  return apiRequest<UserProfileResponse>('PUT', endpoints.profile.root, { body: request });
}

/**
 * Peso mais recente e IMC. A API responde 404 sem perfil ou sem registro de peso: vira `null`.
 * Sem altura no perfil a API falha (500), então a tela só consulta quando há altura.
 */
export function getBmi(signal?: AbortSignal): Promise<UserProfileBmiResponse | null> {
  return nullIfNotFound(
    apiRequest<UserProfileBmiResponse>('GET', endpoints.profile.bmi, { signal }),
  );
}

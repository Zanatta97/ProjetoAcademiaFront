import { apiRequest } from '@/lib/http/client';
import { endpoints } from '@/lib/http/endpoints';

import type {
  AccessTokenResponse,
  InfoResponse,
  LoginRequest,
  RefreshRequest,
  RegisterRequest,
} from './types';

/** Login com bearer token (sem cookie). 401 = e-mail ou senha incorretos. */
export function login(request: LoginRequest): Promise<AccessTokenResponse> {
  return apiRequest<AccessTokenResponse>('POST', endpoints.auth.login, {
    body: request,
    auth: false,
  });
}

/** Cadastro. Sucesso é 200 sem corpo; não autentica (o login vem em seguida). */
export function register(request: RegisterRequest): Promise<void> {
  return apiRequest<void>('POST', endpoints.auth.register, { body: request, auth: false });
}

/**
 * Troca o refresh token por tokens novos. O client HTTP renova sozinho no 401; esta função existe
 * para uso explícito (ex.: renovar ao voltar do segundo plano).
 */
export function refresh(request: RefreshRequest): Promise<AccessTokenResponse> {
  return apiRequest<AccessTokenResponse>('POST', endpoints.auth.refresh, {
    body: request,
    auth: false,
  });
}

export function getAccountInfo(): Promise<InfoResponse> {
  return apiRequest<InfoResponse>('GET', endpoints.auth.manageInfo);
}

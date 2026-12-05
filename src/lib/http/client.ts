import Constants from 'expo-constants';

import { useAuthStore } from '@/lib/auth/authStore';
import {
  getAccessToken,
  getRefreshToken,
  saveTokens,
  type AuthTokens,
} from '@/lib/auth/tokenStorage';

import { ApiError, NetworkError } from './ApiError';
import { endpoints } from './endpoints';
import { parseProblemDetails } from './problemDetails';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  /** Serializado como JSON. */
  body?: unknown;
  /** Valores `null` e `undefined` ficam fora da query string. */
  query?: Record<string, QueryValue>;
  /** Envia o bearer token e renova no 401. Padrão: `true`. Login e cadastro usam `false`. */
  auth?: boolean;
  /** Cancelamento externo (ex.: o `signal` do TanStack Query). */
  signal?: AbortSignal;
  /** Padrão: 15 s. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 15_000;

export const MISSING_API_URL_MESSAGE =
  'EXPO_PUBLIC_API_URL não está definido. Copie o .env.example para .env, informe o endereço da ' +
  'API e reinicie o Metro.';

/**
 * Endereço da API, sem barra no fim. O Expo embute `EXPO_PUBLIC_*` no bundle; o `extra.apiUrl` do
 * `app.config.ts` é a segunda fonte.
 */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  const fromConfig: unknown = Constants.expoConfig?.extra?.apiUrl;
  const url = fromEnv || (typeof fromConfig === 'string' ? fromConfig : '');

  if (!url.trim()) {
    throw new Error(MISSING_API_URL_MESSAGE);
  }
  return url.trim().replace(/\/+$/, '');
}

export function buildQueryString(query: Record<string, QueryValue> | undefined): string {
  if (!query) {
    return '';
  }

  const pairs = Object.entries(query)
    .filter((entry): entry is [string, string | number | boolean] => entry[1] != null)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);

  return pairs.length > 0 ? `?${pairs.join('&')}` : '';
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

/** Uma ida à API, sem renovação de token. Falha de rede e timeout viram `NetworkError`. */
async function send(
  method: HttpMethod,
  path: string,
  options: RequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const url = `${getApiBaseUrl()}${path}${buildQueryString(options.query)}`;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  const external = options.signal;
  const onExternalAbort = () => controller.abort();
  if (external?.aborted) {
    controller.abort();
  } else {
    external?.addEventListener('abort', onExternalAbort);
  }

  try {
    return await fetch(url, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new NetworkError('timeout', error);
    }
    // Cancelamento pedido por quem chamou não é falha de rede: devolve o erro original.
    if (external?.aborted && isAbortError(error)) {
      throw error;
    }
    throw new NetworkError('offline', error);
  } finally {
    clearTimeout(timeout);
    external?.removeEventListener('abort', onExternalAbort);
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  let body = '';
  try {
    body = await response.text();
  } catch {
    // Corpo ilegível: segue só com o status.
  }
  return new ApiError(response.status, parseProblemDetails(body, response.status));
}

/** Corpo de sucesso. 204 ou corpo vazio viram `undefined`. */
async function parseSuccess<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  const text = await response.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}

let refreshInFlight: Promise<string | null> | null = null;

async function performRefresh(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    await useAuthStore.getState().signOut();
    return null;
  }

  // Sem rede, o `NetworkError` sobe e a sessão local fica intacta.
  const response = await send('POST', endpoints.auth.refresh, { body: { refreshToken } }, null);

  if (response.ok) {
    const tokens = await parseSuccess<AuthTokens>(response);
    await saveTokens(tokens);
    return tokens.accessToken;
  }

  if (response.status === 400 || response.status === 401) {
    // Refresh recusado: o refresh token expirou ou foi revogado. Só o login resolve.
    await useAuthStore.getState().signOut();
    return null;
  }

  // 5xx e afins: problema do servidor, não da sessão. Mantém o login e propaga o erro.
  throw await toApiError(response);
}

/**
 * Renova o access token. Single-flight: chamadas concorrentes recebem a mesma promessa, então vários
 * 401 ao mesmo tempo geram um só refresh. Devolve o token novo, ou `null` se a sessão acabou.
 */
export function refreshAccessToken(): Promise<string | null> {
  refreshInFlight ??= performRefresh().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

/**
 * Requisição à API. Devolve o corpo de sucesso tipado; erro HTTP vira `ApiError` (com o
 * `ProblemDetails`) e falha de rede vira `NetworkError`.
 *
 * No 401 com `auth`, renova o token uma vez e repete. Refresh recusado encerra a sessão.
 */
export async function apiRequest<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const useAuth = options.auth ?? true;
  const usedToken = useAuth ? await getAccessToken() : null;

  let response = await send(method, path, options, usedToken);

  if (response.status === 401 && useAuth) {
    // Outra requisição pode ter renovado o token enquanto esta estava no ar.
    const currentToken = await getAccessToken();
    const nextToken =
      currentToken && currentToken !== usedToken ? currentToken : await refreshAccessToken();

    if (nextToken) {
      response = await send(method, path, options, nextToken);
    }
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  return parseSuccess<T>(response);
}

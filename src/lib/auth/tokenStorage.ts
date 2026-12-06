import * as SecureStore from 'expo-secure-store';

/** Resposta de login e de refresh do `MapIdentityApi`, no que importa para guardar a sessão. */
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Validade do access token, em segundos. */
  expiresIn: number;
}

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  /** Instante (ISO 8601) em que o access token expira. */
  expiresAt: string;
  email: string | null;
}

// Chaves do SecureStore aceitam só letras, números, ".", "-" e "_".
const keys = {
  accessToken: 'auth.accessToken',
  refreshToken: 'auth.refreshToken',
  expiresAt: 'auth.expiresAt',
  email: 'auth.email',
} as const;

/**
 * Cópia em memória da sessão, para o client não ler o Keystore a cada requisição.
 * `undefined` = ainda não lido; `null` = lido e sem sessão.
 */
let memory: StoredSession | null | undefined;

function toExpiresAt(expiresIn: number, now: Date): string {
  return new Date(now.getTime() + expiresIn * 1000).toISOString();
}

/** Lê a sessão guardada. Sem access ou refresh token, não há sessão. */
export async function loadSession(): Promise<StoredSession | null> {
  if (memory !== undefined) {
    return memory;
  }

  const [accessToken, refreshToken, expiresAt, email] = await Promise.all([
    SecureStore.getItemAsync(keys.accessToken),
    SecureStore.getItemAsync(keys.refreshToken),
    SecureStore.getItemAsync(keys.expiresAt),
    SecureStore.getItemAsync(keys.email),
  ]);

  memory =
    accessToken && refreshToken
      ? { accessToken, refreshToken, expiresAt: expiresAt ?? new Date(0).toISOString(), email }
      : null;
  return memory;
}

/** Grava a sessão inteira (login). */
export async function saveSession(
  tokens: AuthTokens,
  email: string,
  now: Date = new Date(),
): Promise<StoredSession> {
  const session: StoredSession = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt: toExpiresAt(tokens.expiresIn, now),
    email,
  };

  await Promise.all([
    SecureStore.setItemAsync(keys.accessToken, session.accessToken),
    SecureStore.setItemAsync(keys.refreshToken, session.refreshToken),
    SecureStore.setItemAsync(keys.expiresAt, session.expiresAt),
    SecureStore.setItemAsync(keys.email, email),
  ]);
  memory = session;
  return session;
}

/** Troca só os tokens (refresh), mantendo o e-mail da sessão. */
export async function saveTokens(tokens: AuthTokens, now: Date = new Date()): Promise<void> {
  const current = await loadSession();
  const expiresAt = toExpiresAt(tokens.expiresIn, now);

  await Promise.all([
    SecureStore.setItemAsync(keys.accessToken, tokens.accessToken),
    SecureStore.setItemAsync(keys.refreshToken, tokens.refreshToken),
    SecureStore.setItemAsync(keys.expiresAt, expiresAt),
  ]);
  memory = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    expiresAt,
    email: current?.email ?? null,
  };
}

/** Apaga tokens e e-mail. */
export async function clearSession(): Promise<void> {
  memory = null;
  await Promise.all(Object.values(keys).map((key) => SecureStore.deleteItemAsync(key)));
}

export async function getAccessToken(): Promise<string | null> {
  return (await loadSession())?.accessToken ?? null;
}

export async function getRefreshToken(): Promise<string | null> {
  return (await loadSession())?.refreshToken ?? null;
}

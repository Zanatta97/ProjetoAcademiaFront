/** Contrato do `MapIdentityApi` (`/api/auth`). */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

/** Resposta de login e de refresh. `expiresIn` em segundos. */
export interface AccessTokenResponse {
  tokenType: string;
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
}

/** `GET /api/auth/manage/info`. */
export interface InfoResponse {
  email: string;
  isEmailConfirmed: boolean;
}

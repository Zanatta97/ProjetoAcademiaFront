/** Contrato de `/api/profile`. */

export interface UserProfileResponse {
  userId: string;
  /**
   * Nome de exibição; `null` quando não informado. A API anterior ao campo não o devolve: quem lê
   * trata `undefined` como `null`.
   */
  name: string | null;
  /** cm; `null` quando o usuário não informou. */
  heightCm: number | null;
  weeklyCardioGoalMinutes: number;
  defaultRestTimeSeconds: number;
  /** IANA, ex.: `America/Sao_Paulo`. */
  timeZone: string;
}

/** `PUT /api/profile` (cria no primeiro envio, atualiza nos seguintes). */
export interface UpsertUserProfileRequest {
  /** O PUT substitui o perfil inteiro: omitir o nome o apaga. */
  name: string | null;
  heightCm: number | null;
  weeklyCardioGoalMinutes: number;
  defaultRestTimeSeconds: number;
  timeZone: string;
}

/** `GET /api/profile/bmi`: peso mais recente e IMC calculado pela API. */
export interface UserProfileBmiResponse {
  /** `YYYY-MM-DD`. */
  lastWeightDate: string;
  lastWeightKg: number;
  bmi: number;
}

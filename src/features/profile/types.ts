/** Contrato de `/api/profile`. */

export interface UserProfileResponse {
  userId: string;
  /** cm; `null` quando o usuário não informou. */
  heightCm: number | null;
  weeklyCardioGoalMinutes: number;
  defaultRestTimeSeconds: number;
  /** IANA, ex.: `America/Sao_Paulo`. */
  timeZone: string;
}

/** `PUT /api/profile` (cria no primeiro envio, atualiza nos seguintes). */
export interface UpsertUserProfileRequest {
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

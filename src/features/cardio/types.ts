/** Contrato de `/api/cardio-sessions` e o cardio em andamento no aparelho. */

/** Corpo de `POST /api/cardio-sessions`. A API deduplica por `clientId`. */
export interface CreateCardioSessionRequest {
  /** GUID gerado no aparelho ao iniciar. */
  clientId: string;
  startedAt: string;
  finishedAt: string;
}

/**
 * Resposta do `POST` (201) e do `GET /{id}`, e item do `GET` paginado. Não traz `clientId` nem a
 * duração: o app calcula a duração pelas datas.
 */
export interface CardioSessionResponse {
  /** `long` na API. */
  id: number;
  startedAt: string;
  finishedAt: string;
}

/** Cardio em andamento (`active_cardio`, no máximo um). */
export interface ActiveCardio {
  clientId: string;
  startedAt: string;
}

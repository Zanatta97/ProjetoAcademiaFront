/** Contrato de `/api/weight-entries`. */

/** `POST /api/weight-entries`. `entryDate` em `YYYY-MM-DD`; `weight` em kg (até 2 casas). */
export interface WeightEntryRequest {
  entryDate: string;
  weight: number;
}

/** Registro de peso: item do `GET` paginado e resposta do `POST` (201). */
export interface WeightEntryResponse {
  /** `long` na API; usado no `DELETE`. */
  id: number;
  userId: string;
  /** `YYYY-MM-DD`. */
  entryDate: string;
  /** kg. */
  weight: number;
}

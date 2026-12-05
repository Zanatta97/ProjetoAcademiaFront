/** Contrato de `/api/weight-entries`. */

/** `POST /api/weight-entries`. `entryDate` em `YYYY-MM-DD`; `weight` em kg (até 2 casas). */
export interface WeightEntryRequest {
  entryDate: string;
  weight: number;
}

/**
 * Registro de peso. A API não devolve o `id`, então o app não consegue apagar um registro
 * (o `DELETE` é por id) — lacuna documentada no Planejamento.
 */
export interface WeightEntryResponse {
  userId: string;
  /** `YYYY-MM-DD`. */
  entryDate: string;
  /** kg. */
  weight: number;
}

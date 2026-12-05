/** Lista paginada da API (`PagedResponse<T>`), devolvida no corpo, sem envelope. */
export interface PagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

/** Parâmetros de página aceitos pela API: `pageSize` vai de 1 a 100 (padrão 20). */
export interface PageQuery {
  page?: number;
  pageSize?: number;
}

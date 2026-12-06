import type { ProblemDetails } from './problemDetails';

/**
 * A API respondeu com status de erro. O corpo (`ProblemDetails`) vem junto para a tela traduzir a
 * mensagem e levar os erros de campo ao formulário.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly problem: ProblemDetails;

  constructor(status: number, problem: ProblemDetails) {
    super(problem.title ?? `Erro HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  /** Erros por campo do `ValidationProblemDetails`, como a API mandou (vazio quando não há). */
  get fieldErrors(): Record<string, string[]> {
    return this.problem.errors ?? {};
  }
}

export type NetworkErrorReason = 'offline' | 'timeout';

/**
 * A requisição não chegou a ter resposta: sem conexão, servidor fora do alcance ou tempo esgotado.
 * É o sinal para usar o cache local e manter a sessão.
 */
export class NetworkError extends Error {
  readonly reason: NetworkErrorReason;

  constructor(reason: NetworkErrorReason, cause?: unknown) {
    super(reason === 'timeout' ? 'Tempo de resposta esgotado' : 'Falha de rede', { cause });
    this.name = 'NetworkError';
    this.reason = reason;
    Object.setPrototypeOf(this, NetworkError.prototype);
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isNetworkError(error: unknown): error is NetworkError {
  return error instanceof NetworkError;
}

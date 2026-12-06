import { QueryClient } from '@tanstack/react-query';

import { ApiError, NetworkError } from '@/lib/http/ApiError';

const MAX_RETRIES = 2;

/**
 * Repete só o que pode dar certo na segunda tentativa: falha de rede e erro do servidor (5xx).
 * Erro 4xx é resposta definitiva (dado inválido, sem permissão, não encontrado).
 */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) {
    return false;
  }
  if (error instanceof NetworkError) {
    return true;
  }
  return error instanceof ApiError && error.status >= 500;
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      // Ficha, catálogo e perfil mudam pouco e quase sempre pelo próprio usuário (que invalida).
      staleTime: 60_000,
      // No celular não há "foco de janela"; a recarga é por pull-to-refresh e invalidação.
      refetchOnWindowFocus: false,
    },
    mutations: {
      // Mutação não se repete sozinha: o usuário vê o erro e decide.
      retry: false,
    },
  },
});

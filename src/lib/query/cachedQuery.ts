import { readCache, writeCache } from '@/lib/db/cache';
import { NetworkError } from '@/lib/http/ApiError';

/** Resultado de uma leitura que pode ter vindo do cache local. */
export interface Cached<T> {
  data: T;
  /** `true` quando a API não respondeu e o dado é o último gravado no aparelho. */
  fromCache: boolean;
  /** Instante (ISO 8601) em que o dado veio da API. */
  updatedAt: string;
}

/**
 * Leitura com fallback offline: tenta a API e grava o resultado em `api_cache`. Se a rede falhar
 * (`NetworkError`), devolve o último resultado gravado. Sem cache, ou com erro da API (4xx/5xx),
 * relança o erro para a tela mostrar o `ErrorState`.
 */
export async function cachedQuery<T>(key: string, fetcher: () => Promise<T>): Promise<Cached<T>> {
  let data: T;
  try {
    data = await fetcher();
  } catch (error) {
    if (!(error instanceof NetworkError)) {
      throw error;
    }

    const cached = await readCache<T>(key);
    if (!cached) {
      throw error;
    }
    return { data: cached.data, fromCache: true, updatedAt: cached.updatedAt };
  }

  const updatedAt = new Date().toISOString();
  try {
    await writeCache(key, data);
  } catch {
    // Falha ao gravar o cache não pode derrubar uma leitura que deu certo: a tela recebe o dado e
    // o cache fica com a versão anterior.
  }
  return { data, fromCache: false, updatedAt };
}

export const OFFLINE_NOTICE = 'Sem conexão — exibindo os últimos dados';

/** Texto da faixa offline quando o dado veio do cache; `null` quando veio da API. */
export function getOfflineNotice(
  result: Pick<Cached<unknown>, 'fromCache'> | undefined,
): string | null {
  return result?.fromCache ? OFFLINE_NOTICE : null;
}

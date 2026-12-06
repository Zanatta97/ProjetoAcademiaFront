import { getDatabase } from './database';

/** Último resultado gravado de uma leitura da API. */
export interface CacheEntry<T> {
  data: T;
  /** Instante (ISO 8601) em que o dado veio da API. */
  updatedAt: string;
}

interface CacheRow {
  json: string;
  updated_at: string;
}

/** Lê o cache de uma chave. Sem registro (ou com JSON corrompido), devolve `null`. */
export async function readCache<T>(key: string): Promise<CacheEntry<T> | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CacheRow>(
    'SELECT json, updated_at FROM api_cache WHERE key = ?',
    key,
  );
  if (!row) {
    return null;
  }

  try {
    return { data: JSON.parse(row.json) as T, updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

/** Grava (ou substitui) o cache de uma chave. Devolve o instante gravado. */
export async function writeCache(
  key: string,
  value: unknown,
  now: Date = new Date(),
): Promise<string> {
  const db = await getDatabase();
  const updatedAt = now.toISOString();
  await db.runAsync(
    'INSERT OR REPLACE INTO api_cache (key, json, updated_at) VALUES (?, ?, ?)',
    key,
    JSON.stringify(value),
    updatedAt,
  );
  return updatedAt;
}

/** Apaga todo o cache de leituras (logout). Não toca na sessão ativa nem na fila de envio. */
export async function clearCache(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM api_cache');
}

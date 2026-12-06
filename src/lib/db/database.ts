import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

import { migrateDatabase } from './migrations';

export const DATABASE_NAME = 'projetoacademia.db';

let databasePromise: Promise<SQLiteDatabase> | null = null;

async function openAndMigrate(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  // WAL: leitura não bloqueia escrita (o timer lê enquanto a série é gravada).
  await db.execAsync('PRAGMA journal_mode = WAL');
  await migrateDatabase(db);
  return db;
}

/**
 * Conexão única do app, aberta e migrada na primeira chamada. Serve tanto aos componentes (pelo
 * `DatabaseProvider`) quanto ao código fora do React (cache, logout, fila de envio).
 * Se a abertura falhar, a próxima chamada tenta de novo.
 */
export function getDatabase(): Promise<SQLiteDatabase> {
  databasePromise ??= openAndMigrate().catch((error: unknown) => {
    databasePromise = null;
    throw error;
  });
  return databasePromise;
}

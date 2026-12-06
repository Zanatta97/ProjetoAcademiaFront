import { createContext, useContext, type ReactNode } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';

const DatabaseContext = createContext<SQLiteDatabase | null>(null);

export interface DatabaseProviderProps {
  /** Conexão já aberta e migrada (`getDatabase()`). */
  database: SQLiteDatabase;
  children: ReactNode;
}

/** Disponibiliza o banco local para a árvore de componentes. */
export function DatabaseProvider({ database, children }: DatabaseProviderProps) {
  return <DatabaseContext.Provider value={database}>{children}</DatabaseContext.Provider>;
}

/** Banco local dentro de componentes. Só funciona abaixo do `DatabaseProvider`. */
export function useDatabase(): SQLiteDatabase {
  const database = useContext(DatabaseContext);
  if (!database) {
    throw new Error('useDatabase precisa estar dentro de <DatabaseProvider>.');
  }
  return database;
}

import type { SQLiteDatabase } from 'expo-sqlite';

import { LATEST_VERSION, migrateDatabase, migrations } from '@/lib/db/migrations';

/** Banco fake: guarda o `user_version` e registra o SQL executado. */
function fakeDatabase(initialVersion: number) {
  const state = { version: initialVersion, executed: [] as string[] };

  const db = {
    getFirstAsync: jest.fn(async () => ({ user_version: state.version })),
    withTransactionAsync: jest.fn(async (task: () => Promise<void>) => task()),
    execAsync: jest.fn(async (sql: string) => {
      const match = /PRAGMA user_version = (\d+)/.exec(sql);
      if (match) {
        state.version = Number(match[1]);
      } else {
        state.executed.push(sql);
      }
    }),
  };

  return { db: db as unknown as SQLiteDatabase, state };
}

describe('migrateDatabase', () => {
  it('banco novo recebe todas as migrations, cada uma na sua transação', async () => {
    const { db, state } = fakeDatabase(0);

    await migrateDatabase(db);

    expect(state.version).toBe(LATEST_VERSION);
    expect(state.executed).toEqual(migrations);
  });

  it('banco já atualizado não roda nada', async () => {
    const { db, state } = fakeDatabase(LATEST_VERSION);

    await migrateDatabase(db);

    expect(state.executed).toEqual([]);
  });

  it('recusa banco mais novo que o app', async () => {
    const { db } = fakeDatabase(LATEST_VERSION + 1);

    await expect(migrateDatabase(db)).rejects.toThrow(/mais nova que a deste app/);
  });

  it('a v1 cria todas as tabelas do planejamento', () => {
    const v1 = migrations[0] ?? '';

    for (const table of [
      'api_cache',
      'active_session',
      'session_sets',
      'active_cardio',
      'pending_uploads',
    ]) {
      expect(v1).toContain(`CREATE TABLE ${table} (`);
    }
  });

  it('a v2 acrescenta o rascunho do treino ativo e a linha da série', () => {
    const v2 = migrations[1] ?? '';

    expect(v2).toContain('ALTER TABLE active_session ADD COLUMN draft_json TEXT');
    expect(v2).toContain('ALTER TABLE session_sets ADD COLUMN row_key TEXT');
  });

  it('a v3 guarda a carga na unidade digitada; as séries que já existem ficam em kg', () => {
    const v3 = migrations[2] ?? '';

    expect(v3).toContain('ALTER TABLE session_sets RENAME COLUMN weight_kg TO weight');
    expect(v3).toContain("weight_type TEXT NOT NULL DEFAULT 'Kg'");
  });

  it('banco na v1 recebe só as seguintes', async () => {
    const { db, state } = fakeDatabase(1);

    await migrateDatabase(db);

    expect(state.version).toBe(LATEST_VERSION);
    expect(state.executed).toEqual(migrations.slice(1));
  });
});

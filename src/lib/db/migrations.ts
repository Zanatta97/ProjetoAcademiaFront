import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Migrations do banco local, em ordem. A versão aplicada fica no `PRAGMA user_version`: a migration
 * de índice `i` leva o banco à versão `i + 1`.
 *
 * Regra: migration publicada nunca muda. Alteração de esquema entra como item novo no fim da lista.
 */
export const migrations: readonly string[] = [
  // v1 — tabelas da liberação inicial (Planejamento do front, seção "Banco local").
  `
  CREATE TABLE api_cache (
    key TEXT PRIMARY KEY NOT NULL,
    json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  -- No máximo uma linha: a coluna id só aceita 1.
  CREATE TABLE active_session (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    client_id TEXT NOT NULL,
    workout_id TEXT NOT NULL,
    workout_json TEXT NOT NULL,
    started_at TEXT NOT NULL,
    rest_ends_at TEXT,
    rest_notification_id TEXT,
    current_exercise_index INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE session_sets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    planned_set_id TEXT,
    "order" INTEGER NOT NULL,
    set_type TEXT NOT NULL CHECK (set_type IN ('WarmUp', 'Feeder', 'Working', 'Drop')),
    weight_kg REAL NOT NULL,
    reps INTEGER NOT NULL,
    completed_at TEXT NOT NULL
  );

  CREATE INDEX ix_session_sets_client_id ON session_sets (client_id);

  -- No máximo uma linha, como active_session.
  CREATE TABLE active_cardio (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    client_id TEXT NOT NULL,
    started_at TEXT NOT NULL
  );

  CREATE TABLE pending_uploads (
    client_id TEXT PRIMARY KEY NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('workout', 'cardio')),
    payload_json TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TEXT NOT NULL
  );
  `,
  // v2 — treino ativo: o que a tela precisa para sobreviver a o app ser morto.
  // - `draft_json`: valores digitados nas séries ainda não concluídas e as séries extras.
  // - `row_key`: linha da tela à qual a série pertence (o mesmo exercício pode aparecer duas vezes
  //   na ficha, então `exercise_id` não basta).
  `
  ALTER TABLE active_session ADD COLUMN draft_json TEXT;
  ALTER TABLE session_sets ADD COLUMN row_key TEXT;
  CREATE UNIQUE INDEX ux_session_sets_client_row ON session_sets (client_id, row_key);
  `,
  // v3 — tipo de peso, observação por série e dicas da última execução.
  // - `weight`: o antigo `weight_kg`, agora na unidade de `weight_type`. As séries que já existem
  //   (treino em andamento durante a atualização) continuam em kg.
  // - `last_performance_json`: dicas copiadas ao iniciar; NULL enquanto não há nenhuma.
  `
  ALTER TABLE session_sets RENAME COLUMN weight_kg TO weight;
  ALTER TABLE session_sets ADD COLUMN weight_type TEXT NOT NULL DEFAULT 'Kg'
    CHECK (weight_type IN ('Kg', 'Lb', 'Plate'));
  ALTER TABLE session_sets ADD COLUMN observations TEXT;
  ALTER TABLE active_session ADD COLUMN last_performance_json TEXT;
  `,
];

/** Versão do esquema que este build do app espera. */
export const LATEST_VERSION = migrations.length;

export async function getUserVersion(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  return row?.user_version ?? 0;
}

/**
 * Aplica as migrations pendentes, cada uma na própria transação junto com o novo
 * `user_version`. Se uma falhar, o banco fica na última versão completa.
 */
export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  const currentVersion = await getUserVersion(db);

  if (currentVersion > LATEST_VERSION) {
    throw new Error(
      `O banco local está na versão ${currentVersion}, mais nova que a deste app (${LATEST_VERSION}).`,
    );
  }

  for (let version = currentVersion; version < LATEST_VERSION; version += 1) {
    const sql = migrations[version];
    if (sql === undefined) {
      break;
    }

    // Roda na abertura do app, antes de qualquer outra consulta: não há escrita concorrente.
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
      // PRAGMA não aceita parâmetro; o valor é um inteiro gerado aqui, não entrada de usuário.
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

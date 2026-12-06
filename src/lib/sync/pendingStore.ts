import { getDatabase } from '@/lib/db/database';

/** O que a fila envia: treino (`POST /api/workout-sessions`) ou cardio (`POST /api/cardio-sessions`). */
export type UploadKind = 'workout' | 'cardio';

/** Uma entrada de `pending_uploads`. */
export interface PendingUpload {
  clientId: string;
  kind: UploadKind;
  /** Corpo do `POST`, já validado ao finalizar. `null` se o JSON gravado estiver corrompido. */
  payload: unknown;
  /** Tentativas que falharam por rede ou erro do servidor. */
  attempts: number;
  /**
   * Motivo da recusa definitiva da API (4xx). Com ele preenchido, a fila deixa de tentar a entrada
   * até o usuário pedir de novo ("Enviar agora").
   */
  lastError: string | null;
  createdAt: string;
}

interface PendingUploadRow {
  client_id: string;
  kind: string;
  payload_json: string;
  attempts: number;
  last_error: string | null;
  created_at: string;
}

function parsePayload(json: string): unknown {
  try {
    return JSON.parse(json) as unknown;
  } catch {
    return null;
  }
}

function toPendingUpload(row: PendingUploadRow): PendingUpload {
  return {
    clientId: row.client_id,
    kind: row.kind === 'cardio' ? 'cardio' : 'workout',
    payload: parsePayload(row.payload_json),
    attempts: row.attempts,
    lastError: row.last_error,
    createdAt: row.created_at,
  };
}

/**
 * Grava uma entrada na fila. O mesmo `clientId` não entra duas vezes: a primeira gravação vale
 * (finalizar duas vezes por engano não troca o payload que pode já estar a caminho da API).
 */
export async function insertPendingUpload(
  kind: UploadKind,
  clientId: string,
  payload: unknown,
  now: Date = new Date(),
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR IGNORE INTO pending_uploads (client_id, kind, payload_json, attempts, last_error, created_at)
     VALUES (?, ?, ?, 0, NULL, ?)`,
    clientId,
    kind,
    JSON.stringify(payload),
    now.toISOString(),
  );
}

/** Fila inteira, na ordem em que foi finalizada. */
export async function listPendingUploads(): Promise<PendingUpload[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<PendingUploadRow>(
    `SELECT client_id, kind, payload_json, attempts, last_error, created_at
     FROM pending_uploads
     ORDER BY created_at, rowid`,
  );
  return rows.map(toPendingUpload);
}

export async function deletePendingUpload(clientId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM pending_uploads WHERE client_id = ?', clientId);
}

export async function markPendingUploadError(clientId: string, message: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE pending_uploads SET last_error = ? WHERE client_id = ?',
    message,
    clientId,
  );
}

export async function incrementPendingUploadAttempts(clientId: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE pending_uploads SET attempts = attempts + 1 WHERE client_id = ?',
    clientId,
  );
}

/** O usuário viu os erros e pediu para tentar de novo. */
export async function clearPendingUploadErrors(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE pending_uploads SET last_error = NULL WHERE last_error IS NOT NULL');
}

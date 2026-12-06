/** Cardio em andamento no SQLite (`active_cardio`, no máximo uma linha). */
import { getDatabase } from '@/lib/db/database';
import { enqueue } from '@/lib/sync/pendingQueue';

import type { ActiveCardio, CreateCardioSessionRequest } from './types';

interface ActiveCardioRow {
  client_id: string;
  started_at: string;
}

export async function loadActiveCardio(): Promise<ActiveCardio | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ActiveCardioRow>(
    'SELECT client_id, started_at FROM active_cardio WHERE id = 1',
  );
  return row ? { clientId: row.client_id, startedAt: row.started_at } : null;
}

/** Grava o início. Se já há um cardio em andamento, não substitui e devolve `false`. */
export async function startActiveCardio(cardio: ActiveCardio): Promise<boolean> {
  const db = await getDatabase();
  const result = await db.runAsync(
    'INSERT OR IGNORE INTO active_cardio (id, client_id, started_at) VALUES (1, ?, ?)',
    cardio.clientId,
    cardio.startedAt,
  );
  return result.changes > 0;
}

/** Descarta: apaga o cardio em andamento sem enviar nada. */
export async function discardActiveCardio(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM active_cardio WHERE id = 1');
}

/** Finaliza: o payload entra na fila e o cardio em andamento sai, na mesma transação. */
export async function finishActiveCardio(payload: CreateCardioSessionRequest): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await enqueue('cardio', payload.clientId, payload);
    await db.runAsync('DELETE FROM active_cardio WHERE id = 1');
  });
}

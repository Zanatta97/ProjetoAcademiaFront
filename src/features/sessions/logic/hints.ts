import type { LastPerformanceResponse, LastSetResponse } from '../types';
import type { SessionRow } from './sessionRows';

/** O que foi feito nesta mesma série na última execução do treino. */
export type RowHint = Pick<LastSetResponse, 'weight' | 'weightType' | 'reps' | 'observations'>;

const hintKey = (exerciseId: number, setType: string, setNumber: number): string =>
  `${exerciseId}|${setType}|${setNumber}`;

/**
 * Liga cada linha do treino à série da última execução, por exercício, tipo de série e posição.
 *
 * `rows` são as linhas da ficha inteira, na ordem da tela. A posição é contada como na API: por
 * `exerciseId` e tipo, começando em 1. O mesmo exercício duas vezes na ficha continua a contagem na
 * segunda aparição, e cada etapa do drop é uma série.
 */
export function buildRowHints(
  rows: readonly SessionRow[],
  lastPerformance: readonly LastPerformanceResponse[] | null,
): Map<string, RowHint> {
  const hints = new Map<string, RowHint>();
  if (!lastPerformance?.length) {
    return hints;
  }

  const lastSets = new Map<string, LastSetResponse>();
  for (const { exerciseId, sets } of lastPerformance) {
    for (const set of sets) {
      lastSets.set(hintKey(exerciseId, set.setType, set.setNumber), set);
    }
  }

  const counts = new Map<string, number>();
  for (const row of rows) {
    const countKey = `${row.exerciseId}|${row.setType}`;
    const setNumber = (counts.get(countKey) ?? 0) + 1;
    counts.set(countKey, setNumber);

    const last = lastSets.get(hintKey(row.exerciseId, row.setType, setNumber));
    if (last) {
      hints.set(row.key, last);
    }
  }
  return hints;
}

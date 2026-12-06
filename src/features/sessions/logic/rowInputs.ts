import { countDecimalPlaces, parseDecimal, parseInteger } from '@/utils/number';

import type { CompletedSet, RowDraft } from '../types';
import type { SessionRow } from './sessionRows';

/** Teto do `decimal(6,2)` da API. */
export const MAX_WEIGHT_KG = 9999.99;
/** Teto de bom senso do app (a API só exige > 0). */
export const MAX_REPS = 999;

/** Carga como o usuário digita: vírgula decimal, sem separador de milhar (`82,5`). */
export function weightToText(kg: number): string {
  return String(Math.round(kg * 100) / 100).replace('.', ',');
}

/** O que cada campo da linha mostra. */
export interface RowInputValues {
  weight: string;
  reps: string;
}

/**
 * Valores exibidos em cada linha de um exercício, por `rowKey`:
 *
 * 1. o que o usuário digitou (rascunho), se houver;
 * 2. senão, a série concluída daquela linha;
 * 3. senão, a linha anterior do mesmo exercício (pré-preenchimento: a carga costuma se repetir).
 *
 * A primeira linha sem nada fica vazia; a tela mostra o alvo como dica.
 */
export function resolveRowInputs(
  rows: readonly SessionRow[],
  completed: ReadonlyMap<string, CompletedSet>,
  drafts: Readonly<Record<string, RowDraft>>,
): Map<string, RowInputValues> {
  const result = new Map<string, RowInputValues>();
  let previous: RowInputValues = { weight: '', reps: '' };

  for (const row of rows) {
    const draft = drafts[row.key];
    const done = completed.get(row.key);
    const base: RowInputValues = done
      ? { weight: weightToText(done.weightKg), reps: String(done.reps) }
      : previous;

    const values: RowInputValues = {
      weight: draft?.weight ?? base.weight,
      reps: draft?.reps ?? base.reps,
    };
    result.set(row.key, values);
    previous = values;
  }

  return result;
}

export type ParsedRowInputs =
  { ok: true; weightKg: number; reps: number } | { ok: false; error: string };

/**
 * Valida os campos de uma linha antes de concluir. Carga vazia conta como 0 (peso do corpo);
 * repetições são obrigatórias.
 */
export function parseRowInputs(values: RowInputValues): ParsedRowInputs {
  const weightText = values.weight.trim();
  const weightKg = weightText === '' ? 0 : parseDecimal(weightText);
  if (weightKg === null) {
    return { ok: false, error: 'Carga inválida. Use só números, com vírgula nas casas decimais.' };
  }
  if (countDecimalPlaces(weightText) > 2) {
    return { ok: false, error: 'A carga aceita até 2 casas decimais.' };
  }
  if (weightKg > MAX_WEIGHT_KG) {
    return { ok: false, error: 'Carga acima do limite (9.999,99 kg).' };
  }

  const reps = parseInteger(values.reps);
  if (reps === null || reps <= 0) {
    return { ok: false, error: 'Informe as repetições.' };
  }
  if (reps > MAX_REPS) {
    return { ok: false, error: `No máximo ${MAX_REPS} repetições.` };
  }

  return { ok: true, weightKg, reps };
}

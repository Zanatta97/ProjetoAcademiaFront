import { countDecimalPlaces, parseDecimal, parseInteger } from '@/utils/number';

import type { CompletedSet, RowDraft } from '../types';
import { DEFAULT_WEIGHT_TYPE, weightTypeLabels, type WeightType } from '../weightTypes';
import type { RowHint } from './hints';
import type { SessionRow } from './sessionRows';

/** Teto do `decimal(6,2)` da API, na unidade digitada. */
export const MAX_WEIGHT = 9999.99;
/** Teto de bom senso do app (a API só exige > 0). */
export const MAX_REPS = 999;
/** `FieldLenghts.Observations` da API. */
export const MAX_OBSERVATIONS_LENGTH = 500;

/** Carga como o usuário digita: vírgula decimal, sem separador de milhar (`82,5`). */
export function weightToText(weight: number): string {
  return String(Math.round(weight * 100) / 100).replace('.', ',');
}

/** O que cada campo da linha mostra. */
export interface RowInputValues {
  weight: string;
  weightType: WeightType;
  reps: string;
  observations: string;
  /**
   * Carga da última execução, usada se o campo ficar vazio. `null` sem dica ou quando o usuário
   * trocou o tipo de peso (80 kg não viram 80 placas).
   */
  hintWeight: number | null;
  /** Só mostradas no campo vazio: nunca são gravadas sozinhas. */
  hintReps: number | null;
  hintObservations: string | null;
}

export const EMPTY_ROW_VALUES: RowInputValues = {
  weight: '',
  weightType: DEFAULT_WEIGHT_TYPE,
  reps: '',
  observations: '',
  hintWeight: null,
  hintReps: null,
  hintObservations: null,
};

/**
 * Valores exibidos em cada linha de um exercício, por `rowKey`:
 *
 * 1. o que o usuário digitou (rascunho), se houver;
 * 2. senão, a série concluída daquela linha;
 * 3. senão, com dica da última execução, o campo fica vazio e a dica aparece nele;
 * 4. senão, a linha anterior do mesmo exercício (pré-preenchimento: a carga costuma se repetir).
 *
 * O tipo de peso segue a mesma ordem (a dica dá o tipo) e, sem nada, é kg. A carga herdada só vale
 * no tipo em que foi registrada. A observação nunca é herdada.
 */
export function resolveRowInputs(
  rows: readonly SessionRow[],
  completed: ReadonlyMap<string, CompletedSet>,
  drafts: Readonly<Record<string, RowDraft>>,
  hints: ReadonlyMap<string, RowHint> = new Map(),
): Map<string, RowInputValues> {
  const result = new Map<string, RowInputValues>();
  let previous = EMPTY_ROW_VALUES;

  for (const row of rows) {
    const draft = drafts[row.key];
    const done = completed.get(row.key);
    const hint = hints.get(row.key);

    // A tela grava o tipo junto da carga digitada: carga sem tipo é de uma versão antiga, em kg.
    const draftWeightType = draft?.weightType ?? (draft?.weight ? DEFAULT_WEIGHT_TYPE : undefined);
    const weightType =
      draftWeightType ?? done?.weightType ?? hint?.weightType ?? previous.weightType;

    let base = { weight: '', reps: '' };
    if (done) {
      base = { weight: weightToText(done.weight), reps: String(done.reps) };
    } else if (!hint) {
      base = {
        weight: weightType === previous.weightType ? previous.weight : '',
        reps: previous.reps,
      };
    }

    const values: RowInputValues = {
      weight: draft?.weight ?? base.weight,
      weightType,
      reps: draft?.reps ?? base.reps,
      observations: draft?.observations ?? done?.observations ?? '',
      hintWeight: hint && hint.weightType === weightType ? hint.weight : null,
      hintReps: hint?.reps ?? null,
      hintObservations: hint?.observations ?? null,
    };
    result.set(row.key, values);
    previous = values;
  }

  return result;
}

/** Observação digitada → o que é gravado: sem espaços nas pontas; vazia vira `null`. */
export function parseObservations(text: string): string | null {
  return text.trim().slice(0, MAX_OBSERVATIONS_LENGTH) || null;
}

export type ParsedRowInputs =
  | {
      ok: true;
      weight: number;
      weightType: WeightType;
      reps: number;
      observations: string | null;
    }
  | { ok: false; error: string };

/**
 * Valida os campos de uma linha antes de concluir. Carga vazia usa a da dica; sem dica, conta como 0
 * (peso do corpo). Repetições são obrigatórias, mesmo com dica.
 */
export function parseRowInputs(values: RowInputValues): ParsedRowInputs {
  const { weightType } = values;
  const weightText = values.weight.trim();
  const weight = weightText === '' ? (values.hintWeight ?? 0) : parseDecimal(weightText);
  if (weight === null) {
    return { ok: false, error: 'Carga inválida. Use só números, com vírgula nas casas decimais.' };
  }
  if (countDecimalPlaces(weightText) > 2) {
    return { ok: false, error: 'A carga aceita até 2 casas decimais.' };
  }
  if (weight > MAX_WEIGHT) {
    return {
      ok: false,
      error: `Carga acima do limite (9.999,99 ${weightTypeLabels[weightType]}).`,
    };
  }

  const reps = parseInteger(values.reps);
  if (reps === null || reps <= 0) {
    return { ok: false, error: 'Informe as repetições.' };
  }
  if (reps > MAX_REPS) {
    return { ok: false, error: `No máximo ${MAX_REPS} repetições.` };
  }

  return {
    ok: true,
    weight,
    weightType,
    reps,
    observations: parseObservations(values.observations),
  };
}

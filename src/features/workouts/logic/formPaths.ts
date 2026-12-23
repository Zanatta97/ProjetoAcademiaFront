import type { Path } from 'react-hook-form';

import type { WorkoutFormInput } from '../schemas';

const ROOT_FIELDS = new Set(['name', 'observations', 'daysOfWeek', 'exercises']);
const EXERCISE_FIELDS = new Set(['exerciseId', 'restSeconds', 'observations', 'plannedSets']);
const SET_FIELDS = new Set(['quantity', 'setType', 'targetRepsMin', 'targetRepsMax']);

const asPath = (path: string) => path as Path<WorkoutFormInput>;

/**
 * Caminho de erro da API (já em notação de ponto: `exercises.0.plannedSets.1.targetRepsMax`) →
 * campo do formulário da ficha, conferindo se o exercício e a série existem nos `values`.
 *
 * - No drop, o formulário não tem mínimo/máximo: o erro de repetições vai para a primeira etapa.
 * - Etapa do drop (`dropTargetReps.2`) vira o campo dela (`dropTargetReps.2.value`).
 * - Qualquer outro caminho devolve `null` e a mensagem vai para a faixa geral.
 */
export function resolveWorkoutFieldPath(
  path: string,
  values: WorkoutFormInput,
): Path<WorkoutFormInput> | null {
  const parts = path.split('.');
  const [root, exerciseIndexText, exerciseField, setIndexText, setField, stageIndexText] = parts;

  if (!root || !ROOT_FIELDS.has(root)) {
    return null;
  }
  if (parts.length === 1) {
    return asPath(root);
  }
  if (root !== 'exercises' || exerciseIndexText === undefined) {
    return null;
  }

  const exerciseIndex = Number(exerciseIndexText);
  const exercise = values.exercises[exerciseIndex];
  if (!Number.isInteger(exerciseIndex) || !exercise) {
    return null;
  }
  const exercisePath = `exercises.${exerciseIndex}`;
  if (parts.length === 2) {
    // Erro no exercício como um todo: aparece junto do exercício.
    return asPath(`${exercisePath}.exerciseId`);
  }
  if (!exerciseField || !EXERCISE_FIELDS.has(exerciseField)) {
    return null;
  }
  if (parts.length === 3) {
    return asPath(`${exercisePath}.${exerciseField}`);
  }
  if (exerciseField !== 'plannedSets' || setIndexText === undefined) {
    return null;
  }

  const setIndex = Number(setIndexText);
  const set = exercise.plannedSets[setIndex];
  if (!Number.isInteger(setIndex) || !set) {
    return null;
  }
  const setPath = `${exercisePath}.plannedSets.${setIndex}`;
  if (parts.length === 4) {
    return asPath(`${setPath}.quantity`);
  }

  if (setField === 'dropTargetReps') {
    if (stageIndexText === undefined) {
      return asPath(`${setPath}.dropTargetReps`);
    }
    const stageIndex = Number(stageIndexText);
    return Number.isInteger(stageIndex) && set.dropTargetReps[stageIndex]
      ? asPath(`${setPath}.dropTargetReps.${stageIndex}.value`)
      : asPath(`${setPath}.dropTargetReps`);
  }

  if (!setField || !SET_FIELDS.has(setField) || parts.length > 5) {
    return null;
  }
  if (set.setType === 'Drop' && (setField === 'targetRepsMin' || setField === 'targetRepsMax')) {
    return asPath(`${setPath}.dropTargetReps.0.value`);
  }
  if (setField === 'targetRepsMax' && !set.isRange) {
    return asPath(`${setPath}.targetRepsMin`);
  }
  return asPath(`${setPath}.${setField}`);
}

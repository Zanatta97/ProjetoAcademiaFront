import type { PlannedSetFormInput, WorkoutExerciseFormInput, WorkoutFormInput } from '../schemas';
import type { SetType } from '../setTypes';
import type {
  CreateWorkoutRequest,
  PlannedSetRequest,
  PlannedSetResponse,
  WorkoutExerciseResponse,
  WorkoutResponse,
} from '../types';
import { parseDaysOfWeek } from './daysOfWeek';

/** O que as descrições precisam: serve para a resposta da API e para o request. */
export interface PlannedSetLike {
  quantity: number;
  setType: SetType | string;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  dropTargetReps?: readonly number[] | null;
}

/** Mesma regra do `PlannedSet.IsRange` da API: há máximo preenchido. */
export function isRepRange(set: Pick<PlannedSetLike, 'targetRepsMax'>): boolean {
  return set.targetRepsMax !== null && set.targetRepsMax > 0;
}

/**
 * Repetições alvo: `"10 reps"`, `"1 rep"`, `"6–8 reps"`; no drop, as etapas (`"10 → 8 → 6 reps"`).
 * Sem alvo, texto vazio.
 */
export function describeTargetReps(set: PlannedSetLike): string {
  const stages = set.dropTargetReps ?? [];
  if (set.setType === 'Drop' && stages.length > 0) {
    return `${stages.join(' → ')} reps`;
  }

  const min = set.targetRepsMin;
  if (min === null || min <= 0) {
    return '';
  }
  if (isRepRange(set)) {
    return `${min}–${set.targetRepsMax} reps`;
  }
  return `${min} ${min === 1 ? 'rep' : 'reps'}`;
}

/**
 * Série planejada em uma linha: `"3× 6–8 reps"`, `"1× 10 reps"`, `"1× drop 10 → 8 → 6 reps"`.
 * O tipo (aquecimento, trabalho…) fica de fora: a tela mostra a etiqueta colorida ao lado.
 */
export function describePlannedSet(set: PlannedSetLike): string {
  const reps = describeTargetReps(set);
  if (!reps) {
    return `${set.quantity} ${set.quantity === 1 ? 'série' : 'séries'}`;
  }
  const drop = set.setType === 'Drop' ? 'drop ' : '';
  return `${set.quantity}× ${drop}${reps}`;
}

/** Total de séries de um exercício (soma das quantidades). */
export function countPlannedSets(sets: readonly Pick<PlannedSetLike, 'quantity'>[]): number {
  return sets.reduce((total, set) => total + set.quantity, 0);
}

/** Total de séries da ficha. */
export function countWorkoutSets(
  exercises: readonly { plannedSets: readonly Pick<PlannedSetLike, 'quantity'>[] }[],
): number {
  return exercises.reduce((total, exercise) => total + countPlannedSets(exercise.plannedSets), 0);
}

/** `"4 exercícios · 14 séries"` */
export function describeWorkoutSize(
  exercises: readonly { plannedSets: readonly Pick<PlannedSetLike, 'quantity'>[] }[],
): string {
  const exerciseCount = exercises.length;
  const setCount = countWorkoutSets(exercises);
  return `${exerciseCount} ${exerciseCount === 1 ? 'exercício' : 'exercícios'} · ${setCount} ${
    setCount === 1 ? 'série' : 'séries'
  }`;
}

// ---------------------------------------------------------------------------------------------
// Formulário ↔ request ↔ resposta
// ---------------------------------------------------------------------------------------------

/** Série já validada pelo schema, com os números lidos. */
export interface ParsedPlannedSet {
  quantity: number;
  setType: SetType;
  isRange: boolean;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  dropTargetReps: number[];
}

/**
 * Série validada → `PlannedSetRequest`. No drop, a primeira etapa vai também como
 * `targetRepsMin` (a API exige > 0 em todo tipo) e o máximo vai `null`; fora do drop, as etapas
 * ficam de fora.
 */
export function toPlannedSetRequest(set: ParsedPlannedSet): PlannedSetRequest {
  if (set.setType === 'Drop') {
    return {
      quantity: set.quantity,
      setType: set.setType,
      targetRepsMin: set.dropTargetReps[0] ?? 0,
      targetRepsMax: null,
      dropTargetReps: [...set.dropTargetReps],
    };
  }
  return {
    quantity: set.quantity,
    setType: set.setType,
    targetRepsMin: set.targetRepsMin ?? 0,
    targetRepsMax: set.isRange ? set.targetRepsMax : null,
  };
}

const toText = (value: number | null | undefined): string =>
  value === null || value === undefined ? '' : String(value);

/** Linha nova de série: 3 de trabalho, repetições em branco. */
export function emptyPlannedSetForm(setType: SetType = 'Working'): PlannedSetFormInput {
  return {
    quantity: '3',
    setType,
    isRange: false,
    targetRepsMin: '',
    targetRepsMax: '',
    dropTargetReps: [{ value: '' }, { value: '' }],
  };
}

/** Etapas do drop no formulário: no mínimo duas linhas, mesmo que a resposta traga menos. */
function toDropStagesForm(set: PlannedSetResponse): { value: string }[] {
  const stages = set.dropTargetReps?.length
    ? set.dropTargetReps
    : set.targetRepsMin !== null
      ? [set.targetRepsMin]
      : [];
  const rows = stages.map((reps) => ({ value: String(reps) }));
  while (rows.length < 2) {
    rows.push({ value: '' });
  }
  return rows;
}

export function toPlannedSetFormInput(set: PlannedSetResponse): PlannedSetFormInput {
  const isDrop = set.setType === 'Drop';
  const range = !isDrop && isRepRange(set);
  return {
    quantity: toText(set.quantity),
    setType: set.setType,
    isRange: range,
    targetRepsMin: isDrop ? '' : toText(set.targetRepsMin),
    targetRepsMax: range ? toText(set.targetRepsMax) : '',
    dropTargetReps: isDrop ? toDropStagesForm(set) : [{ value: '' }, { value: '' }],
  };
}

const byOrder = <T extends { order: number }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => a.order - b.order);

export function toWorkoutExerciseFormInput(
  exercise: WorkoutExerciseResponse,
): WorkoutExerciseFormInput {
  return {
    exerciseId: exercise.exerciseId,
    exerciseName: exercise.exerciseName,
    restSeconds: toText(exercise.restSeconds),
    observations: exercise.observations ?? '',
    plannedSets: byOrder(exercise.plannedSets).map(toPlannedSetFormInput),
  };
}

/** Exercício recém-escolhido no catálogo: descanso do perfil e uma linha de série. */
export function newWorkoutExerciseForm(exercise: {
  id: number;
  name: string;
}): WorkoutExerciseFormInput {
  return {
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    restSeconds: '',
    observations: '',
    plannedSets: [emptyPlannedSetForm()],
  };
}

export const EMPTY_WORKOUT_FORM: WorkoutFormInput = {
  name: '',
  observations: '',
  daysOfWeek: [],
  exercises: [],
};

/** Ficha da API → valores iniciais do formulário de edição. */
export function toWorkoutFormInput(workout: WorkoutResponse): WorkoutFormInput {
  return {
    name: workout.name,
    observations: workout.observations ?? '',
    daysOfWeek: parseDaysOfWeek(workout.daysOfWeek),
    exercises: byOrder(workout.exercises).map(toWorkoutExerciseFormInput),
  };
}

/** Ficha da API → request equivalente (ex.: reenviar a ficha sem mudanças). */
export function toWorkoutRequest(workout: WorkoutResponse): CreateWorkoutRequest {
  return {
    name: workout.name,
    observations: workout.observations,
    daysOfWeek: workout.daysOfWeek,
    exercises: byOrder(workout.exercises).map((exercise) => ({
      exerciseId: exercise.exerciseId,
      restSeconds: exercise.restSeconds,
      // Ficha gravada no aparelho antes de o campo existir vem sem ele.
      observations: exercise.observations ?? null,
      plannedSets: byOrder(exercise.plannedSets).map((set) =>
        set.setType === 'Drop'
          ? {
              quantity: set.quantity,
              setType: set.setType,
              targetRepsMin: set.targetRepsMin ?? set.dropTargetReps?.[0] ?? 0,
              targetRepsMax: null,
              dropTargetReps: [...(set.dropTargetReps ?? [])],
            }
          : {
              quantity: set.quantity,
              setType: set.setType,
              targetRepsMin: set.targetRepsMin ?? 0,
              targetRepsMax: isRepRange(set) ? set.targetRepsMax : null,
            },
      ),
    })),
  };
}

/** Descanso em texto: `"45 s"`, `"1 min 30 s"`, `"2 min"`. */
export function formatRest(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes === 0) {
    return `${rest} s`;
  }
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}

/** Histórico de treinos: séries de uma sessão agrupadas por exercício. */
import type { SessionSetResponse } from '@/features/sessions/types';

export interface ExerciseSetGroup {
  exerciseId: number;
  exerciseName: string;
  /** Na ordem em que foram feitas (`order`). */
  sets: SessionSetResponse[];
  recordCount: number;
}

/**
 * Agrupa as séries por exercício, na ordem em que cada exercício apareceu no treino. O nome vem do
 * catálogo (`exercises:all`); exercício fora dele vira "Exercício".
 */
export function groupSetsByExercise(
  sets: readonly SessionSetResponse[],
  exerciseNames: ReadonlyMap<number, string>,
): ExerciseSetGroup[] {
  const groups = new Map<number, ExerciseSetGroup>();

  for (const set of [...sets].sort((a, b) => a.order - b.order)) {
    let group = groups.get(set.exerciseId);
    if (!group) {
      group = {
        exerciseId: set.exerciseId,
        exerciseName: exerciseNames.get(set.exerciseId) ?? 'Exercício',
        sets: [],
        recordCount: 0,
      };
      groups.set(set.exerciseId, group);
    }
    group.sets.push(set);
    if (set.isPersonalRecord) {
      group.recordCount += 1;
    }
  }
  return [...groups.values()];
}

/** Recordes oficiais (`isPersonalRecord`) da sessão. */
export function countPersonalRecords(sets: readonly SessionSetResponse[]): number {
  return sets.filter((set) => set.isPersonalRecord).length;
}

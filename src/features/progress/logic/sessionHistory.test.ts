import type { SessionSetResponse } from '@/features/sessions/types';

import { countPersonalRecords, groupSetsByExercise } from './sessionHistory';

const set = (
  order: number,
  exerciseId: number,
  weightKg: number,
  isPersonalRecord = false,
): SessionSetResponse => ({
  workoutSessionId: 1,
  exerciseId,
  plannedSetId: null,
  order,
  setType: 'Working',
  weight: weightKg,
  weightType: 'Kg',
  weightKg,
  reps: 8,
  completedAt: `2026-12-05T10:0${order}:00Z`,
  observations: null,
  isPersonalRecord,
});

describe('groupSetsByExercise', () => {
  const names = new Map([
    [1, 'Supino reto'],
    [2, 'Crucifixo'],
  ]);

  it('agrupa na ordem em que cada exercício apareceu, com as séries pela ordem', () => {
    const groups = groupSetsByExercise(
      [set(3, 1, 82.5, true), set(2, 2, 20), set(1, 1, 80), set(4, 2, 22)],
      names,
    );

    expect(groups.map((group) => group.exerciseName)).toEqual(['Supino reto', 'Crucifixo']);
    expect(groups[0]?.sets.map((item) => item.order)).toEqual([1, 3]);
    expect(groups[0]?.recordCount).toBe(1);
    expect(groups[1]?.sets.map((item) => item.weightKg)).toEqual([20, 22]);
  });

  it('exercício fora do catálogo vira "Exercício"', () => {
    expect(groupSetsByExercise([set(1, 9, 10)], names)[0]?.exerciseName).toBe('Exercício');
  });
});

describe('countPersonalRecords', () => {
  it('conta o isPersonalRecord oficial', () => {
    expect(countPersonalRecords([set(1, 1, 80), set(2, 1, 85, true), set(3, 2, 30, true)])).toBe(2);
  });
});

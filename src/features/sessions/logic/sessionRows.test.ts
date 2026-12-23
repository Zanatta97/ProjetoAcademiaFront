import type { WorkoutExerciseResponse, WorkoutResponse } from '@/features/workouts/types';

import { buildExerciseRows, countWorkoutRows, orderedExercises } from './sessionRows';

const bench: WorkoutExerciseResponse = {
  id: 10,
  exerciseId: 1,
  exerciseName: 'Supino reto',
  order: 1,
  restSeconds: 120,
  observations: null,
  plannedSets: [
    // Fora de ordem de propósito: a tela segue `order`.
    {
      id: 102,
      order: 2,
      quantity: 3,
      setType: 'Working',
      targetRepsMin: 6,
      targetRepsMax: 8,
      dropTargetReps: null,
    },
    {
      id: 101,
      order: 1,
      quantity: 1,
      setType: 'WarmUp',
      targetRepsMin: 15,
      targetRepsMax: null,
      dropTargetReps: null,
    },
    {
      id: 103,
      order: 3,
      quantity: 1,
      setType: 'Drop',
      targetRepsMin: 10,
      targetRepsMax: null,
      dropTargetReps: [10, 8],
    },
  ],
};

describe('buildExerciseRows', () => {
  it('expande a quantidade em linhas, com rótulo, alvo e série planejada', () => {
    const rows = buildExerciseRows(bench);

    expect(rows.map((row) => row.label)).toEqual(['W', '1', '2', '3', 'D', 'D']);
    expect(rows.map((row) => row.key)).toEqual(['10:0', '10:1', '10:2', '10:3', '10:4', '10:5']);
    expect(rows.map((row) => row.plannedSetId)).toEqual([101, 102, 102, 102, 103, 103]);
    expect(rows[0]).toMatchObject({ setType: 'WarmUp', target: '15 reps', targetReps: 15 });
    expect(rows[1]).toMatchObject({ setType: 'Working', target: '6–8 reps', targetReps: 6 });
    expect(rows.every((row) => row.exerciseId === 1 && !row.isExtra)).toBe(true);
  });

  it('cada etapa do drop vira uma linha com o alvo dela', () => {
    const drops = buildExerciseRows(bench).filter((row) => row.setType === 'Drop');

    expect(drops.map((row) => row.target)).toEqual(['10 reps', '8 reps']);
  });

  it('série extra é de trabalho, numerada em sequência e sem série planejada', () => {
    const rows = buildExerciseRows(bench, 2);
    const extras = rows.slice(-2);

    expect(extras).toEqual([
      expect.objectContaining({ key: '10:6', label: '4', plannedSetId: null, isExtra: true }),
      expect.objectContaining({ key: '10:7', label: '5', plannedSetId: null, isExtra: true }),
    ]);
    expect(extras.every((row) => row.setType === 'Working' && row.target === '')).toBe(true);
  });

  it('preparação usa o rótulo P', () => {
    const rows = buildExerciseRows({
      ...bench,
      plannedSets: [
        {
          id: 1,
          order: 1,
          quantity: 2,
          setType: 'Feeder',
          targetRepsMin: 5,
          targetRepsMax: null,
          dropTargetReps: null,
        },
      ],
    });

    expect(rows.map((row) => row.label)).toEqual(['P', 'P']);
  });
});

describe('ficha inteira', () => {
  const workout: WorkoutResponse = {
    id: 7,
    name: 'Treino A',
    observations: null,
    daysOfWeek: 'Monday',
    exercises: [
      { ...bench, id: 11, order: 2, plannedSets: [bench.plannedSets[1]!] },
      { ...bench, order: 1 },
    ],
  };

  it('ordena os exercícios e conta as linhas', () => {
    expect(orderedExercises(workout).map((exercise) => exercise.id)).toEqual([10, 11]);
    expect(countWorkoutRows(workout)).toBe(6 + 1);
  });
});

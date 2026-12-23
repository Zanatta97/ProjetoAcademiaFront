import type { PlannedSetResponse, WorkoutResponse } from '../types';
import {
  countWorkoutSets,
  describePlannedSet,
  describeWorkoutSize,
  emptyPlannedSetForm,
  formatRest,
  toPlannedSetFormInput,
  toPlannedSetRequest,
  toWorkoutFormInput,
  toWorkoutRequest,
} from './plannedSets';

const set = (overrides: Partial<PlannedSetResponse>): PlannedSetResponse => ({
  id: 1,
  order: 1,
  quantity: 3,
  setType: 'Working',
  targetRepsMin: 10,
  targetRepsMax: null,
  dropTargetReps: [],
  ...overrides,
});

const workout: WorkoutResponse = {
  id: 7,
  name: 'Treino A',
  observations: null,
  daysOfWeek: 'Monday, Thursday',
  exercises: [
    {
      id: 21,
      exerciseId: 2,
      exerciseName: 'Remada curvada',
      order: 2,
      restSeconds: null,
      observations: null,
      plannedSets: [set({ id: 31, quantity: 4, targetRepsMin: 8, targetRepsMax: 12 })],
    },
    {
      id: 20,
      exerciseId: 1,
      exerciseName: 'Supino reto',
      order: 1,
      restSeconds: 120,
      observations: 'Banco no furo 3',
      plannedSets: [
        set({ id: 11, order: 2, quantity: 3, targetRepsMin: 6, targetRepsMax: 8 }),
        set({ id: 10, order: 1, quantity: 1, setType: 'WarmUp', targetRepsMin: 15 }),
        set({
          id: 12,
          order: 3,
          quantity: 1,
          setType: 'Drop',
          targetRepsMin: 10,
          dropTargetReps: [10, 8, 6],
        }),
      ],
    },
  ],
};

describe('describePlannedSet', () => {
  it('número único', () => {
    expect(describePlannedSet(set({ quantity: 1, targetRepsMin: 10 }))).toBe('1× 10 reps');
    expect(describePlannedSet(set({ quantity: 5, targetRepsMin: 1 }))).toBe('5× 1 rep');
  });

  it('faixa', () => {
    expect(describePlannedSet(set({ targetRepsMin: 6, targetRepsMax: 8 }))).toBe('3× 6–8 reps');
  });

  it('drop com as repetições de cada etapa', () => {
    expect(
      describePlannedSet(
        set({ quantity: 1, setType: 'Drop', targetRepsMin: 10, dropTargetReps: [10, 8, 6] }),
      ),
    ).toBe('1× drop 10 → 8 → 6 reps');
  });

  it('sem alvo de repetições, só a quantidade', () => {
    expect(describePlannedSet(set({ quantity: 2, targetRepsMin: null }))).toBe('2 séries');
  });
});

describe('totais', () => {
  it('soma as quantidades da ficha', () => {
    expect(countWorkoutSets(workout.exercises)).toBe(4 + 3 + 1 + 1);
    expect(describeWorkoutSize(workout.exercises)).toBe('2 exercícios · 9 séries');
    expect(describeWorkoutSize([{ plannedSets: [{ quantity: 1 }] }])).toBe('1 exercício · 1 série');
  });
});

describe('toPlannedSetRequest', () => {
  it('número único vai sem máximo e sem etapas', () => {
    expect(
      toPlannedSetRequest({
        quantity: 3,
        setType: 'Working',
        isRange: false,
        targetRepsMin: 10,
        targetRepsMax: 12,
        dropTargetReps: [9, 9],
      }),
    ).toEqual({ quantity: 3, setType: 'Working', targetRepsMin: 10, targetRepsMax: null });
  });

  it('faixa leva o máximo', () => {
    expect(
      toPlannedSetRequest({
        quantity: 3,
        setType: 'Working',
        isRange: true,
        targetRepsMin: 6,
        targetRepsMax: 8,
        dropTargetReps: [],
      }),
    ).toEqual({ quantity: 3, setType: 'Working', targetRepsMin: 6, targetRepsMax: 8 });
  });

  it('drop: primeira etapa também é o mínimo; máximo nulo', () => {
    expect(
      toPlannedSetRequest({
        quantity: 1,
        setType: 'Drop',
        isRange: true,
        targetRepsMin: null,
        targetRepsMax: null,
        dropTargetReps: [12, 10, 8],
      }),
    ).toEqual({
      quantity: 1,
      setType: 'Drop',
      targetRepsMin: 12,
      targetRepsMax: null,
      dropTargetReps: [12, 10, 8],
    });
  });
});

describe('resposta → formulário', () => {
  it('ordena exercícios e séries e converte números em texto', () => {
    const form = toWorkoutFormInput(workout);

    expect(form.name).toBe('Treino A');
    expect(form.observations).toBe('');
    expect(form.daysOfWeek).toEqual(['Monday', 'Thursday']);
    expect(form.exercises.map((exercise) => exercise.exerciseName)).toEqual([
      'Supino reto',
      'Remada curvada',
    ]);

    const bench = form.exercises[0];
    expect(bench?.restSeconds).toBe('120');
    expect(bench?.observations).toBe('Banco no furo 3');
    expect(bench?.plannedSets.map((item) => item.setType)).toEqual(['WarmUp', 'Working', 'Drop']);
    expect(bench?.plannedSets[1]).toMatchObject({
      quantity: '3',
      isRange: true,
      targetRepsMin: '6',
      targetRepsMax: '8',
    });
    expect(bench?.plannedSets[2]?.dropTargetReps).toEqual([
      { value: '10' },
      { value: '8' },
      { value: '6' },
    ]);
    expect(form.exercises[1]?.restSeconds).toBe('');
  });

  it('drop sem etapas na resposta ganha duas linhas, a primeira com o mínimo', () => {
    expect(
      toPlannedSetFormInput(set({ setType: 'Drop', targetRepsMin: 10, dropTargetReps: null }))
        .dropTargetReps,
    ).toEqual([{ value: '10' }, { value: '' }]);
  });

  it('linha nova começa com 3 séries de trabalho e duas etapas vazias', () => {
    expect(emptyPlannedSetForm()).toEqual({
      quantity: '3',
      setType: 'Working',
      isRange: false,
      targetRepsMin: '',
      targetRepsMax: '',
      dropTargetReps: [{ value: '' }, { value: '' }],
    });
  });
});

describe('toWorkoutRequest', () => {
  it('converte a resposta no request equivalente, em ordem', () => {
    expect(toWorkoutRequest(workout)).toEqual({
      name: 'Treino A',
      observations: null,
      daysOfWeek: 'Monday, Thursday',
      exercises: [
        {
          exerciseId: 1,
          restSeconds: 120,
          observations: 'Banco no furo 3',
          plannedSets: [
            { quantity: 1, setType: 'WarmUp', targetRepsMin: 15, targetRepsMax: null },
            { quantity: 3, setType: 'Working', targetRepsMin: 6, targetRepsMax: 8 },
            {
              quantity: 1,
              setType: 'Drop',
              targetRepsMin: 10,
              targetRepsMax: null,
              dropTargetReps: [10, 8, 6],
            },
          ],
        },
        {
          exerciseId: 2,
          restSeconds: null,
          observations: null,
          plannedSets: [{ quantity: 4, setType: 'Working', targetRepsMin: 8, targetRepsMax: 12 }],
        },
      ],
    });
  });
});

describe('formatRest', () => {
  it('segundos e minutos', () => {
    expect(formatRest(45)).toBe('45 s');
    expect(formatRest(90)).toBe('1 min 30 s');
    expect(formatRest(120)).toBe('2 min');
  });
});

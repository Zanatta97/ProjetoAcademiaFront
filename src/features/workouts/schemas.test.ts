import { emptyPlannedSetForm, newWorkoutExerciseForm } from './logic/plannedSets';
import {
  plannedSetSchema,
  workoutSchema,
  type PlannedSetFormInput,
  type WorkoutFormInput,
} from './schemas';

const workingSet: PlannedSetFormInput = { ...emptyPlannedSetForm(), targetRepsMin: '10' };

const valid: WorkoutFormInput = {
  name: ' Treino A ',
  observations: '',
  daysOfWeek: ['Thursday', 'Monday'],
  exercises: [
    { ...newWorkoutExerciseForm({ id: 1, name: 'Supino reto' }), plannedSets: [workingSet] },
  ],
};

function messagesOf(input: WorkoutFormInput) {
  const result = workoutSchema.safeParse(input);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );
}

function setMessages(input: PlannedSetFormInput) {
  const result = plannedSetSchema.safeParse(input);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );
}

describe('workoutSchema', () => {
  it('converte o formulário no request da API', () => {
    expect(workoutSchema.parse(valid)).toEqual({
      name: 'Treino A',
      observations: null,
      daysOfWeek: 'Monday, Thursday',
      exercises: [
        {
          exerciseId: 1,
          restSeconds: null,
          observations: null,
          plannedSets: [
            { quantity: 3, setType: 'Working', targetRepsMin: 10, targetRepsMax: null },
          ],
        },
      ],
    });
  });

  it('aceita ficha sem dia ("None"), como a API', () => {
    expect(workoutSchema.parse({ ...valid, daysOfWeek: [] }).daysOfWeek).toBe('None');
  });

  it('exige nome e ao menos um exercício', () => {
    expect(messagesOf({ ...valid, name: '  ', exercises: [] })).toEqual({
      name: 'Informe o nome da ficha.',
      exercises: 'Adicione ao menos 1 exercício.',
    });
  });

  it('limita nome (100) e observações (500)', () => {
    expect(messagesOf({ ...valid, name: 'a'.repeat(101), observations: 'b'.repeat(501) })).toEqual({
      name: 'O nome pode ter até 100 caracteres.',
      observations: 'As observações podem ter até 500 caracteres.',
    });
  });

  it('exige ao menos uma série por exercício', () => {
    const exercise = valid.exercises[0]!;
    expect(messagesOf({ ...valid, exercises: [{ ...exercise, plannedSets: [] }] })).toEqual({
      'exercises.0.plannedSets': 'Adicione ao menos 1 série.',
    });
  });

  it('descanso é opcional; preenchido, de 1 a 3600 s', () => {
    const exercise = valid.exercises[0]!;
    expect(
      workoutSchema.parse({ ...valid, exercises: [{ ...exercise, restSeconds: '90' }] })
        .exercises[0]?.restSeconds,
    ).toBe(90);
    expect(messagesOf({ ...valid, exercises: [{ ...exercise, restSeconds: '0' }] })).toEqual({
      'exercises.0.restSeconds': 'Informe o descanso em segundos, de 1 a 3600.',
    });
  });

  it('o erro de uma série aparece no caminho aninhado dela', () => {
    const exercise = valid.exercises[0]!;
    expect(
      messagesOf({
        ...valid,
        exercises: [
          {
            ...exercise,
            plannedSets: [
              workingSet,
              { ...workingSet, isRange: true, targetRepsMin: '8', targetRepsMax: '6' },
            ],
          },
        ],
      }),
    ).toEqual({
      'exercises.0.plannedSets.1.targetRepsMax': 'O máximo deve ser maior que o mínimo.',
    });
  });
});

describe('plannedSetSchema', () => {
  it('exige quantidade e repetições', () => {
    expect(setMessages({ ...workingSet, quantity: '', targetRepsMin: '' })).toEqual({
      quantity: 'Informe a quantidade.',
      targetRepsMin: 'Informe as repetições.',
    });
    expect(setMessages({ ...workingSet, quantity: '0' })).toEqual({
      quantity: 'Informe de 1 a 20 séries.',
    });
  });

  it('faixa: máximo obrigatório e maior que o mínimo', () => {
    const range = { ...workingSet, isRange: true, targetRepsMin: '8' };
    expect(setMessages({ ...range, targetRepsMax: '' })).toEqual({
      targetRepsMax: 'Informe o máximo da faixa.',
    });
    expect(setMessages({ ...range, targetRepsMax: '8' })).toEqual({
      targetRepsMax: 'O máximo deve ser maior que o mínimo.',
    });
    expect(plannedSetSchema.parse({ ...range, targetRepsMax: '12' })).toEqual({
      quantity: 3,
      setType: 'Working',
      targetRepsMin: 8,
      targetRepsMax: 12,
    });
  });

  it('número único ignora o máximo digitado antes de desligar a faixa', () => {
    expect(plannedSetSchema.parse({ ...workingSet, targetRepsMax: '3' }).targetRepsMax).toBeNull();
  });

  it('drop: etapas obrigatórias, pelo menos duas, e a primeira vai como mínimo', () => {
    const drop: PlannedSetFormInput = {
      ...emptyPlannedSetForm('Drop'),
      quantity: '1',
      dropTargetReps: [{ value: '10' }, { value: '8' }, { value: '6' }],
    };
    expect(plannedSetSchema.parse(drop)).toEqual({
      quantity: 1,
      setType: 'Drop',
      targetRepsMin: 10,
      targetRepsMax: null,
      dropTargetReps: [10, 8, 6],
    });

    expect(setMessages({ ...drop, dropTargetReps: [{ value: '10' }, { value: '' }] })).toEqual({
      'dropTargetReps.1.value': 'Informe as repetições.',
    });
    expect(setMessages({ ...drop, dropTargetReps: [{ value: '10' }] })).toEqual({
      dropTargetReps: 'O drop precisa de pelo menos 2 etapas.',
    });
  });

  it('drop não exige o campo de repetições comum', () => {
    expect(
      plannedSetSchema.safeParse({
        ...emptyPlannedSetForm('Drop'),
        targetRepsMin: '',
        dropTargetReps: [{ value: '12' }, { value: '10' }],
      }).success,
    ).toBe(true);
  });
});

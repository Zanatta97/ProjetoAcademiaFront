import { emptyPlannedSetForm, newWorkoutExerciseForm } from './plannedSets';
import type { WorkoutFormInput } from '../schemas';
import { resolveWorkoutFieldPath } from './formPaths';

const bench = newWorkoutExerciseForm({ id: 1, name: 'Supino reto' });
const values: WorkoutFormInput = {
  name: 'Treino A',
  observations: '',
  daysOfWeek: [],
  exercises: [
    {
      ...bench,
      plannedSets: [
        { ...emptyPlannedSetForm(), isRange: true },
        { ...emptyPlannedSetForm('Drop') },
        emptyPlannedSetForm(),
      ],
    },
  ],
};

const resolve = (path: string) => resolveWorkoutFieldPath(path, values);

describe('resolveWorkoutFieldPath', () => {
  it('campos da ficha', () => {
    expect(resolve('name')).toBe('name');
    expect(resolve('daysOfWeek')).toBe('daysOfWeek');
    expect(resolve('exercises')).toBe('exercises');
  });

  it('campos aninhados de exercício e série', () => {
    expect(resolve('exercises.0.restSeconds')).toBe('exercises.0.restSeconds');
    expect(resolve('exercises.0.plannedSets')).toBe('exercises.0.plannedSets');
    expect(resolve('exercises.0.plannedSets.0.targetRepsMax')).toBe(
      'exercises.0.plannedSets.0.targetRepsMax',
    );
    expect(resolve('exercises.0.plannedSets.2.quantity')).toBe(
      'exercises.0.plannedSets.2.quantity',
    );
  });

  it('erro de repetições no drop vai para a primeira etapa; etapa vai para o campo dela', () => {
    expect(resolve('exercises.0.plannedSets.1.targetRepsMin')).toBe(
      'exercises.0.plannedSets.1.dropTargetReps.0.value',
    );
    expect(resolve('exercises.0.plannedSets.1.dropTargetReps.1')).toBe(
      'exercises.0.plannedSets.1.dropTargetReps.1.value',
    );
    expect(resolve('exercises.0.plannedSets.1.dropTargetReps')).toBe(
      'exercises.0.plannedSets.1.dropTargetReps',
    );
  });

  it('máximo sem faixa vai para o campo de repetições', () => {
    expect(resolve('exercises.0.plannedSets.2.targetRepsMax')).toBe(
      'exercises.0.plannedSets.2.targetRepsMin',
    );
  });

  it('erro no exercício inteiro aparece junto do exercício', () => {
    expect(resolve('exercises.0')).toBe('exercises.0.exerciseId');
  });

  it('caminho desconhecido ou índice inexistente vai para a faixa geral', () => {
    expect(resolve('request')).toBeNull();
    expect(resolve('')).toBeNull();
    expect(resolve('exercises.3.restSeconds')).toBeNull();
    expect(resolve('exercises.0.plannedSets.9.quantity')).toBeNull();
    expect(resolve('exercises.0.order')).toBeNull();
  });
});

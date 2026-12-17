import {
  getMuscleGroupLabel,
  isMuscleGroup,
  MUSCLE_GROUPS,
  muscleGroupLabels,
} from '@/features/exercises/muscleGroups';

describe('MuscleGroup', () => {
  it('segue a ordem do enum da API', () => {
    expect(MUSCLE_GROUPS).toEqual([
      'Chest',
      'Back',
      'Shoulders',
      'Biceps',
      'Triceps',
      'Forearms',
      'Quadriceps',
      'Hamstrings',
      'Glutes',
      'Calves',
      'Abs',
      'FullBody',
      'Trapezius',
      'Adductors',
    ]);
  });

  it('tem rótulo em português para cada grupo', () => {
    expect(MUSCLE_GROUPS.map((group) => muscleGroupLabels[group])).toEqual([
      'Peito',
      'Costas',
      'Ombros',
      'Bíceps',
      'Tríceps',
      'Antebraço',
      'Quadríceps',
      'Posterior',
      'Glúteos',
      'Panturrilha',
      'Abdômen',
      'Corpo inteiro',
      'Trapézio',
      'Adutores',
    ]);
  });

  it('reconhece só os valores do enum', () => {
    expect(isMuscleGroup('FullBody')).toBe(true);
    expect(isMuscleGroup('Trapezius')).toBe(true);
    expect(isMuscleGroup('fullbody')).toBe(false);
    expect(isMuscleGroup('')).toBe(false);
  });

  it('valor desconhecido aparece como veio', () => {
    expect(getMuscleGroupLabel('Hamstrings')).toBe('Posterior');
    expect(getMuscleGroupLabel('Neck')).toBe('Neck');
  });
});

/** `MuscleGroup` da API (enum como texto), na ordem do enum, com o rótulo em português. */
export const MUSCLE_GROUPS = [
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
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const muscleGroupLabels: Record<MuscleGroup, string> = {
  Chest: 'Peito',
  Back: 'Costas',
  Shoulders: 'Ombros',
  Biceps: 'Bíceps',
  Triceps: 'Tríceps',
  Forearms: 'Antebraço',
  Quadriceps: 'Quadríceps',
  Hamstrings: 'Posterior',
  Glutes: 'Glúteos',
  Calves: 'Panturrilha',
  Abs: 'Abdômen',
  FullBody: 'Corpo inteiro',
  Trapezius: 'Trapézio',
  Adductors: 'Adutores',
};

export function isMuscleGroup(value: string): value is MuscleGroup {
  return (MUSCLE_GROUPS as readonly string[]).includes(value);
}

/** Rótulo em português; valor desconhecido (enum novo na API) aparece como veio. */
export function getMuscleGroupLabel(value: string): string {
  return isMuscleGroup(value) ? muscleGroupLabels[value] : value;
}

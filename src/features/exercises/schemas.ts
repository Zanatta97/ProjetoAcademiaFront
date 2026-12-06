import { z } from 'zod';

import { isMuscleGroup } from './muscleGroups';

/** Mesmos limites da API (`FieldLenghts`). */
export const EXERCISE_NAME_MAX_LENGTH = 100;
export const EXERCISE_OBSERVATIONS_MAX_LENGTH = 500;

export const exerciseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Informe o nome.')
    .max(EXERCISE_NAME_MAX_LENGTH, `O nome pode ter até ${EXERCISE_NAME_MAX_LENGTH} caracteres.`),
  // O formulário começa sem grupo (`''`): a escolha é obrigatória.
  muscleGroup: z.string().transform((value, ctx) => {
    if (!isMuscleGroup(value)) {
      ctx.addIssue({ code: 'custom', message: 'Escolha o grupo muscular.' });
      return z.NEVER;
    }
    return value;
  }),
  // Opcional: vazio vai como `null`.
  observations: z
    .string()
    .trim()
    .max(
      EXERCISE_OBSERVATIONS_MAX_LENGTH,
      `As observações podem ter até ${EXERCISE_OBSERVATIONS_MAX_LENGTH} caracteres.`,
    )
    .transform((value) => value || null),
});

/** O que o formulário guarda. */
export type ExerciseFormInput = z.input<typeof exerciseSchema>;
/** O que vai para a API (`ExerciseRequest`). */
export type ExerciseFormValues = z.output<typeof exerciseSchema>;

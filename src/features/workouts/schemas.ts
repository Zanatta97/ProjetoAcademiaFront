import type { Control } from 'react-hook-form';
import { z } from 'zod';

import { parseInteger } from '@/utils/number';

import { DAYS_OF_WEEK, formatDaysOfWeek } from './logic/daysOfWeek';
import { toPlannedSetRequest } from './logic/plannedSets';
import { SET_TYPES } from './setTypes';
import type { CreateWorkoutRequest, PlannedSetRequest, WorkoutExerciseRequest } from './types';

/** Mesmos limites da API (`FieldLenghts`). */
export const WORKOUT_NAME_MAX_LENGTH = 100;
export const WORKOUT_OBSERVATIONS_MAX_LENGTH = 500;

/**
 * A API só exige valor maior que zero. Os tetos abaixo são de bom senso do app, para um dígito a
 * mais não virar uma ficha de 300 séries.
 */
export const SET_QUANTITY_MAX = 20;
export const TARGET_REPS_MAX = 100;
export const REST_SECONDS_MAX = 3600;
/** A API exige ao menos 2 etapas no drop (`DropTargetReps.Length > 1`). */
export const DROP_STAGES_MIN = 2;
export const DROP_STAGES_MAX = 6;

type IntegerCheck = { value: number } | { error: string };

interface IntegerRule {
  max: number;
  required: string;
  range: string;
}

/** Texto do campo → inteiro de 1 a `max`, ou a mensagem do problema. */
function checkInteger(text: string, { max, required, range }: IntegerRule): IntegerCheck {
  if (!text.trim()) {
    return { error: required };
  }
  const value = parseInteger(text);
  if (value === null || value < 1 || value > max) {
    return { error: range };
  }
  return { value };
}

const quantityRule: IntegerRule = {
  max: SET_QUANTITY_MAX,
  required: 'Informe a quantidade.',
  range: `Informe de 1 a ${SET_QUANTITY_MAX} séries.`,
};

const repsRule = (required: string): IntegerRule => ({
  max: TARGET_REPS_MAX,
  required,
  range: `Informe de 1 a ${TARGET_REPS_MAX} repetições.`,
});

/**
 * Série planejada. Os campos são o texto dos `TextInput`; as regras dependem do tipo:
 *
 * - `Drop`: valem as etapas (`dropTargetReps`), no mínimo duas, cada uma > 0. A primeira etapa vai
 *   também como `targetRepsMin`, que a API exige > 0 em qualquer tipo.
 * - Demais tipos: número único (`targetRepsMin`) ou faixa (`isRange`), com máximo > mínimo.
 */
export const plannedSetSchema = z
  .object({
    quantity: z.string(),
    setType: z.enum(SET_TYPES),
    /** Faixa de repetições (ex.: 6–8) em vez de número único. Ignorado no drop. */
    isRange: z.boolean(),
    targetRepsMin: z.string(),
    targetRepsMax: z.string(),
    /** Etapas do drop. Objetos porque o `useFieldArray` não trabalha com lista de texto. */
    dropTargetReps: z.array(z.object({ value: z.string() })),
  })
  .transform((input, ctx): PlannedSetRequest => {
    let valid = true;
    const fail = (path: (string | number)[], message: string) => {
      ctx.addIssue({ code: 'custom', message, path });
      valid = false;
    };
    const read = (path: (string | number)[], text: string, rule: IntegerRule) => {
      const result = checkInteger(text, rule);
      if ('error' in result) {
        fail(path, result.error);
        return null;
      }
      return result.value;
    };

    const quantity = read(['quantity'], input.quantity, quantityRule);

    if (input.setType === 'Drop') {
      const stages = input.dropTargetReps.map((stage, index) =>
        read(['dropTargetReps', index, 'value'], stage.value, repsRule('Informe as repetições.')),
      );
      if (stages.length < DROP_STAGES_MIN) {
        fail(['dropTargetReps'], `O drop precisa de pelo menos ${DROP_STAGES_MIN} etapas.`);
      } else if (stages.length > DROP_STAGES_MAX) {
        fail(['dropTargetReps'], `Use no máximo ${DROP_STAGES_MAX} etapas.`);
      }
      if (!valid || quantity === null) {
        return z.NEVER;
      }
      return toPlannedSetRequest({
        quantity,
        setType: input.setType,
        isRange: false,
        targetRepsMin: null,
        targetRepsMax: null,
        dropTargetReps: stages.filter((value): value is number => value !== null),
      });
    }

    const min = read(['targetRepsMin'], input.targetRepsMin, repsRule('Informe as repetições.'));
    let max: number | null = null;
    if (input.isRange) {
      max = read(['targetRepsMax'], input.targetRepsMax, repsRule('Informe o máximo da faixa.'));
      if (min !== null && max !== null && max <= min) {
        fail(['targetRepsMax'], 'O máximo deve ser maior que o mínimo.');
      }
    }

    if (!valid || quantity === null || min === null) {
      return z.NEVER;
    }
    return toPlannedSetRequest({
      quantity,
      setType: input.setType,
      isRange: input.isRange,
      targetRepsMin: min,
      targetRepsMax: max,
      dropTargetReps: [],
    });
  });

/** Observação da ficha ou do exercício. Opcional: vazia vai como `null`. */
const observationsSchema = z
  .string()
  .trim()
  .max(
    WORKOUT_OBSERVATIONS_MAX_LENGTH,
    `As observações podem ter até ${WORKOUT_OBSERVATIONS_MAX_LENGTH} caracteres.`,
  )
  .transform((value) => value || null);

export const workoutExerciseSchema = z
  .object({
    exerciseId: z.number().int().positive('Escolha o exercício.'),
    /** Só para mostrar no formulário: não vai para a API. */
    exerciseName: z.string(),
    /** Opcional: vazio usa o descanso padrão do perfil. */
    restSeconds: z.string().transform((text, ctx): number | null => {
      if (!text.trim()) {
        return null;
      }
      const value = parseInteger(text);
      if (value === null || value < 1 || value > REST_SECONDS_MAX) {
        ctx.addIssue({
          code: 'custom',
          message: `Informe o descanso em segundos, de 1 a ${REST_SECONDS_MAX}.`,
        });
        return z.NEVER;
      }
      return value;
    }),
    observations: observationsSchema,
    plannedSets: z.array(plannedSetSchema).min(1, 'Adicione ao menos 1 série.'),
  })
  .transform(({ exerciseId, restSeconds, observations, plannedSets }): WorkoutExerciseRequest => ({
    exerciseId,
    restSeconds,
    observations,
    plannedSets,
  }));

export const workoutSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Informe o nome da ficha.')
      .max(WORKOUT_NAME_MAX_LENGTH, `O nome pode ter até ${WORKOUT_NAME_MAX_LENGTH} caracteres.`),
    observations: observationsSchema,
    // A API aceita ficha sem dia (`"None"`): é a ficha avulsa, que não entra no "planejado".
    daysOfWeek: z.array(z.enum(DAYS_OF_WEEK)),
    exercises: z.array(workoutExerciseSchema).min(1, 'Adicione ao menos 1 exercício.'),
  })
  .transform(({ name, observations, daysOfWeek, exercises }): CreateWorkoutRequest => ({
    name,
    observations,
    daysOfWeek: formatDaysOfWeek(daysOfWeek),
    exercises,
  }));

/** O que o formulário guarda. */
export type WorkoutFormInput = z.input<typeof workoutSchema>;
export type WorkoutExerciseFormInput = z.input<typeof workoutExerciseSchema>;
export type PlannedSetFormInput = z.input<typeof plannedSetSchema>;
/** O que vai para a API (`CreateWorkoutRequest` / `UpdateWorkoutRequest`). */
export type WorkoutFormValues = z.output<typeof workoutSchema>;
/** `control` do formulário da ficha, repassado aos editores de exercício e de série. */
export type WorkoutFormControl = Control<WorkoutFormInput, unknown, WorkoutFormValues>;

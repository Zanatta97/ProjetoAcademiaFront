import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Controller, get, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react-native';

import { Banner, Button, Input, Text } from '@/components/ui';
import { dialog } from '@/lib/dialog/dialog';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { spacing } from '@/theme';
import { applyNestedFieldErrors } from '@/utils/formErrors';

import { resolveWorkoutFieldPath } from '../logic/formPaths';
import { EMPTY_WORKOUT_FORM, newWorkoutExerciseForm } from '../logic/plannedSets';
import {
  WORKOUT_NAME_MAX_LENGTH,
  WORKOUT_OBSERVATIONS_MAX_LENGTH,
  workoutSchema,
  type WorkoutFormInput,
  type WorkoutFormValues,
} from '../schemas';
import { DaysOfWeekPicker } from './DaysOfWeekPicker';
import { WorkoutExerciseEditor } from './WorkoutExerciseEditor';

/** Exercício escolhido no catálogo. */
export interface PickedExercise {
  id: number;
  name: string;
}

export interface WorkoutFormProps {
  initialValues?: WorkoutFormInput;
  submitLabel: string;
  /**
   * Envia a ficha. Se a promessa rejeitar, os erros de campo da API (inclusive os aninhados, como
   * `Exercises[0].PlannedSets[1].TargetRepsMax`) vão para os campos; o resto vai para a faixa.
   */
  onSubmit: (values: WorkoutFormValues) => Promise<void>;
  /** Abre o catálogo como seletor; `onPicked` recebe o exercício escolhido. */
  onPickExercise: (onPicked: (exercise: PickedExercise) => void) => void;
  disabled?: boolean;
}

/** Formulário da ficha (nova e edição): nome, dias, observações, exercícios e séries planejadas. */
export function WorkoutForm({
  initialValues = EMPTY_WORKOUT_FORM,
  submitLabel,
  onSubmit,
  onPickExercise,
  disabled = false,
}: WorkoutFormProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    getValues,
    formState: { isSubmitting, errors },
  } = useForm<WorkoutFormInput, unknown, WorkoutFormValues>({
    resolver: zodResolver(workoutSchema),
    defaultValues: initialValues,
  });
  const exercises = useFieldArray({ control, name: 'exercises' });

  const blocked = disabled || isSubmitting;
  const exercisesError: string | undefined =
    get(errors, 'exercises.root.message') ?? get(errors, 'exercises.message');

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      const current = getValues();
      const applied = applyNestedFieldErrors(
        error,
        (path) => resolveWorkoutFieldPath(path, current),
        setError,
      );
      if (!applied) {
        setFormError(getErrorMessage(error));
      }
    }
  });

  const confirmRemove = async (index: number, name: string) => {
    const confirmed = await dialog.confirm({
      title: 'Remover exercício?',
      message: `${name} e as séries dele saem da ficha.`,
      confirmLabel: 'Remover',
      destructive: true,
      icon: Trash2,
    });
    if (confirmed) {
      exercises.remove(index);
    }
  };

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Nome"
            placeholder="Ex.: Treino A — Peito e tríceps"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={blocked}
            maxLength={WORKOUT_NAME_MAX_LENGTH}
            autoCapitalize="sentences"
            returnKeyType="next"
            submitBehavior="blurAndSubmit"
          />
        )}
      />

      <Controller
        control={control}
        name="daysOfWeek"
        render={({ field, fieldState }) => (
          <View style={styles.group}>
            <Text variant="label" color="textMuted">
              Dias da semana
            </Text>
            <DaysOfWeekPicker value={field.value} onChange={field.onChange} disabled={blocked} />
            <Text variant="caption" color={fieldState.error ? 'textMain' : 'textMuted'}>
              {fieldState.error?.message ?? 'Sem dia marcado, a ficha fica avulsa.'}
            </Text>
          </View>
        )}
      />

      <Controller
        control={control}
        name="observations"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Observações"
            placeholder="Foco, cadência, cuidados…"
            hint="Opcional."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={blocked}
            maxLength={WORKOUT_OBSERVATIONS_MAX_LENGTH}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />
        )}
      />

      <View style={styles.group}>
        <Text variant="heading" accessibilityRole="header">
          Exercícios
        </Text>
        {exercises.fields.length === 0 && (
          <Text color="textMuted">Adicione os exercícios na ordem em que vai fazê-los.</Text>
        )}
      </View>

      {exercises.fields.map((exercise, index) => (
        <WorkoutExerciseEditor
          key={exercise.id}
          control={control}
          index={index}
          total={exercises.fields.length}
          exerciseName={exercise.exerciseName}
          onMoveUp={() => exercises.move(index, index - 1)}
          onMoveDown={() => exercises.move(index, index + 1)}
          onRemove={() => void confirmRemove(index, exercise.exerciseName)}
          disabled={blocked}
        />
      ))}

      {exercisesError && (
        <Text variant="caption" color="textMain" accessibilityLiveRegion="polite">
          {exercisesError}
        </Text>
      )}

      <Button
        label="Adicionar exercício"
        variant="secondary"
        icon={Plus}
        onPress={() => onPickExercise((picked) => exercises.append(newWorkoutExerciseForm(picked)))}
        disabled={blocked}
        fullWidth
      />

      {formError && <Banner message={formError} />}

      <Button
        label={submitLabel}
        onPress={() => void submit()}
        loading={isSubmitting}
        disabled={disabled}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: spacing.lg,
  },
  group: {
    gap: spacing.sm,
  },
});

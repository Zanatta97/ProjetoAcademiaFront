import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Banner, Button, Input, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { spacing } from '@/theme';
import { applyFieldErrors } from '@/utils/formErrors';

import { isMuscleGroup } from '../muscleGroups';
import {
  EXERCISE_NAME_MAX_LENGTH,
  EXERCISE_OBSERVATIONS_MAX_LENGTH,
  exerciseSchema,
  type ExerciseFormInput,
  type ExerciseFormValues,
} from '../schemas';
import { MuscleGroupChips } from './MuscleGroupChips';

const FIELDS = ['name', 'muscleGroup', 'observations'] as const;

export const EMPTY_EXERCISE_FORM: ExerciseFormInput = {
  name: '',
  muscleGroup: '',
  observations: '',
};

export interface ExerciseFormProps {
  initialValues?: ExerciseFormInput;
  submitLabel: string;
  /**
   * Envia o formulário. Se a promessa rejeitar, os erros de campo da API vão para os campos e o
   * resto aparece na faixa acima do botão.
   */
  onSubmit: (values: ExerciseFormValues) => Promise<void>;
  /** Bloqueia os campos (ex.: outra ação da tela em andamento). */
  disabled?: boolean;
}

/** Formulário de exercício (novo e edição): nome, grupo muscular e observações. */
export function ExerciseForm({
  initialValues = EMPTY_EXERCISE_FORM,
  submitLabel,
  onSubmit,
  disabled = false,
}: ExerciseFormProps) {
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<ExerciseFormInput, unknown, ExerciseFormValues>({
    resolver: zodResolver(exerciseSchema),
    defaultValues: initialValues,
  });

  const blocked = disabled || isSubmitting;

  const submit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await onSubmit(values);
    } catch (error) {
      if (!applyFieldErrors(error, FIELDS, setError)) {
        setFormError(getErrorMessage(error));
      }
    }
  });

  return (
    <View style={styles.form}>
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Nome"
            placeholder="Ex.: Supino reto com barra"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={blocked}
            maxLength={EXERCISE_NAME_MAX_LENGTH}
            autoCapitalize="sentences"
            autoFocus={!initialValues.name}
            returnKeyType="next"
            submitBehavior="blurAndSubmit"
          />
        )}
      />

      <Controller
        control={control}
        name="muscleGroup"
        render={({ field, fieldState }) => (
          <View style={styles.group}>
            <Text variant="label" color="textMuted">
              Grupo muscular
            </Text>
            <MuscleGroupChips
              layout="wrap"
              selected={isMuscleGroup(field.value) ? field.value : null}
              onChange={(group) => field.onChange(group ?? '')}
              disabled={blocked}
            />
            {fieldState.error?.message && (
              <Text variant="caption" color="textMain" accessibilityLiveRegion="polite">
                {fieldState.error.message}
              </Text>
            )}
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
            placeholder="Ajuste do banco, pegada, cuidados…"
            hint="Opcional."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={blocked}
            maxLength={EXERCISE_OBSERVATIONS_MAX_LENGTH}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        )}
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

import { StyleSheet, View } from 'react-native';
import { Controller, get, useFieldArray, useFormState } from 'react-hook-form';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react-native';

import { Button, Card, IconButton, Input, Mono, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

import { emptyPlannedSetForm } from '../logic/plannedSets';
import type { WorkoutFormControl } from '../schemas';
import { PlannedSetEditor } from './PlannedSetEditor';

export interface WorkoutExerciseEditorProps {
  control: WorkoutFormControl;
  index: number;
  /** Quantos exercícios a ficha tem (desliga "subir" no primeiro e "descer" no último). */
  total: number;
  exerciseName: string;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  disabled?: boolean;
}

/** Exercício da ficha: posição, descanso e as séries planejadas. */
export function WorkoutExerciseEditor({
  control,
  index,
  total,
  exerciseName,
  onMoveUp,
  onMoveDown,
  onRemove,
  disabled = false,
}: WorkoutExerciseEditorProps) {
  const path = `exercises.${index}` as const;
  const sets = useFieldArray({ control, name: `${path}.plannedSets` });
  const { errors } = useFormState({ control, name: path });

  const exerciseError: string | undefined = get(errors, `${path}.exerciseId.message`);
  const setsError: string | undefined =
    get(errors, `${path}.plannedSets.root.message`) ?? get(errors, `${path}.plannedSets.message`);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Mono variant="body" color="textMuted">
          {index + 1}
        </Mono>
        <Text variant="bodyStrong" style={styles.name} numberOfLines={2}>
          {exerciseName}
        </Text>
        <IconButton
          icon={<ChevronUp size={20} color={colors.textMain} />}
          accessibilityLabel={`Subir ${exerciseName}`}
          onPress={onMoveUp}
          disabled={disabled || index === 0}
        />
        <IconButton
          icon={<ChevronDown size={20} color={colors.textMain} />}
          accessibilityLabel={`Descer ${exerciseName}`}
          onPress={onMoveDown}
          disabled={disabled || index === total - 1}
        />
        <IconButton
          icon={<Trash2 size={18} color={colors.textMuted} />}
          accessibilityLabel={`Remover ${exerciseName}`}
          onPress={onRemove}
          disabled={disabled}
        />
      </View>
      {exerciseError && (
        <Text variant="caption" color="textMain" accessibilityLiveRegion="polite">
          {exerciseError}
        </Text>
      )}

      <Controller
        control={control}
        name={`${path}.restSeconds`}
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Descanso (segundos)"
            accessibilityLabel={`${exerciseName}: descanso em segundos`}
            placeholder="Padrão do perfil"
            hint="Vazio usa o descanso padrão do perfil."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={disabled}
            keyboardType="number-pad"
            maxLength={4}
          />
        )}
      />

      <Text variant="label" color="textMuted">
        Séries planejadas
      </Text>
      {sets.fields.map((set, setIndex) => (
        <View key={set.id} style={[styles.set, setIndex > 0 && styles.divider]}>
          <PlannedSetEditor
            control={control}
            exerciseIndex={index}
            setIndex={setIndex}
            accessibilityPrefix={`${exerciseName}, linha ${setIndex + 1}`}
            onRemove={() => sets.remove(setIndex)}
            canRemove={sets.fields.length > 1}
            disabled={disabled}
          />
        </View>
      ))}
      {setsError && (
        <Text variant="caption" color="textMain" accessibilityLiveRegion="polite">
          {setsError}
        </Text>
      )}
      <Button
        label="Adicionar série"
        variant="secondary"
        icon={<Plus size={18} color={colors.textMain} />}
        accessibilityLabel={`Adicionar série em ${exerciseName}`}
        onPress={() => sets.append(emptyPlannedSetForm())}
        disabled={disabled}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  name: {
    flex: 1,
    marginLeft: spacing.xs,
  },
  set: {
    gap: spacing.md,
  },
  divider: {
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth * 2,
    borderTopColor: colors.border,
  },
});

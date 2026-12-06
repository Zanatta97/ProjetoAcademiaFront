import { StyleSheet, Switch, View } from 'react-native';
import { Controller, get, useFieldArray, useFormState, useWatch } from 'react-hook-form';
import { Plus, Trash2, X } from 'lucide-react-native';

import { Button, Chip, IconButton, Input, Mono, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { parseInteger } from '@/utils/number';

import { describePlannedSet } from '../logic/plannedSets';
import { DROP_STAGES_MAX, DROP_STAGES_MIN, type WorkoutFormControl } from '../schemas';
import { SET_TYPES, setTypeLabels } from '../setTypes';
import { SetTypeTag } from './SetTypeTag';

export interface PlannedSetEditorProps {
  control: WorkoutFormControl;
  exerciseIndex: number;
  setIndex: number;
  /** Prefixo dos rótulos de acessibilidade (ex.: "Supino reto, linha 1"). */
  accessibilityPrefix: string;
  onRemove: () => void;
  /** Falso quando é a única série do exercício (a ficha exige ao menos uma). */
  canRemove: boolean;
  disabled?: boolean;
}

const REPS_MAX_LENGTH = 3;

/** Uma linha de séries planejadas: quantidade, tipo e repetições (número, faixa ou etapas do drop). */
export function PlannedSetEditor({
  control,
  exerciseIndex,
  setIndex,
  accessibilityPrefix,
  onRemove,
  canRemove,
  disabled = false,
}: PlannedSetEditorProps) {
  const path = `exercises.${exerciseIndex}.plannedSets.${setIndex}` as const;
  const set = useWatch({ control, name: path });
  const stages = useFieldArray({ control, name: `${path}.dropTargetReps` });
  const { errors } = useFormState({ control, name: `${path}.dropTargetReps` });

  const stagesError: string | undefined =
    get(errors, `${path}.dropTargetReps.root.message`) ??
    get(errors, `${path}.dropTargetReps.message`);

  const isDrop = set?.setType === 'Drop';
  const quantity = parseInteger(set?.quantity ?? '');
  const preview =
    set && quantity
      ? describePlannedSet({
          quantity,
          setType: set.setType,
          targetRepsMin: parseInteger(set.targetRepsMin),
          targetRepsMax: set.isRange ? parseInteger(set.targetRepsMax) : null,
          dropTargetReps: isDrop
            ? set.dropTargetReps
                .map((stage) => parseInteger(stage.value))
                .filter((value): value is number => value !== null)
            : null,
        })
      : null;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <SetTypeTag setType={set?.setType ?? 'Working'} />
        {preview && (
          <Mono variant="small" color="textMuted" style={styles.preview} numberOfLines={1}>
            {preview}
          </Mono>
        )}
        <View style={styles.spacer} />
        <IconButton
          icon={<Trash2 size={18} color={colors.textMuted} />}
          accessibilityLabel={`${accessibilityPrefix}: remover`}
          onPress={onRemove}
          disabled={disabled || !canRemove}
        />
      </View>

      <Controller
        control={control}
        name={`${path}.setType`}
        render={({ field }) => (
          <View style={styles.chips} accessibilityLabel={`${accessibilityPrefix}: tipo`}>
            {SET_TYPES.map((type) => (
              <Chip
                key={type}
                label={setTypeLabels[type]}
                selected={field.value === type}
                onPress={() => {
                  field.onChange(type);
                  // O drop precisa de pelo menos duas etapas para começar.
                  if (type === 'Drop' && stages.fields.length < DROP_STAGES_MIN) {
                    for (let i = stages.fields.length; i < DROP_STAGES_MIN; i += 1) {
                      stages.append({ value: '' });
                    }
                  }
                }}
                disabled={disabled}
              />
            ))}
          </View>
        )}
      />

      <View style={styles.row}>
        <Controller
          control={control}
          name={`${path}.quantity`}
          render={({ field, fieldState }) => (
            <Input
              ref={field.ref}
              label="Séries"
              accessibilityLabel={`${accessibilityPrefix}: quantidade`}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              disabled={disabled}
              keyboardType="number-pad"
              maxLength={2}
              containerStyle={styles.cell}
            />
          )}
        />
        {!isDrop && (
          <Controller
            control={control}
            name={`${path}.targetRepsMin`}
            render={({ field, fieldState }) => (
              <Input
                ref={field.ref}
                label={set?.isRange ? 'Mín.' : 'Reps'}
                accessibilityLabel={`${accessibilityPrefix}: ${
                  set?.isRange ? 'mínimo de repetições' : 'repetições'
                }`}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                disabled={disabled}
                keyboardType="number-pad"
                maxLength={REPS_MAX_LENGTH}
                containerStyle={styles.cell}
              />
            )}
          />
        )}
        {!isDrop && set?.isRange && (
          <Controller
            control={control}
            name={`${path}.targetRepsMax`}
            render={({ field, fieldState }) => (
              <Input
                ref={field.ref}
                label="Máx."
                accessibilityLabel={`${accessibilityPrefix}: máximo de repetições`}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={fieldState.error?.message}
                disabled={disabled}
                keyboardType="number-pad"
                maxLength={REPS_MAX_LENGTH}
                containerStyle={styles.cell}
              />
            )}
          />
        )}
      </View>

      {!isDrop && (
        <Controller
          control={control}
          name={`${path}.isRange`}
          render={({ field }) => (
            <View style={styles.toggle}>
              <Text color="textMuted" style={styles.toggleLabel}>
                Faixa de repetições
              </Text>
              <Switch
                accessibilityLabel={`${accessibilityPrefix}: faixa de repetições`}
                value={field.value}
                onValueChange={field.onChange}
                disabled={disabled}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.textMain}
              />
            </View>
          )}
        />
      )}

      {isDrop && (
        <View style={styles.stages}>
          <Text variant="label" color="textMuted">
            Repetições de cada etapa
          </Text>
          {stages.fields.map((stage, stageIndex) => (
            <View key={stage.id} style={styles.stageRow}>
              <Controller
                control={control}
                name={`${path}.dropTargetReps.${stageIndex}.value`}
                render={({ field, fieldState }) => (
                  <Input
                    ref={field.ref}
                    label={`Etapa ${stageIndex + 1}`}
                    accessibilityLabel={`${accessibilityPrefix}: etapa ${stageIndex + 1}`}
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    error={fieldState.error?.message}
                    disabled={disabled}
                    keyboardType="number-pad"
                    maxLength={REPS_MAX_LENGTH}
                    containerStyle={styles.cell}
                  />
                )}
              />
              <IconButton
                icon={<X size={18} color={colors.textMuted} />}
                accessibilityLabel={`${accessibilityPrefix}: remover etapa ${stageIndex + 1}`}
                onPress={() => stages.remove(stageIndex)}
                disabled={disabled || stages.fields.length <= DROP_STAGES_MIN}
              />
            </View>
          ))}
          {stagesError && (
            <Text variant="caption" color="textMain" accessibilityLiveRegion="polite">
              {stagesError}
            </Text>
          )}
          {stages.fields.length < DROP_STAGES_MAX && (
            <Button
              label="Adicionar etapa"
              variant="secondary"
              icon={<Plus size={18} color={colors.textMain} />}
              accessibilityLabel={`${accessibilityPrefix}: adicionar etapa`}
              onPress={() => stages.append({ value: '' })}
              disabled={disabled}
            />
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  preview: {
    flexShrink: 1,
  },
  spacer: {
    flex: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  cell: {
    flex: 1,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  toggleLabel: {
    flex: 1,
  },
  stages: {
    gap: spacing.sm,
  },
  stageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
});

import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Check, MessageSquarePlus, X } from 'lucide-react-native';

import { Chip, IconBox, IconButton, Text } from '@/components/ui';
import { SetTypeTag } from '@/features/workouts/components/SetTypeTag';
import { getSetTypeTone } from '@/features/workouts/setTypes';
import {
  fontFamily,
  fontSize,
  opacity,
  radius,
  spacing,
  touchTarget,
  useColors,
  useThemedStyles,
  type Palette,
} from '@/theme';

import { MAX_OBSERVATIONS_LENGTH, weightToText, type RowInputValues } from '../logic/rowInputs';
import type { SessionRow } from '../logic/sessionRows';
import { formatLoad, WEIGHT_TYPES, weightTypeLabels, type WeightType } from '../weightTypes';

export interface SessionSetRowProps {
  row: SessionRow;
  exerciseName: string;
  values: RowInputValues;
  completed: boolean;
  /** Erro da última tentativa de concluir (ex.: "Informe as repetições."). */
  error?: string;
  onChangeWeight: (text: string) => void;
  onChangeReps: (text: string) => void;
  onChangeWeightType: (weightType: WeightType) => void;
  onChangeObservations: (text: string) => void;
  /** ✓: conclui a linha, ou desfaz a conclusão se ela já estava concluída. */
  onToggleComplete: () => void;
  /** Só na última série extra ainda não concluída. */
  onRemove?: () => void;
}

const CHECK_SIZE = 20;

/** Larguras das colunas, as mesmas no cabeçalho da tabela (`SessionExerciseBody`). */
export const SET_ROW_COLUMNS = { label: 32, weight: 72, reps: 56, check: touchTarget } as const;

/**
 * Uma série do treino: tipo, alvo, carga, repetições e o botão de concluir; embaixo, o tipo de peso e
 * a observação. Nos campos vazios aparece a última execução. O campo da observação só fica aberto
 * quando há texto ou dica, para a lista não crescer à toa.
 */
export function SessionSetRow({
  row,
  exerciseName,
  values,
  completed,
  error,
  onChangeWeight,
  onChangeReps,
  onChangeWeightType,
  onChangeObservations,
  onToggleComplete,
  onRemove,
}: SessionSetRowProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const [observationsOpened, setObservationsOpened] = useState(false);
  const name = `${exerciseName}, série ${row.label}`;
  const { weight, weightType, reps, observations, hintWeight, hintReps, hintObservations } = values;
  const unit = weightTypeLabels[weightType];
  const showObservations = observationsOpened || observations !== '' || hintObservations !== null;

  return (
    <View style={[styles.container, completed && styles.completed]}>
      <View style={styles.row}>
        <IconBox size="sm" tone={getSetTypeTone(row.setType)} label={row.label} />

        <View style={styles.info}>
          {row.setType !== 'Working' && <SetTypeTag setType={row.setType} />}
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {row.isExtra ? 'Série extra' : row.target || 'Sem alvo'}
          </Text>
        </View>

        <TextInput
          accessibilityLabel={`${name}: carga em ${unit}`}
          accessibilityHint={
            hintWeight !== null
              ? `Última vez: ${formatLoad({ weight: hintWeight, weightType })}`
              : undefined
          }
          value={weight}
          onChangeText={onChangeWeight}
          placeholder={hintWeight !== null ? weightToText(hintWeight) : unit}
          placeholderTextColor={colors.textMuted}
          keyboardType="decimal-pad"
          selectTextOnFocus
          maxLength={7}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          style={[styles.input, styles.weightInput, completed && styles.inputCompleted]}
        />
        <TextInput
          accessibilityLabel={`${name}: repetições`}
          accessibilityHint={hintReps !== null ? `Última vez: ${hintReps} repetições` : undefined}
          value={reps}
          onChangeText={onChangeReps}
          // O alvo continua na coluna ao lado.
          placeholder={String(hintReps ?? row.targetReps ?? 'reps')}
          placeholderTextColor={colors.textMuted}
          keyboardType="number-pad"
          selectTextOnFocus
          maxLength={3}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          style={[styles.input, styles.repsInput, completed && styles.inputCompleted]}
        />

        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={completed ? `Desfazer conclusão: ${name}` : `Concluir ${name}`}
          accessibilityState={{ checked: completed }}
          onPress={onToggleComplete}
          hitSlop={spacing.xs}
          style={({ pressed }) => [
            styles.check,
            completed && styles.checkDone,
            pressed && styles.pressed,
          ]}
        >
          <Check
            size={CHECK_SIZE}
            strokeWidth={3}
            color={completed ? colors.onAccent : colors.textMuted}
          />
        </Pressable>
      </View>

      <View style={styles.options}>
        {WEIGHT_TYPES.map((type) => (
          <Chip
            key={type}
            label={weightTypeLabels[type]}
            accessibilityLabel={`${name}: peso em ${weightTypeLabels[type]}`}
            selected={type === weightType}
            onPress={() => onChangeWeightType(type)}
          />
        ))}
        <View style={styles.spacer} />
        {!showObservations && (
          <IconButton
            icon={MessageSquarePlus}
            tone="muted"
            accessibilityLabel={`${name}: adicionar observação`}
            onPress={() => setObservationsOpened(true)}
          />
        )}
      </View>

      {showObservations && (
        <TextInput
          accessibilityLabel={`${name}: observação`}
          accessibilityHint={hintObservations ? `Última vez: ${hintObservations}` : undefined}
          value={observations}
          onChangeText={onChangeObservations}
          placeholder={hintObservations ?? 'Observação da série'}
          placeholderTextColor={colors.textMuted}
          autoFocus={observationsOpened}
          // Apagar o texto todo não pode fechar o campo no meio da digitação.
          onFocus={() => setObservationsOpened(true)}
          autoCapitalize="sentences"
          multiline
          maxLength={MAX_OBSERVATIONS_LENGTH}
          selectionColor={colors.primary}
          cursorColor={colors.primary}
          style={[styles.observations, completed && styles.inputCompleted]}
        />
      )}

      {(error || onRemove) && (
        <View style={styles.footer}>
          {error ? (
            <Text variant="caption" color="textMain" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : (
            <View />
          )}
          {onRemove && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remover ${name}`}
              onPress={onRemove}
              hitSlop={spacing.sm}
              style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
            >
              <X size={14} color={colors.textMuted} />
              <Text variant="caption" color="textMuted">
                Remover
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const INPUT_HEIGHT = touchTarget;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      gap: spacing.xs,
    },
    completed: {
      backgroundColor: colors.successSoft,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    info: {
      flex: 1,
      gap: spacing.xxs,
    },
    input: {
      height: INPUT_HEIGHT,
      borderRadius: radius.sm,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
      backgroundColor: colors.field,
      color: colors.textMain,
      fontFamily: fontFamily.monoBold,
      fontSize: fontSize.md,
      textAlign: 'center',
      paddingHorizontal: spacing.xs,
      fontVariant: ['tabular-nums'],
    },
    weightInput: {
      width: SET_ROW_COLUMNS.weight,
    },
    repsInput: {
      width: SET_ROW_COLUMNS.reps,
    },
    options: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      minHeight: touchTarget,
      paddingLeft: SET_ROW_COLUMNS.label + spacing.sm,
    },
    spacer: {
      flex: 1,
    },
    observations: {
      minHeight: INPUT_HEIGHT,
      marginLeft: SET_ROW_COLUMNS.label + spacing.sm,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.sm,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
      backgroundColor: colors.field,
      color: colors.textMain,
      fontFamily: fontFamily.regular,
      fontSize: fontSize.sm,
    },
    inputCompleted: {
      borderColor: colors.successBorder,
    },
    check: {
      width: SET_ROW_COLUMNS.check,
      height: touchTarget,
      borderRadius: radius.sm,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
      backgroundColor: colors.field,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkDone: {
      backgroundColor: colors.success,
      borderColor: colors.success,
    },
    pressed: {
      opacity: opacity.pressed,
    },
    footer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingLeft: SET_ROW_COLUMNS.label + spacing.sm,
    },
    remove: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xxs,
      minHeight: 24,
    },
  });

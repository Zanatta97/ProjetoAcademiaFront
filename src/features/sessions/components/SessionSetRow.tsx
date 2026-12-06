import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Check, X } from 'lucide-react-native';

import { Mono, Text } from '@/components/ui';
import { SetTypeTag } from '@/features/workouts/components/SetTypeTag';
import { getSetTypeColor } from '@/features/workouts/setTypes';
import {
  colors,
  fontFamily,
  fontSize,
  opacity,
  radius,
  spacing,
  touchTarget,
  withAlpha,
} from '@/theme';

import type { SessionRow } from '../logic/sessionRows';

export interface SessionSetRowProps {
  row: SessionRow;
  exerciseName: string;
  weight: string;
  reps: string;
  completed: boolean;
  /** Erro da última tentativa de concluir (ex.: "Informe as repetições."). */
  error?: string;
  onChangeWeight: (text: string) => void;
  onChangeReps: (text: string) => void;
  /** ✓: conclui a linha, ou desfaz a conclusão se ela já estava concluída. */
  onToggleComplete: () => void;
  /** Só na última série extra ainda não concluída. */
  onRemove?: () => void;
}

const CHECK_SIZE = 20;

/** Uma série do treino: tipo, alvo, carga, repetições e o botão de concluir. */
export function SessionSetRow({
  row,
  exerciseName,
  weight,
  reps,
  completed,
  error,
  onChangeWeight,
  onChangeReps,
  onToggleComplete,
  onRemove,
}: SessionSetRowProps) {
  const typeToken = getSetTypeColor(row.setType);
  const typeColor = colors[typeToken];
  const name = `${exerciseName}, série ${row.label}`;

  return (
    <View style={[styles.container, completed && styles.completed]}>
      <View style={styles.row}>
        <View style={[styles.label, { borderColor: typeColor }]}>
          <Mono variant="small" color={typeToken}>
            {row.label}
          </Mono>
        </View>

        <View style={styles.info}>
          {row.setType !== 'Working' && <SetTypeTag setType={row.setType} />}
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {row.isExtra ? 'Série extra' : row.target || 'Sem alvo'}
          </Text>
        </View>

        <TextInput
          accessibilityLabel={`${name}: carga em kg`}
          value={weight}
          onChangeText={onChangeWeight}
          placeholder="kg"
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
          value={reps}
          onChangeText={onChangeReps}
          placeholder={row.targetReps ? String(row.targetReps) : 'reps'}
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
            color={completed ? colors.bg : colors.textMuted}
          />
        </Pressable>
      </View>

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

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    gap: spacing.xs,
  },
  completed: {
    backgroundColor: withAlpha(colors.success, 0.12),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  label: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    gap: spacing.xxs,
  },
  input: {
    height: INPUT_HEIGHT,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    color: colors.textMain,
    fontFamily: fontFamily.monoBold,
    fontSize: fontSize.md,
    textAlign: 'center',
    paddingHorizontal: spacing.xs,
    fontVariant: ['tabular-nums'],
  },
  weightInput: {
    width: 72,
  },
  repsInput: {
    width: 56,
  },
  inputCompleted: {
    borderColor: withAlpha(colors.success, 0.5),
  },
  check: {
    width: touchTarget,
    height: touchTarget,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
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
    paddingLeft: 32 + spacing.sm,
  },
  remove: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 24,
  },
});

import { Pressable, StyleSheet, View } from 'react-native';
import { CircleCheck, Timer } from 'lucide-react-native';

import { Mono, Text } from '@/components/ui';
import { colors, opacity, radius, spacing, touchTarget, withAlpha } from '@/theme';
import { formatDuration } from '@/utils/format';

export interface RestTimerBarProps {
  /** Segundos que faltam; `0` com `finished` mostra o aviso de fim. */
  remainingSeconds: number;
  finished: boolean;
  onAdjust: (deltaSeconds: number) => void;
  onSkip: () => void;
  onDismiss: () => void;
}

const ADJUST_STEP = 15;

interface ControlProps {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  emphasis?: boolean;
}

function Control({ label, accessibilityLabel, onPress, emphasis = false }: ControlProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        emphasis && styles.controlEmphasis,
        pressed && styles.pressed,
      ]}
    >
      {emphasis ? (
        <Text variant="bodyStrong" color="bg">
          {label}
        </Text>
      ) : (
        <Mono variant="small" color="textMuted">
          {label}
        </Mono>
      )}
    </Pressable>
  );
}

/**
 * Rodapé fixo do descanso. Rodando: tempo em `amber` e os ajustes (−15 s, +15 s, Pular).
 * Terminado: fundo `success` com "Descanso terminado".
 */
export function RestTimerBar({
  remainingSeconds,
  finished,
  onAdjust,
  onSkip,
  onDismiss,
}: RestTimerBarProps) {
  if (finished) {
    return (
      <View
        style={[styles.bar, styles.finished]}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityLabel="Descanso terminado. Hora da próxima série."
      >
        <CircleCheck size={24} color={colors.bg} />
        <View style={styles.texts}>
          <Text variant="bodyStrong" color="bg">
            Descanso terminado
          </Text>
          <Text variant="caption" color="bg">
            Hora da próxima série.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar aviso do descanso"
          onPress={onDismiss}
          style={({ pressed }) => [styles.dismiss, pressed && styles.pressed]}
        >
          <Text variant="bodyStrong" color="bg">
            OK
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.bar, styles.running]}>
      <View style={styles.icon}>
        <Timer size={20} color={colors.amber} />
      </View>
      <View
        style={styles.texts}
        accessible
        accessibilityLabel={`Descanso: faltam ${formatDuration(remainingSeconds)}`}
      >
        <Text variant="label" color="amber">
          Descanso
        </Text>
        <Mono variant="large" color="amber">
          {formatDuration(remainingSeconds)}
        </Mono>
      </View>
      <View style={styles.controls}>
        <Control
          label={`−${ADJUST_STEP}s`}
          accessibilityLabel={`Tirar ${ADJUST_STEP} segundos do descanso`}
          onPress={() => onAdjust(-ADJUST_STEP)}
        />
        <Control
          label={`+${ADJUST_STEP}s`}
          accessibilityLabel={`Somar ${ADJUST_STEP} segundos ao descanso`}
          onPress={() => onAdjust(ADJUST_STEP)}
        />
        <Control label="Pular" accessibilityLabel="Pular descanso" onPress={onSkip} emphasis />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  running: {
    backgroundColor: colors.card,
    borderColor: withAlpha(colors.amber, 0.5),
  },
  finished: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radius.md,
    backgroundColor: withAlpha(colors.amber, 0.15),
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
  },
  controls: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  control: {
    minWidth: touchTarget,
    height: touchTarget,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlEmphasis: {
    backgroundColor: colors.amber,
    borderColor: colors.amber,
  },
  dismiss: {
    minWidth: touchTarget,
    height: touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: opacity.pressed,
  },
});

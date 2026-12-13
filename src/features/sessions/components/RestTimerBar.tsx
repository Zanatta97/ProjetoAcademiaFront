import { Pressable, StyleSheet, View } from 'react-native';
import { CircleCheck, Timer } from 'lucide-react-native';

import { IconBox, Mono, Text } from '@/components/ui';
import { radius, spacing, touchTarget, useColors, useThemedStyles, type Palette } from '@/theme';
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
  /** Ação principal da barra, na cor do estado. Sem ela, é um ajuste neutro. */
  emphasis?: 'amber' | 'success';
}

function Control({ label, accessibilityLabel, onPress, emphasis }: ControlProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.control,
        emphasis && { borderColor: colors[emphasis] },
        pressed && styles.pressed,
      ]}
    >
      {emphasis ? (
        <Text variant="bodyStrong" color={`${emphasis}Text`}>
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
 * Terminado: borda e fundo suave em `success`, com "Descanso terminado".
 */
export function RestTimerBar({
  remainingSeconds,
  finished,
  onAdjust,
  onSkip,
  onDismiss,
}: RestTimerBarProps) {
  const styles = useThemedStyles(createStyles);

  if (finished) {
    return (
      <View
        style={[styles.bar, styles.finished]}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
        accessibilityLabel="Descanso terminado. Hora da próxima série."
      >
        <IconBox icon={CircleCheck} tone="success" />
        <View style={styles.texts}>
          <Text variant="bodyStrong" color="successText">
            Descanso terminado
          </Text>
          <Text variant="caption" color="textMain">
            Hora da próxima série.
          </Text>
        </View>
        <Control
          label="OK"
          accessibilityLabel="Fechar aviso do descanso"
          onPress={onDismiss}
          emphasis="success"
        />
      </View>
    );
  }

  return (
    <View style={[styles.bar, styles.running]}>
      <IconBox icon={Timer} tone="amber" />
      <View
        style={styles.texts}
        accessible
        accessibilityLabel={`Descanso: faltam ${formatDuration(remainingSeconds)}`}
      >
        <Text variant="label" color="amberText">
          Descanso
        </Text>
        <Mono variant="large" color="amberText">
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
        <Control
          label="Pular"
          accessibilityLabel="Pular descanso"
          onPress={onSkip}
          emphasis="amber"
        />
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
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
      backgroundColor: colors.elevated,
      borderColor: colors.amberBorder,
    },
    finished: {
      backgroundColor: colors.successSoft,
      borderColor: colors.success,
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
      borderColor: colors.controlBorder,
      backgroundColor: colors.control,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: {
      backgroundColor: colors.controlPressed,
    },
  });

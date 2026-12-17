import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { radius, useThemedStyles, type Palette } from '@/theme';

export interface ProgressBarProps {
  /** De 0 a 1 (valor fora disso é limitado). */
  value: number;
  /** Lido pelo leitor de tela (ex.: "Cardio: 75 de 150 minutos"). */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Barra de progresso fina em `primary` (meta de treinos, meta de cardio). */
export function ProgressBar({ value, accessibilityLabel, style, testID }: ProgressBarProps) {
  const styles = useThemedStyles(createStyles);
  const ratio = Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
  const percent = Math.round(ratio * 100);

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.track, style]}
    >
      {/* A largura depende do valor: único estilo calculado do componente. */}
      <View style={[styles.fill, { width: `${percent}%` }]} />
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    track: {
      height: 6,
      borderRadius: radius.pill,
      backgroundColor: colors.track,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: radius.pill,
      backgroundColor: colors.primary,
    },
  });

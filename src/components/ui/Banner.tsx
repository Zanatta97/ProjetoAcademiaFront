import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { CircleAlert, WifiOff } from 'lucide-react-native';

import { Text } from '@/components/ui/Text';
import { radius, spacing, useColors, useThemedStyles, type Palette } from '@/theme';

export type BannerTone = 'error' | 'offline';

export interface BannerProps {
  /** Mensagem já traduzida. */
  message: string;
  /** `error`: falha de uma ação (ex.: login recusado). `offline`: dado vindo do cache local. */
  tone?: BannerTone;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const ICON_SIZE = 18;

/** Faixa de aviso: erro geral do formulário ou "Sem conexão — exibindo os últimos dados". */
export function Banner({ message, tone = 'error', style, testID }: BannerProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const Icon = tone === 'offline' ? WifiOff : CircleAlert;

  return (
    <View
      testID={testID}
      // Lida como um bloco só: ícone decorativo + mensagem.
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.banner, tone === 'offline' && styles.offline, style]}
    >
      <Icon size={ICON_SIZE} color={tone === 'offline' ? colors.textMuted : colors.textMain} />
      <Text
        variant="caption"
        color={tone === 'offline' ? 'textMuted' : 'textMain'}
        style={styles.text}
      >
        {message}
      </Text>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      borderRadius: radius.md,
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth * 2,
      // Sem cor semântica fora do treino: o destaque é a borda e o ícone em `textMain`.
      borderColor: colors.textMuted,
    },
    offline: {
      borderColor: colors.border,
    },
    text: {
      flex: 1,
    },
  });

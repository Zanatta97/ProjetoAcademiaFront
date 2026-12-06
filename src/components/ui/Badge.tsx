import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/theme';

export type BadgeTone = 'neutral' | 'primary';

export interface BadgeProps {
  label: string;
  /** `neutral`: borda e texto apagado. `primary`: destaque azul (ex.: "Global"). */
  tone?: BadgeTone;
}

/** Selo curto ao lado de um título (ex.: "Global", "Arquivado"). */
export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  return (
    <View style={[styles.badge, tone === 'primary' && styles.primary]}>
      <Text variant="label" color={tone === 'primary' ? 'primary' : 'textMuted'}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.border,
  },
  primary: {
    borderColor: colors.primary,
  },
});

import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

import { Mono } from '@/components/ui/Mono';
import { Text } from '@/components/ui/Text';
import { radius, spacing, tones, useColors, type Tone } from '@/theme';

export interface BadgeProps {
  label: string;
  /**
   * Padrão: `muted` (texto apagado). `primary`: destaque azul (ex.: "Global"). Cores de treino só em
   * feedback de treino (ex.: recordes em `amber`).
   */
  tone?: Tone;
  icon?: LucideIcon;
  /** Conteúdo numérico (ex.: "2/3"), em JetBrains Mono. */
  mono?: boolean;
}

/** Selo curto (ex.: "Global", "Arquivado", "2 recordes"). */
export function Badge({ label, tone = 'muted', icon: Icon, mono = false }: BadgeProps) {
  const colors = useColors();
  const { surface, border, content } = tones[tone];

  return (
    <View style={[styles.badge, { backgroundColor: colors[surface], borderColor: colors[border] }]}>
      {Icon && <Icon size={12} color={colors[content]} />}
      {mono ? (
        <Mono variant="small" color={content}>
          {label}
        </Mono>
      ) : (
        <Text variant="label" color={content}>
          {label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.xs,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});

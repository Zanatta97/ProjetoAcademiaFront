import { StyleSheet, Switch, View } from 'react-native';
import { Sun } from 'lucide-react-native';

import { Card, IconBox, Text } from '@/components/ui';
import { spacing, useColors } from '@/theme';

export interface AppearanceCardProps {
  lightMode: boolean;
  /** Chamado a cada toque: a troca vale na hora, sem o botão Salvar do perfil. */
  onChangeLightMode: (enabled: boolean) => void;
}

/** Seção "Aparência" do perfil: interruptor do modo claro. */
export function AppearanceCard({ lightMode, onChangeLightMode }: AppearanceCardProps) {
  const colors = useColors();

  return (
    <Card style={styles.card}>
      <Text variant="heading" accessibilityRole="header">
        Aparência
      </Text>
      <View style={styles.row}>
        <IconBox icon={Sun} tone="muted" />
        <View style={styles.texts}>
          <Text variant="bodyStrong">Modo claro</Text>
          <Text variant="caption" color="textMuted">
            Fundo claro em todo o app, só neste aparelho.
          </Text>
        </View>
        <Switch
          accessibilityLabel="Modo claro"
          accessibilityHint="Troca o fundo do app entre claro e escuro"
          value={lightMode}
          onValueChange={onChangeLightMode}
          trackColor={{ false: colors.track, true: colors.primary }}
          thumbColor={colors.switchThumb}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: spacing.xxs,
  },
});

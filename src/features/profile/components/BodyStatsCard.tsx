import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { Card, Mono, Text } from '@/components/ui';
import { getBmiLabel } from '@/features/weight/logic/bmi';
import { opacity, spacing, touchTarget, useColors, useThemedStyles, type Palette } from '@/theme';
import { formatDate } from '@/utils/dates';
import { formatDecimal, formatWeight } from '@/utils/format';

export interface BodyStatsCardProps {
  /** Peso mais recente em kg; `null` sem registro. */
  weightKg: number | null;
  /** Dia do peso mais recente (`YYYY-MM-DD`). */
  weightDate: string | null;
  bmi: number | null;
  /** Sem altura no perfil o IMC não é calculado: a dica pede a altura. */
  heightMissing: boolean;
  /** Peso e IMC ainda carregando. */
  loading?: boolean;
  onOpenHistory: () => void;
}

/** Peso atual e IMC (com a faixa em português), com o atalho para o histórico de peso. */
export function BodyStatsCard({
  weightKg,
  weightDate,
  bmi,
  heightMissing,
  loading = false,
  onOpenHistory,
}: BodyStatsCardProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const bmiHint =
    bmi !== null ? getBmiLabel(bmi) : heightMissing ? 'Informe a altura' : 'Registre seu peso';

  return (
    <Card padded={false}>
      <View style={styles.stats}>
        <View style={styles.stat} accessible>
          <Text variant="label" color="textMuted">
            Peso atual
          </Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : (
            <Mono variant="large">{weightKg !== null ? formatWeight(weightKg) : '—'}</Mono>
          )}
          <Text variant="caption" color="textMuted">
            {weightDate ? `em ${formatDate(weightDate)}` : 'Nenhum registro'}
          </Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.stat} accessible>
          <Text variant="label" color="textMuted">
            IMC
          </Text>
          {loading ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : (
            <Mono variant="large">{bmi !== null ? formatDecimal(bmi) : '—'}</Mono>
          )}
          <Text variant="caption" color="textMuted">
            {bmiHint}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityHint="Abre a lista de registros e o formulário de novo peso"
        onPress={onOpenHistory}
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      >
        <Text variant="bodyStrong" color="primaryText" style={styles.linkText}>
          Histórico de peso
        </Text>
        <ChevronRight size={20} color={colors.primaryText} />
      </Pressable>
    </Card>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    stats: {
      flexDirection: 'row',
      padding: spacing.lg,
      gap: spacing.lg,
    },
    stat: {
      flex: 1,
      gap: spacing.xs,
    },
    divider: {
      width: StyleSheet.hairlineWidth * 2,
      backgroundColor: colors.border,
    },
    loading: {
      alignSelf: 'flex-start',
      minHeight: 34,
    },
    link: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: touchTarget + spacing.xs,
      paddingHorizontal: spacing.lg,
      borderTopWidth: StyleSheet.hairlineWidth * 2,
      borderTopColor: colors.border,
    },
    linkText: {
      flex: 1,
    },
    pressed: {
      opacity: opacity.pressed,
    },
  });

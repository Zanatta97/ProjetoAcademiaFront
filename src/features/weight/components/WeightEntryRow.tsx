import { StyleSheet, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';

import { IconButton, Mono, Text } from '@/components/ui';
import { spacing, useThemedStyles, type Palette } from '@/theme';
import { formatDate, formatWeekday } from '@/utils/dates';
import { formatWeight } from '@/utils/format';

export interface WeightEntryRowProps {
  /** `YYYY-MM-DD`. */
  entryDate: string;
  weightKg: number;
  /** Peso do registro anterior (mais antigo), para mostrar a variação. */
  previousWeightKg?: number;
  /** Sem callback, a linha não mostra o botão de apagar. */
  onDelete?: () => void;
  /** Desabilita o botão de apagar (ex.: outra exclusão em andamento). */
  deleteDisabled?: boolean;
}

/**
 * Linha do histórico de peso: data, dia da semana, peso, variação em relação ao anterior e o botão
 * de apagar.
 */
export function WeightEntryRow({
  entryDate,
  weightKg,
  previousWeightKg,
  onDelete,
  deleteDisabled = false,
}: WeightEntryRowProps) {
  const styles = useThemedStyles(createStyles);
  const delta =
    previousWeightKg === undefined ? null : Math.round((weightKg - previousWeightKg) * 100) / 100;

  return (
    <View style={styles.row}>
      {/* Só a informação é agrupada para o leitor de tela; o botão fica acessível à parte. */}
      <View style={styles.info} accessible>
        <View style={styles.date}>
          <Text variant="bodyStrong">{formatDate(entryDate)}</Text>
          <Text variant="caption" color="textMuted">
            {formatWeekday(entryDate)}
          </Text>
        </View>
        <View style={styles.values}>
          <Mono>{formatWeight(weightKg)}</Mono>
          {delta !== null && (
            <Mono variant="small" color="textMuted">
              {delta > 0 ? '+' : delta < 0 ? '−' : '±'}
              {formatWeight(Math.abs(delta))}
            </Mono>
          )}
        </View>
      </View>
      {onDelete && (
        <IconButton
          icon={Trash2}
          tone="muted"
          accessibilityLabel={`Apagar o registro de ${formatDate(entryDate)}`}
          onPress={onDelete}
          disabled={deleteDisabled}
        />
      )}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth * 2,
      borderBottomColor: colors.border,
    },
    info: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    date: {
      flex: 1,
      gap: spacing.xxs,
    },
    values: {
      alignItems: 'flex-end',
      gap: spacing.xxs,
    },
  });

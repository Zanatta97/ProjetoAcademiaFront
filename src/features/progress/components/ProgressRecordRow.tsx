import { StyleSheet, View } from 'react-native';
import { Trophy } from 'lucide-react-native';

import { Mono, Text } from '@/components/ui';
import { formatLoad, type Load } from '@/features/sessions/weightTypes';
import { spacing, useColors, useThemedStyles, type Palette } from '@/theme';
import { formatDate, formatWeekday } from '@/utils/dates';

export interface ProgressRecordRowProps {
  /** `YYYY-MM-DD`. */
  date: string;
  /** Na unidade registrada. */
  load: Load;
  reps: number;
  /** Recorde no período (aproximado), em `amber`. */
  isRecord: boolean;
}

/** Linha da tabela do exercício: data, carga × repetições e o troféu do recorde. */
export function ProgressRecordRow({ date, load, reps, isRecord }: ProgressRecordRowProps) {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${formatDate(date)}: ${formatLoad(load)} por ${reps} repetições${
        isRecord ? ', recorde' : ''
      }`}
    >
      <View style={styles.date}>
        <Text variant="bodyStrong">{formatDate(date)}</Text>
        <Text variant="caption" color="textMuted">
          {formatWeekday(date)}
        </Text>
      </View>
      {isRecord && <Trophy size={16} color={colors.amberText} />}
      <Mono color={isRecord ? 'amberText' : 'textMain'}>
        {formatLoad(load)} × {reps}
      </Mono>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth * 2,
      borderBottomColor: colors.border,
    },
    date: {
      flex: 1,
      gap: spacing.xxs,
    },
  });

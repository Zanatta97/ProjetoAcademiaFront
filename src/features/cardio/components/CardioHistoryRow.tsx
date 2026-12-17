import { StyleSheet, View } from 'react-native';

import { Mono, Text } from '@/components/ui';
import { spacing, useThemedStyles, type Palette } from '@/theme';
import { formatDate, formatTime, formatWeekday } from '@/utils/dates';

import { elapsedSeconds, formatCardioDuration } from '../logic/elapsed';

export interface CardioHistoryRowProps {
  startedAt: string;
  finishedAt: string;
}

/** Linha do histórico de cardio: dia, horário e duração (calculada pelas datas). */
export function CardioHistoryRow({ startedAt, finishedAt }: CardioHistoryRowProps) {
  const styles = useThemedStyles(createStyles);
  const duration = formatCardioDuration(elapsedSeconds(startedAt, finishedAt));

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${formatWeekday(startedAt)}, ${formatDate(startedAt)}, das ${formatTime(startedAt)} às ${formatTime(finishedAt)}: ${duration}`}
    >
      <View style={styles.date}>
        <Text variant="bodyStrong">{formatDate(startedAt)}</Text>
        <Text variant="caption" color="textMuted">
          {formatWeekday(startedAt)} · {formatTime(startedAt)}–{formatTime(finishedAt)}
        </Text>
      </View>
      <Mono>{duration}</Mono>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingVertical: spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth * 2,
      borderBottomColor: colors.border,
    },
    date: {
      flex: 1,
      gap: spacing.xxs,
    },
  });

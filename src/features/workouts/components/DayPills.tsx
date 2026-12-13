import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { radius, spacing, useThemedStyles, type Palette } from '@/theme';

import { dayOfWeekShortLabels, sortDays, type DayOfWeek } from '../logic/daysOfWeek';

export interface DayPillsProps {
  days: readonly DayOfWeek[];
  /** Destaca este dia (ex.: hoje). */
  highlight?: DayOfWeek;
}

/** Dias da ficha como selos estáticos; sem dia, "Sem dia fixo". Só leitura. */
export function DayPills({ days, highlight }: DayPillsProps) {
  const styles = useThemedStyles(createStyles);
  const sorted = sortDays(days);

  if (sorted.length === 0) {
    return (
      <Text variant="caption" color="textMuted">
        Sem dia fixo
      </Text>
    );
  }

  return (
    <View style={styles.row}>
      {sorted.map((day) => {
        const active = day === highlight;
        return (
          <View key={day} style={[styles.pill, active && styles.active]}>
            <Text variant="caption" color={active ? 'primaryText' : 'textMuted'}>
              {dayOfWeekShortLabels[day]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.xs,
    },
    pill: {
      paddingHorizontal: spacing.sm,
      paddingVertical: spacing.xxs,
      borderRadius: radius.xs,
      backgroundColor: colors.control,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
    },
    active: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryBorder,
    },
  });

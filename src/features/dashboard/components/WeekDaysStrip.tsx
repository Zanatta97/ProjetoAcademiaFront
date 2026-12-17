import { StyleSheet, View } from 'react-native';

import { Card, Mono, Text } from '@/components/ui';
import { dayOfWeekLabels } from '@/features/workouts/logic/daysOfWeek';
import { radius, spacing, useThemedStyles, type Palette } from '@/theme';

import { describeDayStatus, type WeekDay } from '../logic/days';

export interface WeekDaysStripProps {
  days: readonly WeekDay[];
}

const DOT = 36;

/**
 * Faixa de segunda a domingo. Feito em `success` cheio (é feedback de treino), planejado com borda
 * azul, descanso apagado, hoje com fundo e borda azuis suaves.
 */
export function WeekDaysStrip({ days }: WeekDaysStripProps) {
  const styles = useThemedStyles(createStyles);

  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        {days.map((day) => (
          <View
            key={day.date}
            testID={`week-day-${day.date}`}
            accessible
            accessibilityLabel={`${dayOfWeekLabels[day.dayOfWeek]}, ${day.dayNumber}${
              day.isToday ? ', hoje' : ''
            }: ${describeDayStatus(day)}`}
            style={[styles.cell, day.isToday && styles.today]}
          >
            <Text variant="label" color={day.isToday ? 'primaryText' : 'textMuted'}>
              {day.label}
            </Text>
            <View
              style={[
                styles.dot,
                day.status === 'done' && styles.done,
                day.status === 'planned' && styles.planned,
                day.status === 'planned' && !day.isFuture && !day.isToday && styles.missed,
              ]}
            >
              <Mono
                variant="small"
                color={
                  day.status === 'done'
                    ? 'onAccent'
                    : day.status === 'planned'
                      ? 'textMain'
                      : 'textMuted'
                }
              >
                {day.dayNumber}
              </Mono>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, styles.done]} />
          <Text variant="caption" color="textMuted">
            Feito
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, styles.planned]} />
          <Text variant="caption" color="textMuted">
            Planejado
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={styles.legendDot} />
          <Text variant="caption" color="textMuted">
            Descanso
          </Text>
        </View>
      </View>
    </Card>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      gap: spacing.md,
      paddingHorizontal: spacing.sm,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    cell: {
      flex: 1,
      alignItems: 'center',
      gap: spacing.sm,
      paddingVertical: spacing.sm,
      borderRadius: radius.md,
      // Reservada em todos os dias para o de hoje não deslocar a linha.
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: 'transparent',
    },
    today: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primaryBorder,
    },
    dot: {
      width: DOT,
      height: DOT,
      borderRadius: DOT / 2,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
    },
    done: {
      backgroundColor: colors.success,
      borderColor: colors.success,
    },
    planned: {
      borderColor: colors.primary,
      borderWidth: 2,
    },
    missed: {
      borderColor: colors.primaryBorder,
    },
    legend: {
      flexDirection: 'row',
      justifyContent: 'center',
      gap: spacing.lg,
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
    },
  });

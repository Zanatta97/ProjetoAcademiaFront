import { Pressable, StyleSheet, View } from 'react-native';
import { Play } from 'lucide-react-native';

import { Badge, Button, Text } from '@/components/ui';
import { opacity, radius, spacing, useThemedStyles, type Palette } from '@/theme';

import { describeDays, parseDaysOfWeek, type DayOfWeek } from '../logic/daysOfWeek';
import type { WorkoutSummaryResponse } from '../types';
import { DayPills } from './DayPills';

export interface WorkoutCardProps {
  workout: WorkoutSummaryResponse;
  /** Ex.: "4 exercícios · 14 séries". `null` enquanto o detalhe não chegou. */
  size?: string | null;
  /** Dia de hoje: destaca o selo do dia e mostra "Hoje" quando a ficha está planejada. */
  today: DayOfWeek;
  archived?: boolean;
  onPress: () => void;
  /** Sem `onStart` (ex.: ficha arquivada), o botão "Iniciar" não aparece. */
  onStart?: () => void;
}

/** Ficha na lista: nome, dias, tamanho e o botão "Iniciar". */
export function WorkoutCard({
  workout,
  size,
  today,
  archived = false,
  onPress,
  onStart,
}: WorkoutCardProps) {
  const styles = useThemedStyles(createStyles);
  const days = parseDaysOfWeek(workout.daysOfWeek);
  const plannedToday = days.includes(today);

  return (
    <View style={[styles.card, plannedToday && !archived && styles.today]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${workout.name}, ${describeDays(days, { long: true })}${
          plannedToday ? ', planejada para hoje' : ''
        }${archived ? ', arquivada' : ''}`}
        accessibilityHint="Abre a ficha"
        onPress={onPress}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}
      >
        <View style={styles.titleRow}>
          <Text
            variant="heading"
            color={archived ? 'textMuted' : 'textMain'}
            numberOfLines={2}
            style={styles.title}
          >
            {workout.name}
          </Text>
          {plannedToday && !archived && <Badge label="Hoje" tone="primary" />}
          {archived && <Badge label="Arquivada" />}
        </View>
        <DayPills days={days} highlight={today} />
        {size && (
          <Text variant="caption" color="textMuted">
            {size}
          </Text>
        )}
      </Pressable>
      {onStart && (
        <Button
          label="Iniciar"
          variant={plannedToday ? 'primary' : 'secondary'}
          icon={Play}
          accessibilityLabel={`Iniciar ${workout.name}`}
          onPress={onStart}
          style={styles.start}
        />
      )}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      padding: spacing.lg,
      borderRadius: radius.lg,
      backgroundColor: colors.card,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.border,
    },
    today: {
      borderColor: colors.primary,
    },
    body: {
      flex: 1,
      gap: spacing.sm,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    title: {
      flexShrink: 1,
    },
    pressed: {
      opacity: opacity.pressed,
    },
    start: {
      paddingHorizontal: spacing.lg,
    },
  });

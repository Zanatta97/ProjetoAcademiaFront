import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { opacity, radius, spacing, touchTarget, useThemedStyles, type Palette } from '@/theme';

import {
  DAYS_OF_WEEK,
  dayOfWeekLabels,
  dayOfWeekShortLabels,
  sortDays,
  type DayOfWeek,
} from '../logic/daysOfWeek';

export interface DaysOfWeekPickerProps {
  value: readonly DayOfWeek[];
  onChange: (days: DayOfWeek[]) => void;
  disabled?: boolean;
}

/** Dias da semana como botões de liga/desliga, de segunda a domingo, numa linha só. */
export function DaysOfWeekPicker({ value, onChange, disabled = false }: DaysOfWeekPickerProps) {
  const styles = useThemedStyles(createStyles);
  const toggle = (day: DayOfWeek) => {
    onChange(
      value.includes(day) ? value.filter((item) => item !== day) : sortDays([...value, day]),
    );
  };

  return (
    <View style={styles.row}>
      {DAYS_OF_WEEK.map((day) => {
        const selected = value.includes(day);
        return (
          <Pressable
            key={day}
            accessibilityRole="checkbox"
            accessibilityLabel={dayOfWeekLabels[day]}
            accessibilityState={{ checked: selected, disabled }}
            disabled={disabled}
            onPress={() => toggle(day)}
            style={({ pressed }) => [
              styles.day,
              selected && styles.selected,
              pressed && styles.pressed,
              disabled && styles.disabled,
            ]}
          >
            <Text variant="caption" color={selected ? 'primaryText' : 'textMuted'}>
              {dayOfWeekShortLabels[day]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: spacing.xs,
    },
    day: {
      flex: 1,
      minHeight: touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.md,
      backgroundColor: colors.control,
      borderWidth: StyleSheet.hairlineWidth * 2,
      borderColor: colors.controlBorder,
    },
    selected: {
      backgroundColor: colors.primarySoft,
      borderColor: colors.primary,
    },
    pressed: {
      backgroundColor: colors.controlPressed,
    },
    disabled: {
      opacity: opacity.disabled,
    },
  });

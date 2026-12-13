import { StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { IconButton, Text } from '@/components/ui';
import { opacity, spacing } from '@/theme';

export interface WeekNavigatorProps {
  /** Ex.: "30 nov – 6 dez". `null` enquanto a semana não carregou. */
  rangeLabel: string | null;
  /** Ex.: "Esta semana", "Semana passada", "Há 3 semanas". */
  caption: string;
  isCurrentWeek: boolean;
  canGoPrevious: boolean;
  /** Falso na semana atual: não se navega para o futuro. */
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

/** ‹ período da semana › — troca a semana do dashboard sem passar da atual. */
export function WeekNavigator({
  rangeLabel,
  caption,
  isCurrentWeek,
  canGoPrevious,
  canGoNext,
  onPrevious,
  onNext,
}: WeekNavigatorProps) {
  return (
    <View style={styles.row}>
      <IconButton
        icon={ChevronLeft}
        accessibilityLabel="Semana anterior"
        onPress={onPrevious}
        disabled={!canGoPrevious}
      />
      <View style={styles.texts} accessible accessibilityLiveRegion="polite">
        <Text variant="bodyStrong" align="center">
          {rangeLabel ?? '—'}
        </Text>
        <Text variant="caption" color={isCurrentWeek ? 'primaryText' : 'textMuted'} align="center">
          {caption}
        </Text>
      </View>
      <View style={!canGoNext && styles.hidden}>
        <IconButton
          icon={ChevronRight}
          accessibilityLabel="Próxima semana"
          onPress={onNext}
          disabled={!canGoNext}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  texts: {
    flex: 1,
    gap: spacing.xxs,
  },
  hidden: {
    opacity: opacity.disabled,
  },
});

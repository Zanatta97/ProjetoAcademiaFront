import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Play } from 'lucide-react-native';

import { Button, Card, Mono, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';
import { formatDuration } from '@/utils/format';

export interface InProgressCardProps {
  /** Ex.: "Treino em andamento", "Cardio em andamento". */
  label: string;
  /** Ex.: o nome da ficha. */
  title: string;
  /** Desde o início (calculado de `startedAt`). */
  elapsedSeconds: number;
  icon: ReactNode;
  onResume: () => void;
  testID?: string;
}

/** Card do Início para retomar um treino ou cardio que continua em andamento. */
export function InProgressCard({
  label,
  title,
  elapsedSeconds,
  icon,
  onResume,
  testID,
}: InProgressCardProps) {
  return (
    <Card style={styles.card} testID={testID}>
      <View style={styles.row}>
        {icon}
        <View style={styles.texts}>
          <Text variant="label" color="primary">
            {label}
          </Text>
          <Text variant="heading" numberOfLines={1}>
            {title}
          </Text>
        </View>
        <Mono
          variant="body"
          accessibilityLabel={`Tempo decorrido ${formatDuration(elapsedSeconds)}`}
        >
          {formatDuration(elapsedSeconds)}
        </Mono>
      </View>
      <Button
        label="Retomar"
        icon={<Play size={18} color={colors.textMain} />}
        accessibilityLabel={`Retomar: ${title}`}
        onPress={onResume}
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    borderColor: colors.primary,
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

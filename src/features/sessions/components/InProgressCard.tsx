import { StyleSheet, View } from 'react-native';
import { Play, type LucideIcon } from 'lucide-react-native';

import { Button, Card, IconBox, Mono, Text } from '@/components/ui';
import { spacing, useThemedStyles, type Palette } from '@/theme';
import { formatDuration } from '@/utils/format';

export interface InProgressCardProps {
  /** Ex.: "Treino em andamento", "Cardio em andamento". */
  label: string;
  /** Ex.: o nome da ficha. */
  title: string;
  /** Desde o início (calculado de `startedAt`). */
  elapsedSeconds: number;
  icon: LucideIcon;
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
  const styles = useThemedStyles(createStyles);

  return (
    <Card style={styles.card} testID={testID}>
      <View style={styles.row}>
        <IconBox icon={icon} />
        <View style={styles.texts}>
          <Text variant="label" color="primaryText">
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
        icon={Play}
        accessibilityLabel={`Retomar: ${title}`}
        onPress={onResume}
        fullWidth
      />
    </Card>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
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

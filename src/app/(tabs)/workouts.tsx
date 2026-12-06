import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Library } from 'lucide-react-native';

import { Button, Screen, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

export default function WorkoutsScreen() {
  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.title}>
          Treinos
        </Text>
        <Button
          label="Exercícios"
          variant="secondary"
          icon={<Library size={18} color={colors.textMain} />}
          onPress={() => router.push('/exercises')}
          accessibilityHint="Abre o catálogo de exercícios"
          style={styles.headerButton}
        />
      </View>
      <Text color="textMuted">Tela em construção.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  headerButton: {
    paddingHorizontal: spacing.lg,
  },
});

import type { ReactNode } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Dumbbell } from 'lucide-react-native';

import { Screen, Text } from '@/components/ui';
import { colors, gradientDirection, gradients, radius, spacing } from '@/theme';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  /** Formulário. */
  children: ReactNode;
  /** Link para a outra tela do fluxo (entrar ↔ criar conta). */
  footer: ReactNode;
}

const BRAND_SIZE = 48;

/** Moldura das telas de login e cadastro: marca, título, formulário e rodapé. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen scrollable edges={['top', 'bottom']} contentStyle={styles.content}>
        <View style={styles.header}>
          <LinearGradient
            colors={gradients.primary}
            start={gradientDirection.start}
            end={gradientDirection.end}
            style={styles.brand}
          >
            <Dumbbell size={24} color={colors.textMain} strokeWidth={2.25} />
          </LinearGradient>
          <View style={styles.titles}>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            <Text color="textMuted">{subtitle}</Text>
          </View>
        </View>

        <View style={styles.form}>{children}</View>

        <View style={styles.footer}>{footer}</View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    justifyContent: 'center',
    gap: spacing.xxl,
    paddingHorizontal: spacing.xl,
  },
  header: {
    gap: spacing.xl,
  },
  brand: {
    width: BRAND_SIZE,
    height: BRAND_SIZE,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    gap: spacing.xs,
  },
  form: {
    gap: spacing.lg,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
});

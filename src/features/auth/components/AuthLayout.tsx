import type { ReactNode } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';

import { Screen, Text } from '@/components/ui';
import { spacing } from '@/theme';

export interface AuthLayoutProps {
  title: string;
  subtitle: string;
  /** Formulário. */
  children: ReactNode;
  /** Link para a outra tela do fluxo (entrar ↔ criar conta). */
  footer: ReactNode;
}

const LOGO: ImageSourcePropType = require('../../../../assets/images/logo.png');
const LOGO_SIZE = 56;

/** Moldura das telas de login e cadastro: marca, título, formulário e rodapé. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen scrollable edges={['top', 'bottom']} contentStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.brand}>
            {/* Decorativo: o nome ao lado já identifica o app para o leitor de tela. */}
            <Image source={LOGO} style={styles.logo} resizeMode="contain" accessible={false} />
            <Text variant="heading">Fullset</Text>
          </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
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

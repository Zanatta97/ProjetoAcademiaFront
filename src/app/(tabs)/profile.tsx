import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LogOut } from 'lucide-react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useAuthStore } from '@/lib/auth/authStore';
import { colors, spacing } from '@/theme';

export default function ProfileScreen() {
  const email = useAuthStore((state) => state.email);
  const signOut = useAuthStore((state) => state.signOut);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      // Ao terminar, a guarda do _layout leva ao login; esta tela é desmontada.
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text variant="title">Perfil</Text>
        {email && <Text color="textMuted">{email}</Text>}
      </View>
      <Text color="textMuted">Tela em construção.</Text>
      <View style={styles.footer}>
        <Button
          label="Sair"
          variant="secondary"
          icon={<LogOut size={18} color={colors.textMain} />}
          onPress={() => void handleSignOut()}
          loading={signingOut}
          fullWidth
          accessibilityHint="Encerra a sessão neste aparelho"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: spacing.xs,
  },
  footer: {
    marginTop: 'auto',
  },
});

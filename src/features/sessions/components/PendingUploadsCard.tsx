import { Pressable, StyleSheet, View } from 'react-native';
import { CloudUpload } from 'lucide-react-native';

import { Button, Card, IconBox, Text } from '@/components/ui';
import { opacity, spacing, touchTarget } from '@/theme';
import { formatDateTime } from '@/utils/dates';

export interface PendingUploadItem {
  clientId: string;
  /** "Treino" ou "Cardio". */
  kindLabel: string;
  createdAt: string;
  /** Recusa da API; com ela, a entrada só é tentada de novo pelo botão. */
  error: string | null;
}

export interface PendingUploadsCardProps {
  items: readonly PendingUploadItem[];
  onSendNow: () => void;
  /** Apaga do aparelho um envio recusado (pede confirmação antes, na tela). */
  onDiscard: (clientId: string) => void;
  sending: boolean;
  /** Resultado do último "Enviar agora" (ex.: "Sem conexão. Tente de novo mais tarde."). */
  message?: string | null;
}

/** Treinos e cardios finalizados que ainda não chegaram à API. */
export function PendingUploadsCard({
  items,
  onSendNow,
  onDiscard,
  sending,
  message,
}: PendingUploadsCardProps) {
  const count = items.length;
  const failed = items.filter((item) => item.error !== null);

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <IconBox icon={CloudUpload} tone="muted" />
        <View style={styles.texts}>
          <Text variant="bodyStrong">
            {count === 1 ? '1 envio pendente' : `${count} envios pendentes`}
          </Text>
          <Text variant="caption" color="textMuted">
            Ficam salvos no aparelho e são enviados quando houver conexão.
          </Text>
        </View>
      </View>

      {failed.map((item) => (
        <View key={item.clientId} style={styles.failed}>
          <Text variant="caption" color="textMain" style={styles.texts}>
            {item.kindLabel} de {formatDateTime(item.createdAt)} recusado: {item.error}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Descartar ${item.kindLabel.toLowerCase()} de ${formatDateTime(item.createdAt)}`}
            onPress={() => onDiscard(item.clientId)}
            hitSlop={spacing.sm}
            style={({ pressed }) => [styles.discard, pressed && styles.pressed]}
          >
            <Text variant="caption" color="textMuted">
              Descartar
            </Text>
          </Pressable>
        </View>
      ))}

      {message ? (
        <Text variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          {message}
        </Text>
      ) : null}

      <Button
        label="Enviar agora"
        variant="secondary"
        onPress={onSendNow}
        loading={sending}
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  texts: {
    flex: 1,
    gap: spacing.xxs,
  },
  failed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    // Alinha com o texto do cabeçalho (caixa do ícone + espaço).
    paddingLeft: 40 + spacing.md,
  },
  discard: {
    minHeight: touchTarget,
    justifyContent: 'center',
  },
  pressed: {
    opacity: opacity.pressed,
  },
});

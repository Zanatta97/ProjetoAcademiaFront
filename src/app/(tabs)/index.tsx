import { useCallback, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dumbbell, HeartPulse } from 'lucide-react-native';

import { Button, Card, Screen, Text } from '@/components/ui';
import { elapsedSeconds } from '@/features/cardio/logic/elapsed';
import { useActiveCardioStore } from '@/features/cardio/store';
import { InProgressCard } from '@/features/sessions/components/InProgressCard';
import {
  PendingUploadsCard,
  type PendingUploadItem,
} from '@/features/sessions/components/PendingUploadsCard';
import { useActiveSessionStore } from '@/features/sessions/store';
import { useNow } from '@/hooks/useNow';
import {
  discardPendingUpload,
  pendingUploadKeys,
  syncPendingUploads,
  usePendingUploads,
  type ProcessResult,
} from '@/lib/sync/pendingQueue';
import { colors, spacing } from '@/theme';

const KIND_LABELS = { workout: 'Treino', cardio: 'Cardio' } as const;

/** Mensagem do "Enviar agora". */
function describeSyncResult(result: ProcessResult): string | null {
  if (result.skipped) {
    return null;
  }
  if (result.offline) {
    return 'Sem conexão. Os envios ficam guardados e saem quando a internet voltar.';
  }
  if (result.failed.length > 0) {
    return 'O servidor recusou parte dos envios. Veja o motivo acima.';
  }
  if (result.sent.length > 0) {
    return result.sent.length === 1
      ? '1 envio concluído.'
      : `${result.sent.length} envios concluídos.`;
  }
  return null;
}

/**
 * Início. Por enquanto: retomar o treino ou o cardio em andamento, envios pendentes e o atalho do cardio. O
 * dashboard semanal entra no topo desta tela na próxima entrega.
 */
export default function HomeScreen() {
  const queryClient = useQueryClient();
  const session = useActiveSessionStore((state) => state.session);
  const cardio = useActiveCardioStore((state) => state.cardio);
  const pending = usePendingUploads();
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const now = useNow(1000, session !== null || cardio !== null);

  useFocusEffect(
    useCallback(() => {
      void useActiveSessionStore.getState().hydrate();
      void useActiveCardioStore.getState().hydrate();
      void queryClient.invalidateQueries({ queryKey: pendingUploadKeys.all });
    }, [queryClient]),
  );

  const syncMutation = useMutation({
    mutationFn: () => syncPendingUploads({ retryFailed: true }),
    onSuccess: (result) => setSyncMessage(describeSyncResult(result)),
    onError: () => setSyncMessage('Não foi possível enviar agora. Tente de novo.'),
  });

  const items: PendingUploadItem[] = pending.entries.map((entry) => ({
    clientId: entry.clientId,
    kindLabel: KIND_LABELS[entry.kind],
    createdAt: entry.createdAt,
    error: entry.lastError,
  }));

  const confirmDiscard = (clientId: string) => {
    Alert.alert(
      'Descartar envio?',
      'Este registro recusado pelo servidor será apagado do aparelho e não poderá ser recuperado.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => void discardPendingUpload(clientId),
        },
      ],
    );
  };

  return (
    <Screen scrollable contentStyle={styles.content}>
      <Text variant="title" accessibilityRole="header">
        Início
      </Text>

      {session && (
        <InProgressCard
          testID="active-session-card"
          label="Treino em andamento"
          title={session.workout.name}
          elapsedSeconds={elapsedSeconds(session.startedAt, now)}
          icon={<Dumbbell size={24} color={colors.primary} />}
          onResume={() =>
            router.push({
              pathname: '/session/active',
              params: { workoutId: String(session.workoutId) },
            })
          }
        />
      )}

      {cardio && (
        <InProgressCard
          testID="active-cardio-card"
          label="Cardio em andamento"
          title="Cardio"
          elapsedSeconds={elapsedSeconds(cardio.startedAt, now)}
          icon={<HeartPulse size={24} color={colors.primary} />}
          onResume={() => router.push('/cardio')}
        />
      )}

      {pending.count > 0 && (
        <PendingUploadsCard
          items={items}
          onSendNow={() => {
            setSyncMessage(null);
            syncMutation.mutate();
          }}
          onDiscard={confirmDiscard}
          sending={syncMutation.isPending}
          message={syncMessage}
        />
      )}

      {!cardio && (
        <Button
          label="Iniciar cardio"
          variant="secondary"
          icon={<HeartPulse size={18} color={colors.textMain} />}
          onPress={() => router.push('/cardio')}
          fullWidth
        />
      )}

      {/* Espaço do dashboard semanal (próxima entrega). */}
      <Card style={styles.dashboard}>
        <Text variant="label" color="textMuted">
          Sua semana
        </Text>
        <Text color="textMuted">
          O resumo da semana (treinos, volume e cardio) aparece aqui em breve.
        </Text>
      </Card>
      <View style={styles.spacer} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  dashboard: {
    gap: spacing.xs,
  },
  spacer: {
    height: spacing.lg,
  },
});

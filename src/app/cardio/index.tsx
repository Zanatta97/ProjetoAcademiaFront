import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import {
  CircleCheck,
  CloudOff,
  HeartPulse,
  History,
  Play,
  Square,
  Trash2,
} from 'lucide-react-native';

import {
  Banner,
  Button,
  Card,
  ErrorState,
  LoadingState,
  Mono,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { elapsedSeconds, formatCardioDuration, formatClock } from '@/features/cardio/logic/elapsed';
import { finishCardioAndSync, useActiveCardioStore } from '@/features/cardio/store';
import { useNow } from '@/hooks/useNow';
import { colors, spacing } from '@/theme';
import { formatTime } from '@/utils/dates';

/**
 * Cardio em tela cheia: parado (Iniciar), rodando (cronômetro calculado de `startedAt`, Finalizar,
 * Descartar) e o resumo curto depois de finalizar. Tudo grava no aparelho; o envio vai pela fila.
 */
export default function CardioScreen() {
  const status = useActiveCardioStore((state) => state.status);
  const cardio = useActiveCardioStore((state) => state.cardio);
  const finished = useActiveCardioStore((state) => state.finished);
  const [busy, setBusy] = useState(false);
  const now = useNow(1000, cardio !== null);

  useEffect(() => {
    void useActiveCardioStore.getState().hydrate();
    // O resumo é desta visita: ao sair da tela, a próxima abre parada (pronta para iniciar).
    return () => useActiveCardioStore.getState().clearFinished();
  }, []);

  const store = useActiveCardioStore.getState();

  const leave = () => {
    store.clearFinished();
    router.replace('/');
  };

  const header = (
    <ScreenHeader
      title="Cardio"
      onBack={() => router.back()}
      right={
        <Button
          label="Histórico"
          variant="secondary"
          icon={<History size={16} color={colors.textMain} />}
          accessibilityLabel="Histórico de cardio"
          onPress={() => router.push('/cardio/history')}
          style={styles.headerButton}
        />
      }
    />
  );

  if (status === 'idle' || status === 'loading') {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <LoadingState message="Abrindo o cardio" />
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <ErrorState
          title="Não foi possível abrir o cardio"
          message="Os dados do aparelho não puderam ser lidos. Tente de novo."
          onRetry={() => void store.hydrate()}
        />
      </Screen>
    );
  }

  // Resumo curto do cardio que acabou de ser finalizado.
  if (!cardio && finished) {
    const duration = elapsedSeconds(finished.payload.startedAt, finished.payload.finishedAt);
    const { upload } = finished;

    return (
      <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
        {header}
        <View style={styles.center}>
          <CircleCheck size={40} color={colors.success} />
          <Text variant="label" color="textMuted">
            Cardio finalizado
          </Text>
          <Mono variant="display" accessibilityLabel={`Duração ${formatCardioDuration(duration)}`}>
            {formatClock(duration)}
          </Mono>
        </View>

        {upload.status === 'sending' && (
          <Text color="textMuted" align="center">
            Enviando…
          </Text>
        )}
        {upload.status === 'synced' && (
          <Card style={styles.status}>
            <CircleCheck size={20} color={colors.success} />
            <Text style={styles.flex}>Sincronizado.</Text>
          </Card>
        )}
        {upload.status === 'pending' && (
          <Card style={styles.status}>
            <CloudOff size={20} color={colors.textMuted} />
            <Text color="textMuted" style={styles.flex}>
              Pendente: salvo no aparelho, vai para o servidor quando houver conexão.
            </Text>
          </Card>
        )}
        {upload.status === 'rejected' && (
          <Banner
            message={`O servidor recusou o cardio: ${upload.error} Ele continua salvo no aparelho; veja os envios pendentes no Início.`}
          />
        )}

        <Button label="Voltar ao início" onPress={leave} fullWidth />
      </Screen>
    );
  }

  if (!cardio) {
    const start = async () => {
      setBusy(true);
      await store.start();
      setBusy(false);
    };

    return (
      <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
        {header}
        <View style={styles.center}>
          <HeartPulse size={40} color={colors.textMuted} strokeWidth={1.75} />
          <Mono variant="display" color="textMuted">
            {formatClock(0)}
          </Mono>
          <Text color="textMuted" align="center">
            O tempo continua contando com o app em segundo plano ou fechado.
          </Text>
        </View>
        <Button
          label="Iniciar"
          icon={<Play size={18} color={colors.textMain} />}
          accessibilityLabel="Iniciar cardio"
          onPress={() => void start()}
          loading={busy}
          fullWidth
        />
      </Screen>
    );
  }

  const elapsed = elapsedSeconds(cardio.startedAt, now);

  const finish = async () => {
    setBusy(true);
    const outcome = await finishCardioAndSync();
    setBusy(false);
    if (!outcome.ok) {
      Alert.alert('Não foi possível finalizar', outcome.errors.join('\n'));
    }
  };

  const confirmFinish = () => {
    Alert.alert('Finalizar cardio?', `Duração: ${formatCardioDuration(elapsed)}.`, [
      { text: 'Continuar', style: 'cancel' },
      { text: 'Finalizar', style: 'destructive', onPress: () => void finish() },
    ]);
  };

  const confirmDiscard = () => {
    Alert.alert('Descartar cardio?', 'O tempo registrado será apagado e nada será enviado.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => void store.discard().then(() => router.replace('/')),
      },
    ]);
  };

  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.content}>
      {header}
      <View style={styles.center}>
        <Text variant="label" color="primary">
          Cardio em andamento
        </Text>
        <Mono
          variant="display"
          accessibilityRole="timer"
          accessibilityLabel={`Tempo decorrido ${formatCardioDuration(elapsed)}`}
        >
          {formatClock(elapsed)}
        </Mono>
        <Text color="textMuted">Começou às {formatTime(cardio.startedAt)}</Text>
      </View>
      <View style={styles.actions}>
        <Button
          label="Finalizar"
          variant="danger"
          icon={<Square size={16} color={colors.textMain} />}
          accessibilityLabel="Finalizar cardio"
          onPress={confirmFinish}
          loading={busy}
          fullWidth
        />
        <Button
          label="Descartar"
          variant="secondary"
          icon={<Trash2 size={16} color={colors.textMain} />}
          accessibilityLabel="Descartar cardio"
          onPress={confirmDiscard}
          disabled={busy}
          fullWidth
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
  },
  headerButton: {
    paddingHorizontal: spacing.lg,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  actions: {
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
});

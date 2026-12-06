import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { CircleCheck, CloudOff, Trophy } from 'lucide-react-native';

import { Banner, Button, Card, EmptyState, Mono, Screen, Text } from '@/components/ui';
import { PersonalRecordCard } from '@/features/sessions/components/PersonalRecordCard';
import { summarizeSession } from '@/features/sessions/logic/summary';
import { useActiveSessionStore } from '@/features/sessions/store';
import { colors, spacing } from '@/theme';
import { formatDuration, formatWeight } from '@/utils/format';

interface StatProps {
  label: string;
  value: string;
}

function Stat({ label, value }: StatProps) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text variant="label" color="textMuted">
        {label}
      </Text>
      <Mono variant="large" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Mono>
    </View>
  );
}

/** Resumo do treino recém-finalizado: duração, volume, séries e recordes pessoais. */
export default function SessionSummaryScreen() {
  const finished = useActiveSessionStore((state) => state.finished);

  const close = () => {
    useActiveSessionStore.getState().clearFinished();
    router.replace('/');
  };

  if (!finished) {
    return (
      <Screen edges={['top', 'bottom']}>
        <EmptyState
          title="Nenhum treino finalizado agora"
          message="O histórico dos treinos fica na aba Progresso."
          actionLabel="Ir para o início"
          onAction={() => router.replace('/')}
        />
      </Screen>
    );
  }

  const { upload } = finished;
  const response = upload.status === 'synced' ? upload.response : null;
  const summary = summarizeSession(finished.payload, response, finished.exerciseNames);

  return (
    <Screen scrollable edges={['top', 'bottom']} contentStyle={styles.content}>
      <View style={styles.hero}>
        <CircleCheck size={40} color={colors.success} />
        <Text variant="label" color="textMuted">
          Treino finalizado
        </Text>
        <Text variant="title" align="center" accessibilityRole="header">
          {finished.workoutName}
        </Text>
      </View>

      <Card style={styles.stats}>
        <Stat label="Duração" value={formatDuration(summary.durationSeconds)} />
        <Stat label="Volume" value={formatWeight(summary.volumeKg)} />
        <Stat label="Séries" value={String(summary.setCount)} />
      </Card>

      {upload.status === 'sending' && (
        <Text color="textMuted" align="center">
          Enviando o treino…
        </Text>
      )}

      {upload.status === 'synced' &&
        (summary.records && summary.records.length > 0 ? (
          <PersonalRecordCard records={summary.records} />
        ) : (
          <Card style={styles.noRecord}>
            <Trophy size={20} color={colors.textMuted} />
            <Text color="textMuted" style={styles.flex}>
              Nenhum recorde pessoal neste treino.
            </Text>
          </Card>
        ))}

      {upload.status === 'pending' && (
        <Card style={styles.noRecord}>
          <CloudOff size={20} color={colors.textMuted} />
          <Text color="textMuted" style={styles.flex}>
            Treino salvo no aparelho. Os recordes aparecem quando ele for sincronizado.
          </Text>
        </Card>
      )}

      {upload.status === 'rejected' && (
        <Banner
          message={`O servidor recusou o treino: ${upload.error} Ele continua salvo no aparelho; veja os envios pendentes no Início.`}
        />
      )}

      <Button label="Concluir" onPress={close} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
    justifyContent: 'center',
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  stats: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  noRecord: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flex: {
    flex: 1,
  },
});

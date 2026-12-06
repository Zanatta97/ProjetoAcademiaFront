import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ChartLine, HeartPulse, History, Scale } from 'lucide-react-native';

import { Banner, Card, EmptyState, ErrorState, LoadingState, Screen, Text } from '@/components/ui';
import { useAllExercisesQuery } from '@/features/exercises/queries';
import { ExerciseProgressRow } from '@/features/progress/components/ExerciseProgressRow';
import { PeriodSelector } from '@/features/progress/components/PeriodSelector';
import { ProgressShortcut } from '@/features/progress/components/ProgressShortcut';
import { summarizeExercisesProgress } from '@/features/progress/logic/exerciseList';
import { DEFAULT_PERIOD, type PeriodId } from '@/features/progress/logic/periods';
import { useExercisesProgressQuery } from '@/features/progress/queries';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { colors, spacing } from '@/theme';

const ICON_SIZE = 22;

/** Progresso: atalhos (histórico de treinos, peso e IMC, cardio) e a evolução por exercício. */
export default function ProgressScreen() {
  const [period, setPeriod] = useState<PeriodId>(DEFAULT_PERIOD);
  const progressQuery = useExercisesProgressQuery(period);
  const catalogQuery = useAllExercisesQuery();

  const items = progressQuery.data
    ? summarizeExercisesProgress(progressQuery.data.data, catalogQuery.data?.data ?? [])
    : [];
  const offlineNotice = getOfflineNotice(progressQuery.data);

  const openExercise = (exerciseId: number, name: string) =>
    router.push({
      pathname: '/progress/exercise/[id]',
      params: { id: String(exerciseId), name, period },
    });

  const renderExercises = () => {
    if (progressQuery.isPending) {
      return <LoadingState message="Carregando o progresso" />;
    }
    if (!progressQuery.data) {
      return (
        <ErrorState
          title="Não foi possível carregar o progresso"
          message={getErrorMessage(progressQuery.error)}
          onRetry={() => void progressQuery.refetch()}
          retrying={progressQuery.isFetching}
        />
      );
    }
    if (items.length === 0) {
      return (
        <EmptyState
          icon={<ChartLine size={32} color={colors.textMuted} strokeWidth={1.75} />}
          title="Nenhum exercício no período"
          message="Os exercícios aparecem aqui depois do primeiro treino enviado. Tente um período maior."
        />
      );
    }
    return (
      <View>
        {items.map((item) => {
          const exerciseId = item.exerciseId;
          return (
            <ExerciseProgressRow
              key={item.exerciseName}
              item={item}
              onPress={
                exerciseId !== null ? () => openExercise(exerciseId, item.exerciseName) : undefined
              }
            />
          );
        })}
      </View>
    );
  };

  return (
    <Screen
      scrollable
      contentStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={progressQuery.isRefetching}
          onRefresh={() => {
            void progressQuery.refetch();
            void catalogQuery.refetch();
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.card}
        />
      }
    >
      <Text variant="title" accessibilityRole="header">
        Progresso
      </Text>

      <Card style={styles.shortcuts}>
        <ProgressShortcut
          icon={<History size={ICON_SIZE} color={colors.primary} />}
          title="Histórico de treinos"
          description="Treinos enviados, com as séries e os recordes"
          onPress={() => router.push('/progress/sessions')}
        />
        <View style={styles.divider} />
        <ProgressShortcut
          icon={<Scale size={ICON_SIZE} color={colors.primary} />}
          title="Peso e IMC"
          description="Registrar o peso e ver a evolução"
          onPress={() => router.push('/weight')}
        />
        <View style={styles.divider} />
        <ProgressShortcut
          icon={<HeartPulse size={ICON_SIZE} color={colors.primary} />}
          title="Cardio"
          description="Histórico dos cardios"
          onPress={() => router.push('/cardio/history')}
        />
      </Card>

      <View style={styles.section}>
        <Text variant="label" color="textMuted" accessibilityRole="header">
          Exercícios
        </Text>
        <PeriodSelector value={period} onChange={setPeriod} />
        {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
        {progressQuery.isError && progressQuery.data && (
          <Banner message={getErrorMessage(progressQuery.error)} />
        )}
        {renderExercises()}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
  },
  shortcuts: {
    paddingVertical: spacing.xs,
  },
  divider: {
    height: StyleSheet.hairlineWidth * 2,
    backgroundColor: colors.border,
  },
  section: {
    gap: spacing.md,
  },
});

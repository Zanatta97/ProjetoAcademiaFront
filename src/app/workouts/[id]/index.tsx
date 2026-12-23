import { RefreshControl, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Archive, ArchiveRestore, Pencil, Play } from 'lucide-react-native';

import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { usePrefetchLastPerformance } from '@/features/sessions/lastPerformance';
import { DayPills } from '@/features/workouts/components/DayPills';
import { WorkoutExerciseDetail } from '@/features/workouts/components/WorkoutExerciseDetail';
import { getDayOfWeek, parseDaysOfWeek } from '@/features/workouts/logic/daysOfWeek';
import { describeWorkoutSize } from '@/features/workouts/logic/plannedSets';
import {
  useSetWorkoutArchivedMutation,
  useWorkoutArchivedState,
  useWorkoutQuery,
} from '@/features/workouts/queries';
import { dialog } from '@/lib/dialog/dialog';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { spacing, useColors } from '@/theme';

export default function WorkoutDetailScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const workoutId = Number(id);
  const validId = Number.isSafeInteger(workoutId) && workoutId > 0;

  const workoutQuery = useWorkoutQuery(workoutId);
  const archived = useWorkoutArchivedState(workoutId);
  const archiveMutation = useSetWorkoutArchivedMutation(workoutId);
  const workout = workoutQuery.data?.data;
  // As dicas da última execução ficam gravadas no aparelho, como a ficha, para o treino offline.
  usePrefetchLastPerformance([workoutId]);

  const editButton = workout ? (
    <Button
      label="Editar"
      variant="secondary"
      icon={Pencil}
      accessibilityLabel="Editar ficha"
      onPress={() =>
        router.push({ pathname: '/workouts/[id]/edit', params: { id: String(workout.id) } })
      }
      style={styles.headerButton}
    />
  ) : undefined;

  const header = (
    <ScreenHeader
      title={workout?.name ?? 'Ficha'}
      onBack={() => router.back()}
      right={editButton}
    />
  );

  if (!validId) {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <EmptyState
          title="Ficha não encontrada"
          message="O endereço aberto não corresponde a uma ficha."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (workoutQuery.isPending) {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <LoadingState message="Carregando a ficha" />
      </Screen>
    );
  }

  if (workoutQuery.isError || !workout) {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <ErrorState
          title="Não foi possível carregar a ficha"
          message={getErrorMessage(workoutQuery.error)}
          onRetry={() => void workoutQuery.refetch()}
          retrying={workoutQuery.isFetching}
        />
      </Screen>
    );
  }

  const offlineNotice = getOfflineNotice(workoutQuery.data);
  const days = parseDaysOfWeek(workout.daysOfWeek);
  const exercises = [...workout.exercises].sort((a, b) => a.order - b.order);

  const toggleArchived = async () => {
    const archiving = !archived;
    const confirmed = await dialog.confirm({
      title: archiving ? 'Arquivar ficha?' : 'Desarquivar ficha?',
      message: archiving
        ? 'Ela sai da lista e do planejamento da semana. Os treinos já feitos continuam no histórico.'
        : 'Ela volta para a lista e para o planejamento da semana.',
      confirmLabel: archiving ? 'Arquivar' : 'Desarquivar',
      destructive: archiving,
      icon: archiving ? Archive : ArchiveRestore,
    });
    if (confirmed) {
      archiveMutation.mutate(archiving);
    }
  };

  return (
    <Screen
      scrollable
      edges={['top', 'bottom']}
      contentStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={workoutQuery.isRefetching}
          onRefresh={() => void workoutQuery.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.elevated}
        />
      }
    >
      {header}
      {offlineNotice && <Banner tone="offline" message={offlineNotice} />}

      <View style={styles.summary}>
        {archived && <Badge label="Arquivada" />}
        <DayPills days={days} highlight={getDayOfWeek(new Date())} />
        <Text variant="caption" color="textMuted">
          {describeWorkoutSize(exercises)}
        </Text>
      </View>

      {!archived && exercises.length > 0 && (
        <Button
          label="Iniciar treino"
          icon={Play}
          onPress={() =>
            router.push({ pathname: '/session/active', params: { workoutId: String(workout.id) } })
          }
          fullWidth
        />
      )}

      {workout.observations && (
        <Card style={styles.observations}>
          <Text variant="label" color="textMuted">
            Observações
          </Text>
          <Text>{workout.observations}</Text>
        </Card>
      )}

      <Text variant="heading" accessibilityRole="header">
        Exercícios
      </Text>
      {exercises.length === 0 ? (
        <Text color="textMuted">Esta ficha ainda não tem exercícios.</Text>
      ) : (
        exercises.map((exercise, index) => (
          <WorkoutExerciseDetail key={exercise.id} exercise={exercise} position={index + 1} />
        ))
      )}

      {archiveMutation.isError && <Banner message={getErrorMessage(archiveMutation.error)} />}
      <Button
        label={archived ? 'Desarquivar' : 'Arquivar'}
        variant="secondary"
        icon={archived ? ArchiveRestore : Archive}
        onPress={() => void toggleArchived()}
        loading={archiveMutation.isPending}
        // Sem a lista de ativas não dá para saber o estado atual.
        disabled={archived === undefined}
        fullWidth
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  headerButton: {
    paddingHorizontal: spacing.lg,
  },
  summary: {
    gap: spacing.sm,
  },
  observations: {
    gap: spacing.xs,
  },
});

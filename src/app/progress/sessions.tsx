import { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Dumbbell } from 'lucide-react-native';

import {
  Banner,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { useAllExercisesQuery } from '@/features/exercises/queries';
import { SessionHistoryItem } from '@/features/progress/components/SessionHistoryItem';
import {
  countPersonalRecords,
  groupSetsByExercise,
} from '@/features/progress/logic/sessionHistory';
import { useWorkoutSessionsQuery } from '@/features/progress/queries';
import type { WorkoutSessionResponse } from '@/features/sessions/types';
import { useWorkoutsQuery } from '@/features/workouts/queries';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { colors, spacing } from '@/theme';

/**
 * Histórico de treinos paginado ("Carregar mais"). Nome da ficha pelo cache das fichas (inclusive
 * arquivadas) e nome do exercício pelo catálogo, porque a resposta só traz os ids. Treinos ainda na
 * fila não aparecem.
 */
export default function SessionsHistoryScreen() {
  const sessionsQuery = useWorkoutSessionsQuery();
  const workoutsQuery = useWorkoutsQuery({ includeArchived: true });
  const catalogQuery = useAllExercisesQuery();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());

  const sessions = sessionsQuery.data?.pages.flatMap((page) => page.data.items) ?? [];
  const offlineNotice = getOfflineNotice(sessionsQuery.data?.pages.find((page) => page.fromCache));

  const workoutNames = new Map(
    (workoutsQuery.data?.data ?? []).map((workout) => [workout.id, workout.name]),
  );
  const exerciseNames = new Map(
    (catalogQuery.data?.data ?? []).map((exercise) => [exercise.id, exercise.name]),
  );

  const toggle = (clientId: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(clientId)) {
        next.delete(clientId);
      } else {
        next.add(clientId);
      }
      return next;
    });

  const renderEmpty = () => {
    if (sessionsQuery.isPending) {
      return <LoadingState message="Carregando o histórico" />;
    }
    if (sessionsQuery.isError) {
      return (
        <ErrorState
          title="Não foi possível carregar o histórico"
          message={getErrorMessage(sessionsQuery.error)}
          onRetry={() => void sessionsQuery.refetch()}
          retrying={sessionsQuery.isFetching}
        />
      );
    }
    return (
      <EmptyState
        icon={<Dumbbell size={32} color={colors.textMuted} strokeWidth={1.75} />}
        title="Nenhum treino registrado"
        message="Os treinos finalizados aparecem aqui depois de enviados."
        actionLabel="Voltar"
        onAction={() => router.back()}
      />
    );
  };

  const renderItem = ({ item }: { item: WorkoutSessionResponse }) => {
    const isExpanded = expanded.has(item.clientId);
    return (
      <SessionHistoryItem
        session={item}
        workoutName={workoutNames.get(item.workoutId) ?? 'Treino'}
        recordCount={countPersonalRecords(item.sets)}
        expanded={isExpanded}
        groups={isExpanded ? groupSetsByExercise(item.sets, exerciseNames) : []}
        onToggle={() => toggle(item.clientId)}
      />
    );
  };

  return (
    <Screen edges={['top', 'bottom']} padded={false}>
      <View style={styles.header}>
        <ScreenHeader title="Histórico de treinos" onBack={() => router.back()} />
      </View>
      <FlatList<WorkoutSessionResponse>
        data={sessions}
        keyExtractor={(item) => item.clientId}
        renderItem={renderItem}
        extraData={expanded}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={sessionsQuery.isRefetching && !sessionsQuery.isFetchingNextPage}
            onRefresh={() => {
              void sessionsQuery.refetch();
              void workoutsQuery.refetch();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.card}
          />
        }
        ListHeaderComponent={
          offlineNotice ? <Banner tone="offline" message={offlineNotice} /> : undefined
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          sessionsQuery.hasNextPage ? (
            <View style={styles.footer}>
              {sessionsQuery.isFetchNextPageError && (
                <Banner message={getErrorMessage(sessionsQuery.error)} />
              )}
              <Button
                label="Carregar mais"
                variant="secondary"
                onPress={() => void sessionsQuery.fetchNextPage()}
                loading={sessionsQuery.isFetchingNextPage}
                fullWidth
              />
            </View>
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.lg,
  },
});

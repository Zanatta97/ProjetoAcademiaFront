import { useState } from 'react';
import { RefreshControl, StyleSheet, Switch, View } from 'react-native';
import { router } from 'expo-router';
import { Dumbbell, Library, Plus } from 'lucide-react-native';

import {
  Banner,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  Text,
} from '@/components/ui';
import { usePrefetchLastPerformance } from '@/features/sessions/lastPerformance';
import { WorkoutCard } from '@/features/workouts/components/WorkoutCard';
import { getDayOfWeek, isPlannedFor } from '@/features/workouts/logic/daysOfWeek';
import { describeWorkoutSize } from '@/features/workouts/logic/plannedSets';
import { useWorkoutDetailsQueries, useWorkoutsQuery } from '@/features/workouts/queries';
import type { WorkoutSummaryResponse } from '@/features/workouts/types';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { spacing, useColors } from '@/theme';

const openWorkout = (id: number) =>
  router.push({ pathname: '/workouts/[id]', params: { id: String(id) } });

const startWorkout = (id: number) =>
  router.push({ pathname: '/session/active', params: { workoutId: String(id) } });

export default function WorkoutsScreen() {
  const colors = useColors();
  const [showArchived, setShowArchived] = useState(false);

  const activeQuery = useWorkoutsQuery();
  const allQuery = useWorkoutsQuery({ includeArchived: true, enabled: showArchived });

  const active = activeQuery.data?.data ?? [];
  const activeIds = new Set(active.map((workout) => workout.id));
  // O resumo da API não diz quem está arquivada: é quem vem só com `includeArchived`.
  const archived = showArchived
    ? (allQuery.data?.data ?? []).filter((workout) => !activeIds.has(workout.id))
    : [];

  // O resumo também não traz o tamanho da ficha. O detalhe de cada uma resolve isso e ainda fica
  // gravado no aparelho para o treino offline.
  const detailQueries = useWorkoutDetailsQueries([...activeIds]);
  // Idem para as dicas da última execução.
  usePrefetchLastPerformance([...activeIds]);
  const sizes = new Map<number, string>();
  for (const query of detailQueries) {
    const detail = query.data?.data;
    if (detail) {
      sizes.set(detail.id, describeWorkoutSize(detail.exercises));
    }
  }

  const now = new Date();
  const today = getDayOfWeek(now);
  const plannedToday = active.filter((workout) => isPlannedFor(workout.daysOfWeek, now));
  const others = active.filter((workout) => !isPlannedFor(workout.daysOfWeek, now));

  const offlineNotice = getOfflineNotice(activeQuery.data) ?? getOfflineNotice(allQuery.data);
  const refreshing = activeQuery.isRefetching || allQuery.isRefetching;
  const refresh = () => {
    void activeQuery.refetch();
    if (showArchived) {
      void allQuery.refetch();
    }
  };

  const renderCard = (workout: WorkoutSummaryResponse, isArchived = false) => (
    <WorkoutCard
      key={workout.id}
      workout={workout}
      size={sizes.get(workout.id) ?? null}
      today={today}
      archived={isArchived}
      onPress={() => openWorkout(workout.id)}
      onStart={isArchived ? undefined : () => startWorkout(workout.id)}
    />
  );

  const renderContent = () => {
    if (activeQuery.isPending) {
      return <LoadingState message="Carregando as fichas" />;
    }
    if (activeQuery.isError) {
      return (
        <ErrorState
          title="Não foi possível carregar as fichas"
          message={getErrorMessage(activeQuery.error)}
          onRetry={() => void activeQuery.refetch()}
          retrying={activeQuery.isFetching}
        />
      );
    }
    if (active.length === 0 && archived.length === 0) {
      return (
        <EmptyState
          icon={Dumbbell}
          title={showArchived ? 'Nenhuma ficha' : 'Nenhuma ficha ainda'}
          message="Monte a ficha com os exercícios, o descanso e as séries de cada um."
          actionLabel="Criar primeira ficha"
          onAction={() => router.push('/workouts/new')}
        />
      );
    }

    return (
      <View style={styles.sections}>
        <Button
          label="Nova ficha"
          icon={Plus}
          onPress={() => router.push('/workouts/new')}
          fullWidth
        />
        {plannedToday.length > 0 && (
          <View style={styles.section}>
            <Text variant="label" color="textMuted" accessibilityRole="header">
              Para hoje
            </Text>
            {plannedToday.map((workout) => renderCard(workout))}
          </View>
        )}
        {others.length > 0 && (
          <View style={styles.section}>
            <Text variant="label" color="textMuted" accessibilityRole="header">
              {plannedToday.length > 0 ? 'Outras fichas' : 'Fichas'}
            </Text>
            {others.map((workout) => renderCard(workout))}
          </View>
        )}
        {showArchived && allQuery.isPending && <LoadingState message="Carregando as arquivadas" />}
        {showArchived && allQuery.isError && <Banner message={getErrorMessage(allQuery.error)} />}
        {archived.length > 0 && (
          <View style={styles.section}>
            <Text variant="label" color="textMuted" accessibilityRole="header">
              Arquivadas
            </Text>
            {archived.map((workout) => renderCard(workout, true))}
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen
      scrollable
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.elevated}
        />
      }
    >
      <View style={styles.header}>
        <Text variant="title" accessibilityRole="header" style={styles.title}>
          Treinos
        </Text>
        <Button
          label="Exercícios"
          variant="secondary"
          icon={Library}
          onPress={() => router.push('/exercises')}
          accessibilityHint="Abre o catálogo de exercícios"
          style={styles.headerButton}
        />
      </View>
      <View style={styles.toggle}>
        <Text color="textMuted" style={styles.toggleLabel}>
          Mostrar arquivadas
        </Text>
        <Switch
          accessibilityLabel="Mostrar arquivadas"
          value={showArchived}
          onValueChange={setShowArchived}
          trackColor={{ false: colors.track, true: colors.primary }}
          thumbColor={colors.switchThumb}
        />
      </View>
      {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
      {renderContent()}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  title: {
    flex: 1,
  },
  headerButton: {
    paddingHorizontal: spacing.lg,
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  toggleLabel: {
    flex: 1,
  },
  sections: {
    gap: spacing.xl,
  },
  section: {
    gap: spacing.md,
  },
});

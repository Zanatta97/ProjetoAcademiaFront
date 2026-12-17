import { useCallback, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Dumbbell, HeartPulse, Trash2 } from 'lucide-react-native';

import { Banner, Button, ErrorState, LoadingState, Screen, Text } from '@/components/ui';
import { elapsedSeconds } from '@/features/cardio/logic/elapsed';
import { useActiveCardioStore } from '@/features/cardio/store';
import { DailyVolumeChart } from '@/features/dashboard/components/DailyVolumeChart';
import { WeekDaysStrip } from '@/features/dashboard/components/WeekDaysStrip';
import { WeekNavigator } from '@/features/dashboard/components/WeekNavigator';
import { WeekSummaryCard } from '@/features/dashboard/components/WeekSummaryCard';
import { buildWeekDays, volumeByDay, workoutsPlannedFor } from '@/features/dashboard/logic/days';
import {
  addDays,
  dayOfWeekOf,
  describeWeekOffset,
  formatWeekRange,
  greetingFor,
  nextWeekStart,
  todayInTimeZone,
  weeksBetween,
} from '@/features/dashboard/logic/week';
import { useWeeklyDashboardQuery } from '@/features/dashboard/queries';
import type { WeeklyDashboardResponse } from '@/features/dashboard/types';
import { useProfileQuery } from '@/features/profile/queries';
import { InProgressCard } from '@/features/sessions/components/InProgressCard';
import {
  PendingUploadsCard,
  type PendingUploadItem,
} from '@/features/sessions/components/PendingUploadsCard';
import { useActiveSessionStore } from '@/features/sessions/store';
import { WorkoutCard } from '@/features/workouts/components/WorkoutCard';
import { useNow } from '@/hooks/useNow';
import { dialog } from '@/lib/dialog/dialog';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import {
  discardPendingUpload,
  pendingUploadKeys,
  syncPendingUploads,
  usePendingUploads,
  type ProcessResult,
} from '@/lib/sync/pendingQueue';
import { spacing, useColors } from '@/theme';
import { getDeviceTimeZone } from '@/utils/dates';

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

const openWorkout = (id: number) =>
  router.push({ pathname: '/workouts/[id]', params: { id: String(id) } });

const startWorkout = (id: number) =>
  router.push({ pathname: '/session/active', params: { workoutId: String(id) } });

/**
 * Início: retomar o treino ou o cardio em andamento, envios pendentes e o atalho do cardio no topo;
 * abaixo, o dashboard da semana (navegável para trás, sem passar da atual) e o treino de hoje.
 */
export default function HomeScreen() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const session = useActiveSessionStore((state) => state.session);
  const cardio = useActiveCardioStore((state) => state.cardio);
  const pending = usePendingUploads();
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const now = useNow(1000, session !== null || cardio !== null);

  /** Segunda da semana mostrada; `null` é a semana atual. */
  const [weekStart, setWeekStart] = useState<string | null>(null);
  const weekQuery = useWeeklyDashboardQuery(weekStart);
  // A semana atual define o limite do "›". Com `weekStart` nulo é a mesma consulta (mesma chave).
  const currentWeekQuery = useWeeklyDashboardQuery(null);
  const currentWeekStart = currentWeekQuery.data?.data.weekStart;
  // Só o nome da saudação: carregando ou com erro, a saudação sai sem nome (sem estado próprio).
  const profileQuery = useProfileQuery();
  const userName = profileQuery.data?.data.name ?? null;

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

  const confirmDiscard = async (clientId: string) => {
    const confirmed = await dialog.confirm({
      title: 'Descartar envio?',
      message:
        'Este registro recusado pelo servidor será apagado do aparelho e não poderá ser recuperado.',
      confirmLabel: 'Descartar',
      destructive: true,
      icon: Trash2,
    });
    if (confirmed) {
      void discardPendingUpload(clientId);
    }
  };

  const dashboard = weekQuery.data?.data;
  const shownWeekStart = weekStart ?? dashboard?.weekStart ?? null;
  const isCurrentWeek = weekStart === null;

  const goPrevious = () => {
    if (shownWeekStart) {
      setWeekStart(addDays(shownWeekStart, -7));
    }
  };
  const goNext = () => {
    if (weekStart) {
      setWeekStart(nextWeekStart(weekStart, currentWeekStart));
    }
  };

  const rangeLabel = dashboard
    ? formatWeekRange(dashboard.weekStart, dashboard.weekEnd)
    : weekStart
      ? formatWeekRange(weekStart, addDays(weekStart, 6))
      : null;
  const weekCaption =
    weekStart === null
      ? describeWeekOffset(0)
      : currentWeekStart
        ? describeWeekOffset(weeksBetween(weekStart, currentWeekStart))
        : 'Semana anterior';

  const offlineNotice = getOfflineNotice(weekQuery.data);

  const renderDashboard = () => {
    if (weekQuery.isPending) {
      return <LoadingState message="Carregando a semana" />;
    }
    if (!dashboard) {
      return (
        <ErrorState
          title="Não foi possível carregar a semana"
          message={getErrorMessage(weekQuery.error)}
          onRetry={() => void weekQuery.refetch()}
          retrying={weekQuery.isFetching}
        />
      );
    }
    return (
      <WeekDashboard
        dashboard={dashboard}
        isCurrentWeek={isCurrentWeek}
        refreshError={weekQuery.isError ? getErrorMessage(weekQuery.error) : null}
      />
    );
  };

  return (
    <Screen
      scrollable
      contentStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={weekQuery.isRefetching}
          onRefresh={() => void weekQuery.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.elevated}
        />
      }
    >
      <Text variant="title" accessibilityRole="header">
        {greetingFor(new Date().getHours(), userName)}
      </Text>

      {session && (
        <InProgressCard
          testID="active-session-card"
          label="Treino em andamento"
          title={session.workout.name}
          elapsedSeconds={elapsedSeconds(session.startedAt, now)}
          icon={Dumbbell}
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
          icon={HeartPulse}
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
          onDiscard={(clientId) => void confirmDiscard(clientId)}
          sending={syncMutation.isPending}
          message={syncMessage}
        />
      )}

      {!cardio && (
        <Button
          label="Iniciar cardio"
          variant="secondary"
          icon={HeartPulse}
          onPress={() => router.push('/cardio')}
          fullWidth
        />
      )}

      <WeekNavigator
        rangeLabel={rangeLabel}
        caption={weekCaption}
        isCurrentWeek={isCurrentWeek}
        canGoPrevious={shownWeekStart !== null}
        canGoNext={!isCurrentWeek}
        onPrevious={goPrevious}
        onNext={goNext}
      />
      {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
      {renderDashboard()}
      <View style={styles.spacer} />
    </Screen>
  );
}

interface WeekDashboardProps {
  dashboard: WeeklyDashboardResponse;
  isCurrentWeek: boolean;
  /** Erro da última recarga, com a semana já na tela. */
  refreshError: string | null;
}

/** O dashboard de uma semana já carregada. */
function WeekDashboard({ dashboard, isCurrentWeek, refreshError }: WeekDashboardProps) {
  const today = todayInTimeZone(dashboard.timeZone || getDeviceTimeZone());
  const days = buildWeekDays(dashboard.days, today);
  const plannedToday = isCurrentWeek
    ? workoutsPlannedFor(dashboard.days, dashboard.weeklyWorkouts, today)
    : [];

  return (
    <View style={styles.dashboard}>
      {refreshError && <Banner message={refreshError} />}
      <WeekSummaryCard
        workoutsCompleted={dashboard.workouts.completed}
        workoutsPlanned={dashboard.workouts.planned}
        volumeKg={dashboard.weekTotalVolumeKg}
        previousVolumeKg={dashboard.previousWeekTotalVolumeKg}
        cardioMinutes={dashboard.cardioProgress.minutesCompleted}
        cardioGoalMinutes={dashboard.cardioProgress.goalMinutes}
        activeTimeSeconds={dashboard.totalActiveTimeSeconds}
      />
      <WeekDaysStrip days={days} />
      <DailyVolumeChart data={volumeByDay(days)} />

      {isCurrentWeek && (
        <View style={styles.section}>
          <Text variant="label" color="textMuted" accessibilityRole="header">
            Treino de hoje
          </Text>
          {plannedToday.length > 0 ? (
            plannedToday.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                today={dayOfWeekOf(today)}
                onPress={() => openWorkout(workout.id)}
                onStart={() => startWorkout(workout.id)}
              />
            ))
          ) : (
            <Text color="textMuted">Nenhuma ficha planejada para hoje. Dia de descanso.</Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.lg,
  },
  dashboard: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.md,
  },
  spacer: {
    height: spacing.lg,
  },
});

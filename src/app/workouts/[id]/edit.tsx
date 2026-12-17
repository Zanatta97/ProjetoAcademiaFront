import { useState } from 'react';
import { KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Info } from 'lucide-react-native';

import {
  Banner,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { WorkoutForm } from '@/features/workouts/components/WorkoutForm';
import { openExercisePicker } from '@/features/workouts/exercisePicker';
import { toWorkoutFormInput } from '@/features/workouts/logic/plannedSets';
import { useUpdateWorkoutMutation, useWorkoutQuery } from '@/features/workouts/queries';
import type { WorkoutResponse } from '@/features/workouts/types';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { spacing, useColors } from '@/theme';

export default function EditWorkoutScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const workoutId = Number(id);
  const validId = Number.isSafeInteger(workoutId) && workoutId > 0;

  const workoutQuery = useWorkoutQuery(workoutId);
  const workout = workoutQuery.data?.data;

  const header = <ScreenHeader title="Editar ficha" onBack={() => router.back()} />;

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

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen scrollable edges={['top', 'bottom']}>
        {header}
        {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
        <View style={styles.notice}>
          <Info size={16} color={colors.textMuted} />
          <Text variant="caption" color="textMuted" style={styles.noticeText}>
            Alterar a ficha não muda o histórico: os treinos já feitos continuam como foram.
          </Text>
        </View>
        <WorkoutEditor workout={workout} />
      </Screen>
    </KeyboardAvoidingView>
  );
}

interface WorkoutEditorProps {
  workout: WorkoutResponse;
}

function WorkoutEditor({ workout }: WorkoutEditorProps) {
  const updateMutation = useUpdateWorkoutMutation(workout.id);
  // Valores fixados na abertura: uma recarga do detalhe em segundo plano não apaga o que já foi
  // editado.
  const [initialValues] = useState(() => toWorkoutFormInput(workout));

  return (
    <WorkoutForm
      initialValues={initialValues}
      submitLabel="Salvar"
      onPickExercise={openExercisePicker}
      onSubmit={async (values) => {
        await updateMutation.mutateAsync(values);
        router.back();
      }}
    />
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  noticeText: {
    flex: 1,
  },
});

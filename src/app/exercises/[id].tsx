import { Alert, KeyboardAvoidingView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Archive, ArchiveRestore } from 'lucide-react-native';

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
import { ExerciseForm } from '@/features/exercises/components/ExerciseForm';
import { getMuscleGroupLabel } from '@/features/exercises/muscleGroups';
import {
  useExerciseQuery,
  useSetExerciseArchivedMutation,
  useUpdateExerciseMutation,
} from '@/features/exercises/queries';
import type { ExerciseResponse } from '@/features/exercises/types';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { colors, spacing } from '@/theme';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exerciseId = Number(id);
  const validId = Number.isSafeInteger(exerciseId) && exerciseId > 0;

  const exerciseQuery = useExerciseQuery(exerciseId);
  const exercise = exerciseQuery.data?.data;

  const header = (
    <ScreenHeader
      title={exercise?.isGlobal ? 'Exercício' : 'Editar exercício'}
      onBack={() => router.back()}
    />
  );

  if (!validId) {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <EmptyState
          title="Exercício não encontrado"
          message="O endereço aberto não corresponde a um exercício."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  if (exerciseQuery.isPending) {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <LoadingState message="Carregando o exercício" />
      </Screen>
    );
  }

  if (exerciseQuery.isError || !exercise) {
    return (
      <Screen edges={['top', 'bottom']}>
        {header}
        <ErrorState
          title="Não foi possível carregar o exercício"
          message={getErrorMessage(exerciseQuery.error)}
          onRetry={() => void exerciseQuery.refetch()}
          retrying={exerciseQuery.isFetching}
        />
      </Screen>
    );
  }

  const offlineNotice = getOfflineNotice(exerciseQuery.data);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen scrollable edges={['top', 'bottom']} contentStyle={styles.content}>
        {header}
        {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
        {exercise.isGlobal ? (
          <GlobalExerciseView exercise={exercise} />
        ) : (
          <OwnExerciseEditor
            // Dado novo do servidor (ex.: depois de salvar) recomeça o formulário com ele.
            key={exerciseQuery.dataUpdatedAt}
            exercise={exercise}
          />
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

interface ExerciseViewProps {
  exercise: ExerciseResponse;
}

/** Exercício global: só leitura. */
function GlobalExerciseView({ exercise }: ExerciseViewProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.badges}>
        <Badge label="Global" tone="primary" />
        {exercise.isArchived && <Badge label="Arquivado" />}
      </View>
      <Text variant="title">{exercise.name}</Text>
      <View style={styles.field}>
        <Text variant="label" color="textMuted">
          Grupo muscular
        </Text>
        <Text>{getMuscleGroupLabel(exercise.muscleGroup)}</Text>
      </View>
      {exercise.observations && (
        <View style={styles.field}>
          <Text variant="label" color="textMuted">
            Observações
          </Text>
          <Text>{exercise.observations}</Text>
        </View>
      )}
      <Text variant="caption" color="textMuted">
        Exercício do catálogo padrão: está disponível para todos e não pode ser editado.
      </Text>
    </Card>
  );
}

/** Exercício do usuário: edição e arquivar/desarquivar. */
function OwnExerciseEditor({ exercise }: ExerciseViewProps) {
  const updateMutation = useUpdateExerciseMutation(exercise.id);
  const archiveMutation = useSetExerciseArchivedMutation(exercise.id);

  const toggleArchived = () => {
    const archiving = !exercise.isArchived;
    Alert.alert(
      archiving ? 'Arquivar exercício?' : 'Desarquivar exercício?',
      archiving
        ? 'Ele deixa de aparecer no catálogo e na montagem de fichas. O histórico continua com o nome.'
        : 'Ele volta a aparecer no catálogo e na montagem de fichas.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: archiving ? 'Arquivar' : 'Desarquivar',
          style: archiving ? 'destructive' : 'default',
          onPress: () => archiveMutation.mutate(archiving),
        },
      ],
    );
  };

  return (
    <View style={styles.content}>
      {exercise.isArchived && (
        <View style={styles.badges}>
          <Badge label="Arquivado" />
        </View>
      )}
      <ExerciseForm
        initialValues={{
          name: exercise.name,
          muscleGroup: exercise.muscleGroup,
          observations: exercise.observations ?? '',
        }}
        submitLabel="Salvar"
        disabled={archiveMutation.isPending}
        onSubmit={async (values) => {
          await updateMutation.mutateAsync(values);
          router.back();
        }}
      />

      {archiveMutation.isError && <Banner message={getErrorMessage(archiveMutation.error)} />}
      <Button
        label={exercise.isArchived ? 'Desarquivar' : 'Arquivar'}
        variant="secondary"
        icon={
          exercise.isArchived ? (
            <ArchiveRestore size={18} color={colors.textMain} />
          ) : (
            <Archive size={18} color={colors.textMain} />
          )
        }
        onPress={toggleArchived}
        loading={archiveMutation.isPending}
        disabled={updateMutation.isPending}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
  },
  card: {
    gap: spacing.lg,
  },
  badges: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  field: {
    gap: spacing.xs,
  },
});

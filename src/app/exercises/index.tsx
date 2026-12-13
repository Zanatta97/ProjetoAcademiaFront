import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Plus } from 'lucide-react-native';

import {
  Banner,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { ExerciseListItem } from '@/features/exercises/components/ExerciseListItem';
import { MuscleGroupChips } from '@/features/exercises/components/MuscleGroupChips';
import type { MuscleGroup } from '@/features/exercises/muscleGroups';
import { useExercisesQuery } from '@/features/exercises/queries';
import { useExerciseSelectionStore } from '@/features/exercises/selectionStore';
import type { ExerciseResponse } from '@/features/exercises/types';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { spacing, useColors } from '@/theme';

const SEARCH_DEBOUNCE_MS = 300;

export default function ExercisesScreen() {
  const colors = useColors();
  const { select } = useLocalSearchParams<{ select?: string }>();
  // Modo seletor: quem abriu registrou o callback no `selectionStore` antes de navegar.
  const selectMode = select === '1';

  const [searchText, setSearchText] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const search = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS);

  const exercisesQuery = useExercisesQuery({
    search,
    muscleGroup,
    // Arquivado não entra numa ficha: no seletor o filtro nem aparece.
    includeArchived: showArchived && !selectMode,
  });

  // Saiu do seletor sem escolher (voltar): ninguém mais espera a escolha.
  useEffect(() => {
    if (!selectMode) {
      return undefined;
    }
    return () => useExerciseSelectionStore.getState().cancel();
  }, [selectMode]);

  const exercises = exercisesQuery.data?.pages.flatMap((page) => page.data.items) ?? [];
  const offlineNotice = getOfflineNotice(exercisesQuery.data?.pages.find((page) => page.fromCache));
  const hasFilters = search.trim() !== '' || muscleGroup !== null;

  const handlePress = (exercise: ExerciseResponse) => {
    if (selectMode) {
      useExerciseSelectionStore.getState().select(exercise);
      router.back();
      return;
    }
    router.push(`/exercises/${exercise.id}`);
  };

  const clearFilters = () => {
    setSearchText('');
    setMuscleGroup(null);
  };

  const renderEmpty = () => {
    if (exercisesQuery.isPending) {
      return <LoadingState message="Carregando exercícios" />;
    }
    if (exercisesQuery.isError) {
      return (
        <ErrorState
          title="Não foi possível carregar os exercícios"
          message={getErrorMessage(exercisesQuery.error)}
          onRetry={() => void exercisesQuery.refetch()}
          retrying={exercisesQuery.isFetching}
        />
      );
    }
    if (hasFilters) {
      return (
        <EmptyState
          title="Nenhum exercício encontrado"
          message="Tente outro nome ou outro grupo muscular."
          actionLabel="Limpar filtros"
          onAction={clearFilters}
        />
      );
    }
    return (
      <EmptyState
        title="Nenhum exercício no catálogo"
        message="Cadastre os exercícios que você faz para montar as fichas."
        actionLabel="Criar exercício"
        onAction={() => router.push('/exercises/new')}
      />
    );
  };

  return (
    <Screen edges={['top', 'bottom']} padded={false}>
      <View style={styles.top}>
        <ScreenHeader
          title={selectMode ? 'Escolher exercício' : 'Exercícios'}
          onBack={() => router.back()}
          right={
            <Button
              label="Novo"
              variant="secondary"
              icon={Plus}
              onPress={() => router.push('/exercises/new')}
              accessibilityLabel="Novo exercício"
              style={styles.newButton}
            />
          }
        />
        <Input
          label="Buscar"
          placeholder="Nome do exercício"
          value={searchText}
          onChangeText={setSearchText}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        <MuscleGroupChips allowAll selected={muscleGroup} onChange={setMuscleGroup} />
        {!selectMode && (
          <View style={styles.toggle}>
            <Text color="textMuted" style={styles.toggleLabel}>
              Mostrar arquivados
            </Text>
            <Switch
              accessibilityLabel="Mostrar arquivados"
              value={showArchived}
              onValueChange={setShowArchived}
              trackColor={{ false: colors.track, true: colors.primary }}
              thumbColor={colors.switchThumb}
            />
          </View>
        )}
        {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
      </View>

      <FlatList<ExerciseResponse>
        data={exercises}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <ExerciseListItem exercise={item} onPress={handlePress} selectMode={selectMode} />
        )}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (exercisesQuery.hasNextPage && !exercisesQuery.isFetchingNextPage) {
            void exercisesQuery.fetchNextPage();
          }
        }}
        refreshControl={
          <RefreshControl
            refreshing={exercisesQuery.isRefetching && !exercisesQuery.isFetchingNextPage}
            onRefresh={() => void exercisesQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.elevated}
          />
        }
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          exercisesQuery.isFetchingNextPage ? (
            <ActivityIndicator color={colors.primary} style={styles.footer} />
          ) : exercisesQuery.isFetchNextPageError ? (
            <View style={styles.footer}>
              <Banner message={getErrorMessage(exercisesQuery.error)} />
              <Button
                label="Tentar de novo"
                variant="secondary"
                onPress={() => void exercisesQuery.fetchNextPage()}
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
  top: {
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  newButton: {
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
  list: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  footer: {
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
});

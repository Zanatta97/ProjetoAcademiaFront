import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react-native';

import {
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Screen,
  ScreenHeader,
  Text,
} from '@/components/ui';
import { WeightChartCard } from '@/features/weight/components/WeightChartCard';
import { WeightEntryRow } from '@/features/weight/components/WeightEntryRow';
import { buildWeightSeries } from '@/features/weight/logic/weightSeries';
import {
  useCreateWeightEntryMutation,
  useDeleteWeightEntryMutation,
  useWeightEntriesQuery,
} from '@/features/weight/queries';
import {
  weightEntrySchema,
  type WeightEntryFormInput,
  type WeightEntryFormValues,
} from '@/features/weight/schemas';
import type { WeightEntryResponse } from '@/features/weight/types';
import { dialog } from '@/lib/dialog/dialog';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { spacing, useColors } from '@/theme';
import { formatDate } from '@/utils/dates';
import { formatWeight } from '@/utils/format';
import { applyFieldErrors } from '@/utils/formErrors';

const FIELDS = ['entryDate', 'weight'] as const;

export default function WeightScreen() {
  const colors = useColors();
  const weightQuery = useWeightEntriesQuery();
  const deleteMutation = useDeleteWeightEntryMutation();

  const entries = weightQuery.data?.pages.flatMap((page) => page.data.items) ?? [];
  const offlineNotice = getOfflineNotice(weightQuery.data?.pages.find((page) => page.fromCache));

  const confirmDelete = async (entry: WeightEntryResponse) => {
    const confirmed = await dialog.confirm({
      title: 'Apagar registro?',
      message: `O peso de ${formatWeight(entry.weight)} em ${formatDate(entry.entryDate)} será apagado. O IMC passa a usar o registro mais recente que sobrar.`,
      confirmLabel: 'Apagar',
      destructive: true,
      icon: Trash2,
    });
    if (confirmed) {
      deleteMutation.mutate(entry.id);
    }
  };

  const renderEmpty = () => {
    if (weightQuery.isPending) {
      return <LoadingState message="Carregando o histórico" />;
    }
    if (weightQuery.isError) {
      return (
        <ErrorState
          title="Não foi possível carregar o histórico"
          message={getErrorMessage(weightQuery.error)}
          onRetry={() => void weightQuery.refetch()}
          retrying={weightQuery.isFetching}
        />
      );
    }
    return (
      <EmptyState
        title="Nenhum peso registrado"
        message="Registre o primeiro peso no formulário acima para acompanhar a evolução e o IMC."
      />
    );
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen edges={['top', 'bottom']} padded={false}>
        <View style={styles.header}>
          <ScreenHeader title="Histórico de peso" onBack={() => router.back()} />
        </View>
        <FlatList<WeightEntryResponse>
          data={entries}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item, index }) => (
            <WeightEntryRow
              entryDate={item.entryDate}
              weightKg={item.weight}
              previousWeightKg={entries[index + 1]?.weight}
              onDelete={() => void confirmDelete(item)}
              deleteDisabled={deleteMutation.isPending}
            />
          )}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={weightQuery.isRefetching && !weightQuery.isFetchingNextPage}
              onRefresh={() => void weightQuery.refetch()}
              tintColor={colors.primary}
              colors={[colors.primary]}
              progressBackgroundColor={colors.elevated}
            />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
              <NewWeightEntryForm />
              {entries.length > 0 && <WeightChartCard points={buildWeightSeries(entries)} />}
              {entries.length > 0 && (
                <Text variant="label" color="textMuted">
                  Registros
                </Text>
              )}
              {deleteMutation.isError && (
                <Banner
                  message={`Não foi possível apagar o registro. ${getErrorMessage(deleteMutation.error)}`}
                />
              )}
            </View>
          }
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={
            weightQuery.hasNextPage ? (
              <View style={styles.footer}>
                {weightQuery.isFetchNextPageError && (
                  <Banner message={getErrorMessage(weightQuery.error)} />
                )}
                <Button
                  label="Carregar mais"
                  variant="secondary"
                  onPress={() => void weightQuery.fetchNextPage()}
                  loading={weightQuery.isFetchingNextPage}
                  fullWidth
                />
              </View>
            ) : undefined
          }
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const todayText = (): string => formatDate(new Date());

function NewWeightEntryForm() {
  const createMutation = useCreateWeightEntryMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const { control, handleSubmit, setError, setFocus, reset } = useForm<
    WeightEntryFormInput,
    unknown,
    WeightEntryFormValues
  >({
    resolver: zodResolver(weightEntrySchema),
    defaultValues: { entryDate: todayText(), weight: '' },
  });

  const submitting = createMutation.isPending;

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSaved(false);
    try {
      await createMutation.mutateAsync(values);
      reset({ entryDate: todayText(), weight: '' });
      setSaved(true);
    } catch (error) {
      if (!applyFieldErrors(error, FIELDS, setError)) {
        setFormError(getErrorMessage(error));
      }
    }
  });

  return (
    <Card style={styles.form}>
      <Text variant="heading">Novo registro</Text>
      <View style={styles.row}>
        <Controller
          control={control}
          name="entryDate"
          render={({ field, fieldState }) => (
            <Input
              ref={field.ref}
              label="Data"
              placeholder="DD/MM/AAAA"
              value={field.value}
              onChangeText={(text) => {
                setSaved(false);
                field.onChange(text);
              }}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              disabled={submitting}
              autoCorrect={false}
              maxLength={10}
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => setFocus('weight')}
              containerStyle={styles.field}
            />
          )}
        />
        <Controller
          control={control}
          name="weight"
          render={({ field, fieldState }) => (
            <Input
              ref={field.ref}
              label="Peso (kg)"
              placeholder="Ex.: 82,5"
              value={field.value}
              onChangeText={(text) => {
                setSaved(false);
                field.onChange(text);
              }}
              onBlur={field.onBlur}
              error={fieldState.error?.message}
              disabled={submitting}
              keyboardType="decimal-pad"
              returnKeyType="done"
              onSubmitEditing={() => void onSubmit()}
              containerStyle={styles.field}
            />
          )}
        />
      </View>

      {formError && <Banner message={formError} />}
      {saved && (
        <Text variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          Peso registrado.
        </Text>
      )}

      <Button
        label="Registrar peso"
        onPress={() => void onSubmit()}
        loading={submitting}
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  list: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  listHeader: {
    gap: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  field: {
    flex: 1,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.lg,
  },
});

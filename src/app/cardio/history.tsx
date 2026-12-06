import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { HeartPulse } from 'lucide-react-native';

import {
  Banner,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenHeader,
} from '@/components/ui';
import { CardioHistoryRow } from '@/features/cardio/components/CardioHistoryRow';
import { useCardioSessionsQuery } from '@/features/cardio/queries';
import type { CardioSessionResponse } from '@/features/cardio/types';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { colors, spacing } from '@/theme';

/** Histórico de cardio, paginado ("Carregar mais"). Cardios pendentes de envio ainda não aparecem. */
export default function CardioHistoryScreen() {
  const cardioQuery = useCardioSessionsQuery();

  const sessions = cardioQuery.data?.pages.flatMap((page) => page.data.items) ?? [];
  const offlineNotice = getOfflineNotice(cardioQuery.data?.pages.find((page) => page.fromCache));

  const renderEmpty = () => {
    if (cardioQuery.isPending) {
      return <LoadingState message="Carregando o histórico" />;
    }
    if (cardioQuery.isError) {
      return (
        <ErrorState
          title="Não foi possível carregar o histórico"
          message={getErrorMessage(cardioQuery.error)}
          onRetry={() => void cardioQuery.refetch()}
          retrying={cardioQuery.isFetching}
        />
      );
    }
    return (
      <EmptyState
        icon={<HeartPulse size={32} color={colors.textMuted} strokeWidth={1.75} />}
        title="Nenhum cardio registrado"
        message="Os cardios finalizados aparecem aqui depois de enviados."
        actionLabel="Voltar"
        onAction={() => router.back()}
      />
    );
  };

  return (
    <Screen edges={['top', 'bottom']} padded={false}>
      <View style={styles.header}>
        <ScreenHeader title="Histórico de cardio" onBack={() => router.back()} />
      </View>
      <FlatList<CardioSessionResponse>
        data={sessions}
        keyExtractor={(item, index) => `${item.startedAt}-${index}`}
        renderItem={({ item }) => (
          <CardioHistoryRow startedAt={item.startedAt} finishedAt={item.finishedAt} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={cardioQuery.isRefetching && !cardioQuery.isFetchingNextPage}
            onRefresh={() => void cardioQuery.refetch()}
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
          cardioQuery.hasNextPage ? (
            <View style={styles.footer}>
              {cardioQuery.isFetchNextPageError && (
                <Banner message={getErrorMessage(cardioQuery.error)} />
              )}
              <Button
                label="Carregar mais"
                variant="secondary"
                onPress={() => void cardioQuery.fetchNextPage()}
                loading={cardioQuery.isFetchingNextPage}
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
    gap: spacing.xs,
  },
  footer: {
    gap: spacing.md,
    paddingTop: spacing.lg,
  },
});

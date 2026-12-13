import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ChartLine } from 'lucide-react-native';

import {
  Banner,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Mono,
  Screen,
  ScreenHeader,
  Text,
  TrendChart,
} from '@/components/ui';
import { PeriodSelector } from '@/features/progress/components/PeriodSelector';
import { ProgressRecordRow } from '@/features/progress/components/ProgressRecordRow';
import { bestOverall, buildProgressSeries } from '@/features/progress/logic/chartSeries';
import { detectPersonalRecords } from '@/features/progress/logic/personalRecords';
import {
  DEFAULT_PERIOD,
  PERIODS,
  isPeriodId,
  type PeriodId,
} from '@/features/progress/logic/periods';
import { useExerciseProgressQuery } from '@/features/progress/queries';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { spacing, useColors, useThemedStyles, type Palette } from '@/theme';
import { formatDate } from '@/utils/dates';
import { formatDecimal, formatWeight } from '@/utils/format';

const pickParam = (value: string | string[] | undefined): string | undefined =>
  Array.isArray(value) ? value[0] : value;

/** Evolução de um exercício: período, gráfico da melhor carga por dia, recordes e registros. */
export default function ExerciseProgressScreen() {
  const colors = useColors();
  const styles = useThemedStyles(createStyles);
  const params = useLocalSearchParams<{ id: string; name?: string; period?: string }>();
  const exerciseId = Number(pickParam(params.id));
  const initialPeriod = pickParam(params.period);
  const [period, setPeriod] = useState<PeriodId>(
    isPeriodId(initialPeriod) ? initialPeriod : DEFAULT_PERIOD,
  );

  const progressQuery = useExerciseProgressQuery(exerciseId, period);
  const response = progressQuery.data?.data;
  const title = response?.exerciseName ?? pickParam(params.name) ?? 'Exercício';
  const periodLabel = PERIODS.find((item) => item.id === period)?.label ?? '';

  const series = buildProgressSeries(response?.progress ?? []);
  const records = detectPersonalRecords(response?.progress ?? []);
  const best = bestOverall(response?.progress ?? []);
  const offlineNotice = getOfflineNotice(progressQuery.data);

  const renderContent = () => {
    if (!Number.isSafeInteger(exerciseId) || exerciseId <= 0) {
      return (
        <EmptyState
          title="Exercício não encontrado"
          message="Volte e escolha o exercício de novo."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      );
    }
    if (progressQuery.isPending) {
      return <LoadingState message="Carregando a evolução" />;
    }
    if (!response) {
      return (
        <ErrorState
          title="Não foi possível carregar a evolução"
          message={getErrorMessage(progressQuery.error)}
          onRetry={() => void progressQuery.refetch()}
          retrying={progressQuery.isFetching}
        />
      );
    }
    if (series.length === 0 || !best) {
      return (
        <EmptyState
          icon={ChartLine}
          title="Nenhum registro no período"
          message={`Sem séries de trabalho ou drop de ${title} nos últimos ${periodLabel}. Tente um período maior.`}
        />
      );
    }

    return (
      <View style={styles.sections}>
        <Card style={styles.summary}>
          <View style={styles.stat}>
            <Text variant="caption" color="textMuted">
              Melhor no período
            </Text>
            <Mono variant="large" adjustsFontSizeToFit numberOfLines={1}>
              {formatWeight(best.weightKg)} × {best.reps}
            </Mono>
            <Text variant="caption" color="textMuted">
              em {formatDate(best.recordedDate)}
            </Text>
          </View>
          <View style={styles.statSmall}>
            <Text variant="caption" color="textMuted">
              Registros
            </Text>
            <Mono variant="large">{series.length}</Mono>
          </View>
        </Card>

        <Card style={styles.chartCard}>
          <Text variant="label" color="textMuted" accessibilityRole="header">
            Melhor carga por dia
          </Text>
          <TrendChart
            testID="exercise-progress-chart"
            points={series.map((point) => ({
              value: point.weightKg,
              label: point.label,
              highlighted: records.has(point.date),
            }))}
            formatValue={(value) => formatDecimal(value, 0)}
            accessibilityLabel={`Melhor carga por dia de ${title}: de ${formatWeight(
              series[0]?.weightKg ?? 0,
            )} a ${formatWeight(series.at(-1)?.weightKg ?? 0)}, ${records.size} recordes no período`}
          />
          <View style={styles.legend}>
            <View style={styles.legendDot} />
            <Text variant="caption" color="textMuted" style={styles.legendText}>
              Recorde no período (aproximado: o oficial aparece no histórico de treinos)
            </Text>
          </View>
        </Card>

        <View>
          <Text variant="label" color="textMuted" accessibilityRole="header">
            Registros
          </Text>
          {[...series].reverse().map((point) => (
            <ProgressRecordRow
              key={point.date}
              date={point.date}
              weightKg={point.weightKg}
              reps={point.reps}
              isRecord={records.has(point.date)}
            />
          ))}
        </View>
      </View>
    );
  };

  return (
    <Screen
      scrollable
      edges={['top', 'bottom']}
      contentStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={progressQuery.isRefetching}
          onRefresh={() => void progressQuery.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
          progressBackgroundColor={colors.elevated}
        />
      }
    >
      <ScreenHeader title={title} onBack={() => router.back()} />
      <PeriodSelector value={period} onChange={setPeriod} />
      {offlineNotice && <Banner tone="offline" message={offlineNotice} />}
      {progressQuery.isError && response && (
        <Banner message={getErrorMessage(progressQuery.error)} />
      )}
      {renderContent()}
    </Screen>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    content: {
      gap: spacing.lg,
      paddingTop: spacing.sm,
    },
    sections: {
      gap: spacing.lg,
    },
    summary: {
      flexDirection: 'row',
      gap: spacing.lg,
    },
    stat: {
      flex: 1,
      gap: spacing.xxs,
    },
    statSmall: {
      gap: spacing.xxs,
      alignItems: 'flex-end',
    },
    chartCard: {
      gap: spacing.md,
    },
    legend: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    legendDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: colors.amber,
    },
    legendText: {
      flex: 1,
    },
  });

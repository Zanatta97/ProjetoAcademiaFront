import { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { LineChart, type lineDataItem } from 'react-native-gifted-charts';

import { chartTheme, spacing } from '@/theme';
import { chartYAxisOffset, shouldShowLabel } from '@/utils/chart';

export interface TrendPoint {
  value: number;
  /** Rótulo do eixo X (ex.: `05/12`). */
  label: string;
  /** Ponto destacado em `amber` (recorde pessoal). */
  highlighted?: boolean;
}

export interface TrendChartProps {
  points: readonly TrendPoint[];
  /** Resumo lido pelo leitor de tela (o gráfico em si não é acessível). */
  accessibilityLabel: string;
  /** Valor do eixo Y (ex.: `82,5`). */
  formatValue?: (value: number) => string;
  testID?: string;
}

const EDGE = spacing.md;
const MIN_SPACING = 28;

/**
 * Gráfico de linha da evolução (peso, melhor carga). Cabe na largura quando dá; com muitos pontos,
 * rola na horizontal e abre no mais recente.
 */
export function TrendChart({ points, accessibilityLabel, formatValue, testID }: TrendChartProps) {
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const plotWidth = Math.max(0, width - chartTheme.yAxisLabelWidth);
  const gaps = Math.max(1, points.length - 1);
  const pointSpacing = Math.max(MIN_SPACING, (plotWidth - EDGE * 2) / gaps);
  const offset = chartYAxisOffset(points.map((point) => point.value));

  const data: lineDataItem[] = points.map((point, index) => ({
    value: point.value,
    label: shouldShowLabel(index, points.length) ? point.label : '',
    dataPointColor: point.highlighted ? chartTheme.record : chartTheme.point,
    dataPointRadius: point.highlighted ? 6 : 3,
  }));

  return (
    <View
      onLayout={onLayout}
      accessible
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={styles.container}
    >
      {width > 0 && (
        <LineChart
          data={data}
          width={plotWidth}
          height={chartTheme.height}
          spacing={pointSpacing}
          initialSpacing={EDGE}
          endSpacing={EDGE}
          color={chartTheme.line}
          thickness={2}
          yAxisOffset={offset}
          noOfSections={4}
          yAxisLabelWidth={chartTheme.yAxisLabelWidth}
          yAxisTextStyle={chartTheme.axisText}
          xAxisLabelTextStyle={chartTheme.labelText}
          formatYLabel={formatValue ? (label) => formatValue(Number(label)) : undefined}
          yAxisThickness={0}
          xAxisColor={chartTheme.axisColor}
          rulesColor={chartTheme.rulesColor}
          rulesType="solid"
          scrollToEnd
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: chartTheme.height,
  },
});

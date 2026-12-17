/**
 * Dublê do `react-native-gifted-charts` nos testes (o Jest usa este arquivo automaticamente, por
 * estar ao lado de `node_modules`). O gráfico de verdade depende de SVG e medidas de layout que não
 * existem no ambiente de teste; aqui ele vira uma `View` com os valores, para o teste conferir o que
 * a tela mandou desenhar.
 */
import { View } from 'react-native';

interface ChartItem {
  value?: number;
  label?: string;
}

interface ChartProps {
  data?: ChartItem[];
}

const describe = (data: ChartItem[] = []): string =>
  data.map((item) => `${item.label ?? ''}=${item.value ?? 0}`).join(';');

export function BarChart({ data }: ChartProps) {
  return <View testID="mock-bar-chart" accessibilityHint={describe(data)} />;
}

export function LineChart({ data }: ChartProps) {
  return <View testID="mock-line-chart" accessibilityHint={describe(data)} />;
}

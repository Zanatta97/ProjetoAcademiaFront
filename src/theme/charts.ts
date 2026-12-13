import type { TextStyle } from 'react-native';

import type { Palette } from './colors';
import { fontFamily, fontSize } from './typography';

/** Medidas dos gráficos, iguais nos dois modos. */
export const chartLayout = {
  /** Largura reservada para os valores do eixo Y. */
  yAxisLabelWidth: 40,
  height: 160,
} as const;

/**
 * Cores dos gráficos (`react-native-gifted-charts`), lidas por `useTheme().charts`. Linhas e a barra
 * em destaque em `primary`, as outras barras neutras; `amber` só marca recorde pessoal; `success`
 * não entra em gráfico.
 */
export interface ChartTheme {
  /** Valores dos eixos em JetBrains Mono, como todo número do app. */
  axisText: TextStyle;
  /** Rótulos do eixo X (dias, datas). */
  labelText: TextStyle;
  axisColor: string;
  rulesColor: string;
  bar: string;
  /** Barra sem destaque (dias que não são hoje, quando a semana tem hoje). */
  barMuted: string;
  line: string;
  point: string;
  record: string;
}

export function createChartTheme(colors: Palette): ChartTheme {
  return {
    axisText: {
      color: colors.textMuted,
      fontFamily: fontFamily.mono,
      fontSize: fontSize.xs,
    },
    labelText: {
      color: colors.textMuted,
      fontFamily: fontFamily.medium,
      fontSize: fontSize.xs,
    },
    axisColor: colors.border,
    rulesColor: colors.border,
    bar: colors.primary,
    barMuted: colors.chartBarMuted,
    line: colors.primary,
    point: colors.primary,
    record: colors.amber,
  };
}

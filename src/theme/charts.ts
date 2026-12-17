import type { TextStyle } from 'react-native';

import { colors } from './colors';
import { fontFamily, fontSize } from './typography';

/**
 * Tema dos gráficos (`react-native-gifted-charts`). Linhas e a barra em destaque em `primary`, as
 * outras barras neutras; `amber` só marca recorde pessoal; `success` não entra em gráfico.
 */
export const chartTheme = {
  /** Valores dos eixos em JetBrains Mono, como todo número do app. */
  axisText: {
    color: colors.textMuted,
    fontFamily: fontFamily.mono,
    fontSize: fontSize.xs,
  } satisfies TextStyle,
  /** Rótulos do eixo X (dias, datas). */
  labelText: {
    color: colors.textMuted,
    fontFamily: fontFamily.medium,
    fontSize: fontSize.xs,
  } satisfies TextStyle,
  axisColor: colors.border,
  rulesColor: colors.border,
  bar: colors.primary,
  /** Barra sem destaque (dias que não são hoje, quando a semana tem hoje). */
  barMuted: colors.chartBarMuted,
  line: colors.primary,
  point: colors.primary,
  record: colors.amber,
  /** Largura reservada para os valores do eixo Y. */
  yAxisLabelWidth: 40,
  height: 160,
} as const;

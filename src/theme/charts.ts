import type { TextStyle } from 'react-native';

import { colors, withAlpha } from './colors';
import { fontFamily, fontSize } from './typography';

/**
 * Tema escuro dos gráficos (`react-native-gifted-charts`). Barras e linhas em `primary` (navegação
 * e dados neutros); `amber` só marca recorde pessoal; `success` não entra em gráfico.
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
  /** Barra sem destaque (dias que não são hoje). */
  barMuted: withAlpha(colors.primary, 0.55),
  line: colors.primary,
  point: colors.primary,
  record: colors.amber,
  /** Largura reservada para os valores do eixo Y. */
  yAxisLabelWidth: 40,
  height: 160,
} as const;

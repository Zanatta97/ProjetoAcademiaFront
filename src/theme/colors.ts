/**
 * Cor com transparência (`#RRGGBB` → `#RRGGBBAA`), para derivar os tons suaves da paleta. Fica só
 * dentro do tema: a tela usa o token pronto (`primarySoft`, `successBorder`…). `alpha` de 0 a 1.
 */
export function withAlpha(color: string, alpha: number): string {
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `${color.slice(0, 7)}${value.toString(16).padStart(2, '0').toUpperCase()}`;
}

/** Cores de origem. Só para montar `colors`: a tela nunca usa estes nomes. */
const base = {
  blue: '#0066FF',
  amber: '#F59E0B',
  green: '#22C55E',
  yellow: '#EAB308',
  red: '#EF4444',
} as const;

const SOFT = 0.15;
const SOFT_BORDER = 0.45;

/**
 * Paleta "Força & Foco" sobre preto, com neutros sem azul. Só tema escuro, por enquanto.
 *
 * Cada token tem nome de função, não de cor. Para cada cor de destaque:
 * - `x`: preenchimento, borda e gráfico;
 * - `xText`: texto e ícone, quando `x` não chega a 4,5:1 nas superfícies escuras;
 * - `xSoft` / `xBorder`: fundo e borda suaves de selos, caixas de ícone e estados.
 *
 * Cores semânticas (`success`, `warmup`, `failure`, `amber`, `pr`) são exclusivas de feedback do
 * treino. Navegação usa só `primary`/`primaryText`.
 */
export const colors = {
  // Superfícies, da mais funda para a mais alta.
  bg: '#000000',
  /** Barra de abas. */
  navBar: '#0D0D0D',
  card: '#121212',
  /** Faixa rebaixada dentro do card (cabeçalho de tabela, rodapé de ações). */
  inset: '#0A0A0A',
  /** O que flutua sobre a tela (timer de descanso, indicador de recarga, popup). */
  elevated: '#1F1F1F',

  // Controles.
  /** Campo de texto: mais escuro que o card. */
  field: '#0A0A0A',
  /** Fundo de botão, chip e caixa neutra. */
  control: '#1C1C1C',
  controlPressed: '#2B2B2B',
  controlBorder: '#3A3A3A',
  /** Trilho de barra de progresso e de interruptor desligado. */
  track: '#2E2E2E',
  switchThumb: '#F5F5F5',
  /** Barra sem destaque do gráfico: neutra, para a de hoje saltar em `primary`. */
  chartBarMuted: '#6B6B6B',

  /** Borda de card e divisória. */
  border: '#262626',

  // Texto.
  textMain: '#F5F5F5',
  textMuted: '#A3A3A3',
  /** Texto e ícone sobre preenchimento cheio de `success` ou `amber`. */
  onAccent: '#0A0A0A',

  // Ação e navegação.
  primary: base.blue,
  primaryText: '#4D94FF',
  primarySoft: withAlpha(base.blue, SOFT),
  primaryBorder: withAlpha(base.blue, SOFT_BORDER),

  // Feedback de treino.
  amber: base.amber,
  /** Fim do gradiente de recorde. */
  amberDeep: '#D97706',
  amberSoft: withAlpha(base.amber, SOFT),
  amberBorder: withAlpha(base.amber, SOFT_BORDER),
  success: base.green,
  successSoft: withAlpha(base.green, SOFT),
  successBorder: withAlpha(base.green, SOFT_BORDER),
  warmup: base.yellow,
  warmupSoft: withAlpha(base.yellow, SOFT),
  warmupBorder: withAlpha(base.yellow, SOFT_BORDER),
  failure: base.red,
  failureText: '#F87171',
  failureSoft: withAlpha(base.red, SOFT),
  failureBorder: withAlpha(base.red, SOFT_BORDER),
  pr: '#3B82F6',
  /** Reservado (bi-set, fora do escopo atual). */
  biset: '#8B5CF6',
} as const;

export type ColorToken = keyof typeof colors;

/** Gradiente a 135°, só para conquista (card de recorde pessoal). */
export const gradients = {
  record: [colors.amber, colors.amberDeep],
} as const;

export const gradientDirection = {
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

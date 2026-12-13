/**
 * Paletas do app. Este arquivo é interno do tema: a tela lê as cores por `useColors`,
 * `useThemedStyles` ou `useTheme`, para trocar junto com o modo (o ESLint barra o import direto).
 */

/** Modo do tema. O padrão é `dark`; o app não segue o modo do sistema. */
export type ThemeMode = 'dark' | 'light';

/**
 * Cor com transparência (`#RRGGBB` → `#RRGGBBAA`), para derivar os tons suaves da paleta. Fica só
 * dentro do tema: a tela usa o token pronto (`primarySoft`, `successBorder`…). `alpha` de 0 a 1.
 */
export function withAlpha(color: string, alpha: number): string {
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `${color.slice(0, 7)}${value.toString(16).padStart(2, '0').toUpperCase()}`;
}

/** Cores de origem. Só para montar as paletas: a tela nunca usa estes nomes. */
const base = {
  blue: '#0066FF',
  amber: '#F59E0B',
  amberDeep: '#D97706',
  green: '#22C55E',
  yellow: '#EAB308',
  red: '#EF4444',
} as const;

const SOFT = 0.15;
const SOFT_BORDER = 0.45;

/**
 * Paleta "Força & Foco" sobre preto, com neutros sem azul. É a de referência: as chaves dela definem
 * os tokens do app.
 *
 * Cada token tem nome de função, não de cor. Para cada cor de destaque:
 * - `x`: preenchimento, borda e gráfico;
 * - `xText`: texto e ícone (contraste ≥ 4,5:1 nas superfícies da paleta);
 * - `xSoft` / `xBorder`: fundo e borda suaves de selos, caixas de ícone e estados.
 *
 * Cores semânticas (`success`, `warmup`, `failure`, `amber`, `pr`) são exclusivas de feedback do
 * treino. Navegação usa só `primary`/`primaryText`.
 */
const dark = {
  // Superfícies, da mais funda para a mais alta.
  bg: '#000000',
  /** Barra de abas. */
  navBar: '#0D0D0D',
  card: '#121212',
  /** Faixa rebaixada dentro do card (cabeçalho de tabela, rodapé de ações). */
  inset: '#0A0A0A',
  /** O que flutua sobre a tela (timer de descanso, indicador de recarga, popup). */
  elevated: '#1F1F1F',
  /** Véu que escurece a tela atrás do popup. */
  scrim: withAlpha('#000000', 0.7),

  // Controles.
  /** Campo de texto: mais fundo que os botões. */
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
  /** Texto e ícone sobre preenchimento cheio de `success` ou sobre o gradiente de recorde. */
  onAccent: '#0A0A0A',

  // Ação e navegação.
  primary: base.blue,
  primaryText: '#4D94FF',
  primarySoft: withAlpha(base.blue, SOFT),
  primaryBorder: withAlpha(base.blue, SOFT_BORDER),

  // Feedback de treino.
  amber: base.amber,
  amberText: base.amber,
  amberSoft: withAlpha(base.amber, SOFT),
  amberBorder: withAlpha(base.amber, SOFT_BORDER),
  success: base.green,
  successText: base.green,
  successSoft: withAlpha(base.green, SOFT),
  successBorder: withAlpha(base.green, SOFT_BORDER),
  warmup: base.yellow,
  warmupText: base.yellow,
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

export type ColorToken = keyof typeof dark;

/**
 * Tokens que servem para texto e ícone. `Text` e `Mono` só aceitam estes: `amber` ou `success` puros
 * não têm contraste de texto no modo claro.
 */
export type TextColorToken = Extract<ColorToken, `text${string}` | `${string}Text` | 'onAccent'>;

/** Um valor para cada token: paleta com chave a mais ou a menos não compila. */
export type Palette = Readonly<Record<ColorToken, string>>;

/**
 * Paleta clara: cards brancos com borda fina sobre cinza neutro bem claro. Os preenchimentos são
 * mais escuros que os da paleta preta para borda e gráfico chegarem a 3:1 no branco, e o texto mais
 * escuro ainda, para chegar a 4,5:1 também sobre os fundos suaves.
 */
const light: Palette = {
  bg: '#F5F5F5',
  navBar: '#FFFFFF',
  card: '#FFFFFF',
  inset: '#FAFAFA',
  elevated: '#FFFFFF',
  scrim: withAlpha('#000000', 0.5),

  field: '#FFFFFF',
  control: '#F0F0F0',
  controlPressed: '#E0E0E0',
  controlBorder: '#C9C9C9',
  track: '#C8C8C8',
  switchThumb: '#FFFFFF',
  chartBarMuted: '#8A8A8A',

  border: '#E2E2E2',

  textMain: '#171717',
  textMuted: '#595959',
  onAccent: '#0A0A0A',

  primary: base.blue,
  primaryText: '#0050C8',
  primarySoft: withAlpha(base.blue, 0.1),
  primaryBorder: withAlpha(base.blue, SOFT_BORDER),

  amber: '#CC6D00',
  amberText: '#9C4A00',
  amberSoft: withAlpha(base.amber, SOFT),
  amberBorder: withAlpha('#CC6D00', 0.6),
  success: '#159A46',
  successText: '#13682F',
  successSoft: withAlpha('#159A46', 0.12),
  successBorder: withAlpha('#159A46', 0.6),
  warmup: '#A17C00',
  warmupText: '#6B5200',
  warmupSoft: withAlpha(base.yellow, SOFT),
  warmupBorder: withAlpha('#A17C00', 0.6),
  failure: '#DC2626',
  failureText: '#B01C1C',
  failureSoft: withAlpha('#DC2626', 0.1),
  failureBorder: withAlpha('#DC2626', SOFT_BORDER),
  pr: '#2563EB',
  biset: '#7C3AED',
};

export const palettes: Readonly<Record<ThemeMode, Palette>> = { dark, light };

/** Só para conquista (card de recorde pessoal). Igual nos dois modos, com conteúdo em `onAccent`. */
export const recordGradient = [base.amber, base.amberDeep] as const;

/**
 * Cor do aviso do fim do descanso na bandeja e no LED. Quem desenha é o sistema, fora do app: não
 * acompanha o modo.
 */
export const notificationColor = base.green;

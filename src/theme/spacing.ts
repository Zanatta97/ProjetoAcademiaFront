/** Escala de espaçamento em múltiplos de 4. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

/** Raios: `xs` em selos, `md` em botões e campos, `lg` em cards, `pill` em chips. */
export const radius = {
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** Área mínima de toque (44×44). */
export const touchTarget = 44;

/**
 * Opacidade de estados de interação. `pressed` é para linha e link; botão, chip e controle com fundo
 * próprio trocam para `controlPressed`.
 */
export const opacity = {
  pressed: 0.7,
  disabled: 0.45,
} as const;

/** Direção do gradiente de recorde: 135°. */
export const gradientDirection = {
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

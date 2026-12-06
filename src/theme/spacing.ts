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

/** Raios: `md` em botões e campos, `lg` em cards, `pill` em badges. */
export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** Área mínima de toque (44×44). */
export const touchTarget = 44;

/** Opacidade de estados de interação. */
export const opacity = {
  pressed: 0.85,
  disabled: 0.45,
} as const;

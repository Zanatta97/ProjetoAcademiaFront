/**
 * Paleta "Força & Foco" (planejamento geral, seção Design). Só tema escuro.
 *
 * Cores semânticas (`success`, `warmup`, `failure`, `amber`, `pr`) são exclusivas de feedback do
 * treino. Navegação usa só `primary`.
 */
export const colors = {
  bg: '#0F1016',
  card: '#1C1E26',
  border: '#2A2D3A',
  primary: '#0066FF',
  royal: '#2563EB',
  amber: '#F59E0B',
  textMain: '#F3F4F6',
  textMuted: '#9CA3AF',
  success: '#22C55E',
  warmup: '#EAB308',
  failure: '#EF4444',
  pr: '#3B82F6',
  biset: '#8B5CF6',
} as const;

export type ColorToken = keyof typeof colors;

/** Gradientes a 135°: começam no canto superior esquerdo e terminam no inferior direito. */
export const gradients = {
  primary: [colors.primary, colors.royal],
  record: [colors.amber, '#D97706'],
} as const;

export const gradientDirection = {
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
} as const;

/**
 * Cor do tema com transparência (`#RRGGBB` → `#RRGGBBAA`), para fundos suaves de feedback (linha
 * concluída em `success`, descanso em `amber`). `alpha` de 0 a 1.
 */
export function withAlpha(color: string, alpha: number): string {
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `${color.slice(0, 7)}${value.toString(16).padStart(2, '0').toUpperCase()}`;
}

import type { ColorToken } from './colors';

/** Tom de selo, caixa de ícone e etiqueta: fundo suave, borda fina e conteúdo na mesma cor. */
export type Tone = 'neutral' | 'muted' | 'primary' | 'amber' | 'success' | 'warmup' | 'failure';

export interface ToneTokens {
  surface: ColorToken;
  border: ColorToken;
  content: ColorToken;
}

/** Guarda nomes de token, não cores, para o tom acompanhar a paleta. */
export const tones: Record<Tone, ToneTokens> = {
  neutral: { surface: 'control', border: 'controlBorder', content: 'textMain' },
  muted: { surface: 'control', border: 'controlBorder', content: 'textMuted' },
  primary: { surface: 'primarySoft', border: 'primaryBorder', content: 'primaryText' },
  amber: { surface: 'amberSoft', border: 'amberBorder', content: 'amber' },
  success: { surface: 'successSoft', border: 'successBorder', content: 'success' },
  warmup: { surface: 'warmupSoft', border: 'warmupBorder', content: 'warmup' },
  failure: { surface: 'failureSoft', border: 'failureBorder', content: 'failureText' },
};

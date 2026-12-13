import type { ColorToken, TextColorToken } from './colors';

/** Tom de selo, caixa de ícone e etiqueta: fundo suave, borda fina e conteúdo na mesma cor. */
export type Tone = 'neutral' | 'muted' | 'primary' | 'amber' | 'success' | 'warmup' | 'failure';

export interface ToneTokens {
  surface: ColorToken;
  border: ColorToken;
  content: TextColorToken;
}

/** Guarda nomes de token, não cores, para o tom acompanhar o modo do tema. */
export const tones: Record<Tone, ToneTokens> = {
  neutral: { surface: 'control', border: 'controlBorder', content: 'textMain' },
  muted: { surface: 'control', border: 'controlBorder', content: 'textMuted' },
  primary: { surface: 'primarySoft', border: 'primaryBorder', content: 'primaryText' },
  amber: { surface: 'amberSoft', border: 'amberBorder', content: 'amberText' },
  success: { surface: 'successSoft', border: 'successBorder', content: 'successText' },
  warmup: { surface: 'warmupSoft', border: 'warmupBorder', content: 'warmupText' },
  failure: { surface: 'failureSoft', border: 'failureBorder', content: 'failureText' },
};

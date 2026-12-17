import { z } from 'zod';

import { isValidTimeZone } from '@/utils/dates';
import { parseInteger } from '@/utils/number';

/** Limites da API (altura de 50 a 300 cm; descanso > 0; meta ≥ 0) e tetos de bom senso do app. */
export const HEIGHT_MIN_CM = 50;
export const HEIGHT_MAX_CM = 300;
export const REST_MAX_SECONDS = 3600;
export const CARDIO_GOAL_MAX_MINUTES = 10_080;
/** Limite da API para o nome (o mesmo vale no cadastro). */
export const NAME_MAX_LENGTH = 100;

interface IntegerFieldOptions {
  min: number;
  max: number;
  requiredMessage: string;
  rangeMessage: string;
}

/** Campo numérico obrigatório: texto do `TextInput` → inteiro dentro da faixa. */
function requiredInteger({ min, max, requiredMessage, rangeMessage }: IntegerFieldOptions) {
  return z.string().transform((text, ctx) => {
    if (!text.trim()) {
      ctx.addIssue({ code: 'custom', message: requiredMessage });
      return z.NEVER;
    }
    const value = parseInteger(text);
    if (value === null || value < min || value > max) {
      ctx.addIssue({ code: 'custom', message: rangeMessage });
      return z.NEVER;
    }
    return value;
  });
}

export const profileSchema = z.object({
  // Opcional: vazio (ou só espaços) vai como `null`.
  name: z
    .string()
    .trim()
    .max(NAME_MAX_LENGTH, `O nome pode ter no máximo ${NAME_MAX_LENGTH} caracteres.`)
    .transform((text): string | null => text || null),
  // Opcional: vazio vai como `null`.
  heightCm: z.string().transform((text, ctx): number | null => {
    if (!text.trim()) {
      return null;
    }
    const value = parseInteger(text);
    if (value === null || value < HEIGHT_MIN_CM || value > HEIGHT_MAX_CM) {
      ctx.addIssue({
        code: 'custom',
        message: `Informe a altura em cm, entre ${HEIGHT_MIN_CM} e ${HEIGHT_MAX_CM}.`,
      });
      return z.NEVER;
    }
    return value;
  }),
  defaultRestTimeSeconds: requiredInteger({
    min: 1,
    max: REST_MAX_SECONDS,
    requiredMessage: 'Informe o descanso padrão.',
    rangeMessage: `Informe o descanso em segundos, de 1 a ${REST_MAX_SECONDS}.`,
  }),
  weeklyCardioGoalMinutes: requiredInteger({
    min: 0,
    max: CARDIO_GOAL_MAX_MINUTES,
    requiredMessage: 'Informe a meta semanal (0 para nenhuma).',
    rangeMessage: 'Informe a meta em minutos, de 0 a 10.080 (uma semana).',
  }),
  timeZone: z
    .string()
    .trim()
    .transform((text, ctx) => {
      if (!text) {
        ctx.addIssue({ code: 'custom', message: 'Informe o fuso horário.' });
        return z.NEVER;
      }
      if (!isValidTimeZone(text)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Fuso inválido. Use o formato Região/Cidade, ex.: America/Sao_Paulo.',
        });
        return z.NEVER;
      }
      return text;
    }),
});

/** O que o formulário guarda (texto). */
export type ProfileFormInput = z.input<typeof profileSchema>;
/** O que vai para a API (`UpsertUserProfileRequest`). */
export type ProfileFormValues = z.output<typeof profileSchema>;

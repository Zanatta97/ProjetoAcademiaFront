import { z } from 'zod';

import { parseBrazilianDate, toDateOnly } from '@/utils/dates';
import { countDecimalPlaces, parseDecimal } from '@/utils/number';

/** Mesmos limites da API: peso maior que 0 e até 500 kg, com até 2 casas (`decimal(6,2)`). */
export const WEIGHT_MAX_KG = 500;
const WEIGHT_MAX_DECIMALS = 2;

/**
 * Formulário de novo registro de peso. Os campos são texto (como no `TextInput`) e saem
 * convertidos para o contrato: data `DD/MM/AAAA` → `YYYY-MM-DD`, peso `"82,5"` → `82.5`.
 *
 * `today` é parâmetro para o teste fixar o dia; no app é o dia local do aparelho.
 */
export function createWeightEntrySchema(today: () => string = () => toDateOnly()) {
  return z.object({
    entryDate: z.string().transform((text, ctx) => {
      if (!text.trim()) {
        ctx.addIssue({ code: 'custom', message: 'Informe a data.' });
        return z.NEVER;
      }
      const date = parseBrazilianDate(text);
      if (!date) {
        ctx.addIssue({ code: 'custom', message: 'Informe a data no formato DD/MM/AAAA.' });
        return z.NEVER;
      }
      // `YYYY-MM-DD` compara como texto na ordem do calendário.
      if (date > today()) {
        ctx.addIssue({ code: 'custom', message: 'A data não pode ser no futuro.' });
        return z.NEVER;
      }
      return date;
    }),
    weight: z.string().transform((text, ctx) => {
      if (!text.trim()) {
        ctx.addIssue({ code: 'custom', message: 'Informe o peso.' });
        return z.NEVER;
      }
      const weight = parseDecimal(text);
      if (weight === null || weight <= 0 || weight > WEIGHT_MAX_KG) {
        ctx.addIssue({
          code: 'custom',
          message: `Informe um peso maior que 0 e até ${WEIGHT_MAX_KG} kg.`,
        });
        return z.NEVER;
      }
      if (countDecimalPlaces(text) > WEIGHT_MAX_DECIMALS) {
        ctx.addIssue({ code: 'custom', message: 'Use no máximo 2 casas decimais.' });
        return z.NEVER;
      }
      return weight;
    }),
  });
}

export const weightEntrySchema = createWeightEntrySchema();

/** O que o formulário guarda (texto). */
export type WeightEntryFormInput = z.input<typeof weightEntrySchema>;
/** O que vai para a API. */
export type WeightEntryFormValues = z.output<typeof weightEntrySchema>;

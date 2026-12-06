/** Períodos do progresso: até hoje, contando para trás. */
import type { DateRange } from '../types';

export type PeriodId = '4w' | '3m' | '6m' | '1y';

export interface Period {
  id: PeriodId;
  label: string;
}

export const PERIODS: readonly Period[] = [
  { id: '4w', label: '4 semanas' },
  { id: '3m', label: '3 meses' },
  { id: '6m', label: '6 meses' },
  { id: '1y', label: '1 ano' },
];

export const DEFAULT_PERIOD: PeriodId = '3m';

const MONTHS_BACK: Record<Exclude<PeriodId, '4w'>, number> = { '3m': 3, '6m': 6, '1y': 12 };

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad = (value: number): string => String(value).padStart(2, '0');

export function isPeriodId(value: unknown): value is PeriodId {
  return PERIODS.some((period) => period.id === value);
}

/**
 * Datas do período terminando em `today` (inclusive). 4 semanas são 28 dias contando hoje; meses
 * recuam no calendário a partir do dia seguinte (3 meses até 05/12 começa em 06/09). Dia que não
 * existe no mês de destino (31/02) vira o último dia do mês.
 */
export function periodRange(id: PeriodId, today: string): DateRange {
  const match = DATE_ONLY_PATTERN.exec(today);
  if (!match) {
    throw new Error(`Data inválida: "${today}" (esperado YYYY-MM-DD).`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);

  let start: Date;
  if (id === '4w') {
    start = new Date(Date.UTC(year, month, day - 27));
  } else {
    const targetMonth = month - MONTHS_BACK[id];
    const lastDay = new Date(Date.UTC(year, targetMonth + 1, 0)).getUTCDate();
    start = new Date(Date.UTC(year, targetMonth, Math.min(day, lastDay) + 1));
  }

  const startDate = `${start.getUTCFullYear()}-${pad(start.getUTCMonth() + 1)}-${pad(start.getUTCDate())}`;
  return { startDate, endDate: today };
}

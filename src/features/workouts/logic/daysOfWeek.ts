/**
 * `DaysOfWeek` da API: enum `[Flags]` que o ASP.NET serializa como texto, com os nomes separados por
 * vírgula (`"Monday, Wednesday"`) e `"None"` sem dia. O app trabalha com `DayOfWeek[]`, sempre de
 * segunda a domingo.
 */

/** Ordem do app: a semana começa na segunda (como o dashboard). */
export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type DayOfWeek = (typeof DAYS_OF_WEEK)[number];

/** Valor da API sem nenhum dia. */
export const NO_DAYS = 'None';

export const dayOfWeekShortLabels: Record<DayOfWeek, string> = {
  Monday: 'Seg',
  Tuesday: 'Ter',
  Wednesday: 'Qua',
  Thursday: 'Qui',
  Friday: 'Sex',
  Saturday: 'Sáb',
  Sunday: 'Dom',
};

export const dayOfWeekLabels: Record<DayOfWeek, string> = {
  Monday: 'Segunda',
  Tuesday: 'Terça',
  Wednesday: 'Quarta',
  Thursday: 'Quinta',
  Friday: 'Sexta',
  Saturday: 'Sábado',
  Sunday: 'Domingo',
};

/** Bit de cada dia no enum da API (`Sunday = 1` … `Saturday = 64`). */
const FLAG_BITS: Record<DayOfWeek, number> = {
  Sunday: 1,
  Monday: 2,
  Tuesday: 4,
  Wednesday: 8,
  Thursday: 16,
  Friday: 32,
  Saturday: 64,
};

/** `Date.getDay()` (0 = domingo) → dia do enum. */
const BY_JS_DAY: readonly DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function isDayOfWeek(value: string): value is DayOfWeek {
  return (DAYS_OF_WEEK as readonly string[]).includes(value);
}

/** Remove repetidos e põe de segunda a domingo. */
export function sortDays(days: readonly DayOfWeek[]): DayOfWeek[] {
  return DAYS_OF_WEEK.filter((day) => days.includes(day));
}

/**
 * Valor da API → dias, de segunda a domingo. Aceita o texto do `[Flags]` (`"Monday, Wednesday"`,
 * `"None"`) e, por segurança, o número do enum (caso a API passe a serializá-lo como `int`).
 * Nome desconhecido é ignorado.
 */
export function parseDaysOfWeek(value: string | number | null | undefined): DayOfWeek[] {
  if (typeof value === 'number') {
    return DAYS_OF_WEEK.filter((day) => (value & FLAG_BITS[day]) !== 0);
  }
  if (!value) {
    return [];
  }

  const text = value.trim();
  if (/^\d+$/.test(text)) {
    return parseDaysOfWeek(Number(text));
  }

  const names = text.split(',').map((part) => part.trim());
  return sortDays(names.filter(isDayOfWeek));
}

/** Dias → texto do `[Flags]` que a API aceita (`"Monday, Wednesday"`; sem dia, `"None"`). */
export function formatDaysOfWeek(days: readonly DayOfWeek[]): string {
  const sorted = sortDays(days);
  return sorted.length > 0 ? sorted.join(', ') : NO_DAYS;
}

/** Dia da semana de uma data, no calendário do aparelho. */
export function getDayOfWeek(date: Date): DayOfWeek {
  return BY_JS_DAY[date.getDay()] ?? 'Sunday';
}

/** A ficha está planejada para o dia da `date`? */
export function isPlannedFor(
  daysOfWeek: string | number | readonly DayOfWeek[] | null | undefined,
  date: Date,
): boolean {
  const days = Array.isArray(daysOfWeek)
    ? (daysOfWeek as readonly DayOfWeek[])
    : parseDaysOfWeek(daysOfWeek as string | number | null | undefined);
  return days.includes(getDayOfWeek(date));
}

/**
 * Resumo para leitura: `"Seg, Qua e Sex"`, `"Todos os dias"` ou `"Sem dia fixo"`.
 * Com `long`, usa os nomes inteiros (leitor de tela).
 */
export function describeDays(days: readonly DayOfWeek[], { long = false } = {}): string {
  const sorted = sortDays(days);
  if (sorted.length === 0) {
    return 'Sem dia fixo';
  }
  if (sorted.length === DAYS_OF_WEEK.length) {
    return 'Todos os dias';
  }

  const labels = sorted.map((day) => (long ? dayOfWeekLabels[day] : dayOfWeekShortLabels[day]));
  if (labels.length === 1) {
    return labels[0] ?? '';
  }
  return `${labels.slice(0, -1).join(', ')} e ${labels.at(-1) ?? ''}`;
}

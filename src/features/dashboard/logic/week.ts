/**
 * Semana do dashboard: de segunda a domingo, no fuso do perfil (planejamento geral, "Semana do
 * dashboard"). As datas são `DateOnly` (`YYYY-MM-DD`); a conta é feita em UTC para o horário de
 * verão não empurrar um dia para o vizinho.
 */
import { DAYS_OF_WEEK, type DayOfWeek } from '@/features/workouts/logic/daysOfWeek';
import { toDateOnly } from '@/utils/dates';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (value: number): string => String(value).padStart(2, '0');

function toUtc(dateOnly: string): Date {
  const match = DATE_ONLY_PATTERN.exec(dateOnly);
  if (!match) {
    throw new Error(`Data inválida: "${dateOnly}" (esperado YYYY-MM-DD).`);
  }
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
}

function fromUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** `YYYY-MM-DD` somado de `days` dias (negativo recua). */
export function addDays(dateOnly: string, days: number): string {
  const date = toUtc(dateOnly);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** Dia da semana de um `YYYY-MM-DD`, sem depender do fuso do aparelho. */
export function dayOfWeekOf(dateOnly: string): DayOfWeek {
  // `getUTCDay`: 0 = domingo. `DAYS_OF_WEEK` começa na segunda.
  const index = (toUtc(dateOnly).getUTCDay() + 6) % 7;
  return DAYS_OF_WEEK[index] ?? 'Monday';
}

/** Segunda-feira da semana que contém a data. */
export function mondayOf(dateOnly: string): string {
  const index = DAYS_OF_WEEK.indexOf(dayOfWeekOf(dateOnly));
  return addDays(dateOnly, -index);
}

/**
 * Hoje (`YYYY-MM-DD`) no fuso IANA informado (o do perfil, que vem na resposta do dashboard). Fuso
 * inválido ou `Intl` sem suporte a fuso: o dia do aparelho.
 */
export function todayInTimeZone(timeZone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const part = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((item) => item.type === type)?.value;
    const year = part('year');
    const month = part('month');
    const day = part('day');
    if (year && month && day) {
      return `${year}-${month}-${day}`;
    }
  } catch {
    // Fuso desconhecido: cai no dia do aparelho.
  }
  return toDateOnly(now);
}

/**
 * Segunda da semana seguinte, sem passar da semana atual: chegar nela devolve `null` (que é como a
 * tela pede a semana atual). Sem saber a atual, só avança.
 */
export function nextWeekStart(
  selected: string,
  currentWeekStart: string | undefined,
): string | null {
  const next = addDays(selected, 7);
  if (currentWeekStart && next >= currentWeekStart) {
    return null;
  }
  return next;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Semanas inteiras entre duas segundas: `weeksBetween('2026-11-16', '2026-11-30')` = 2. */
export function weeksBetween(from: string, to: string): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / WEEK_MS);
}

/** Legenda da semana mostrada: `Esta semana`, `Semana passada`, `Há 3 semanas`. */
export function describeWeekOffset(weeksAgo: number): string {
  if (weeksAgo <= 0) {
    return 'Esta semana';
  }
  return weeksAgo === 1 ? 'Semana passada' : `Há ${weeksAgo} semanas`;
}

const MONTHS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function dayAndMonth(dateOnly: string): { day: number; month: string; year: number } {
  const date = toUtc(dateOnly);
  return {
    day: date.getUTCDate(),
    month: MONTHS[date.getUTCMonth()] ?? '',
    year: date.getUTCFullYear(),
  };
}

/**
 * Período da semana: `1–7 dez`; virando o mês, `29 nov – 5 dez`; virando o ano,
 * `29 dez 2026 – 4 jan 2027`.
 */
export function formatWeekRange(weekStart: string, weekEnd: string): string {
  const start = dayAndMonth(weekStart);
  const end = dayAndMonth(weekEnd);

  if (start.year !== end.year) {
    return `${start.day} ${start.month} ${start.year} – ${end.day} ${end.month} ${end.year}`;
  }
  if (start.month !== end.month) {
    return `${start.day} ${start.month} – ${end.day} ${end.month}`;
  }
  return `${start.day}–${end.day} ${end.month}`;
}

/** Saudação curta pela hora do aparelho. */
export function greeting(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'Bom dia';
  }
  if (hour >= 12 && hour < 18) {
    return 'Boa tarde';
  }
  return 'Boa noite';
}

/** Primeiro nome (a primeira palavra); `null` sem nome ou só com espaços. */
export function firstName(name: string | null | undefined): string | null {
  const first = name?.trim().split(/\s+/)[0];
  return first || null;
}

/** Saudação com o primeiro nome: `Boa noite, Samuel!`; sem nome, `Boa noite!`. */
export function greetingFor(hour: number, name: string | null | undefined): string {
  const first = firstName(name);
  return first ? `${greeting(hour)}, ${first}!` : `${greeting(hour)}!`;
}

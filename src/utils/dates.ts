/**
 * Datas do app, sem biblioteca: `Intl` do Hermes para formatar e funções próprias para o contrato.
 *
 * - `DateTimeOffset` da API ↔ string ISO 8601 (`toIsoString`).
 * - `DateOnly` da API ↔ `"YYYY-MM-DD"` no fuso do aparelho (`toDateOnly` / `parseDateOnly`).
 */

const LOCALE = 'pt-BR';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

const pad = (value: number): string => String(value).padStart(2, '0');

/** Instante em ISO 8601 (UTC), formato que a API aceita para `DateTimeOffset`. */
export function toIsoString(date: Date = new Date()): string {
  return date.toISOString();
}

/** Dia local em `YYYY-MM-DD`. Usa o calendário do aparelho, não o UTC. */
export function toDateOnly(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `YYYY-MM-DD` para meia-noite local daquele dia. Lança erro se o texto não for uma data válida. */
export function parseDateOnly(value: string): Date {
  const match = DATE_ONLY_PATTERN.exec(value);
  if (!match) {
    throw new Error(`Data inválida: "${value}" (esperado YYYY-MM-DD).`);
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  // `new Date` aceita 31/02 e "transborda" para março: aqui isso é erro.
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`Data inválida: "${value}".`);
  }
  return date;
}

const BRAZILIAN_DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;

/**
 * Data digitada como `DD/MM/AAAA` para `YYYY-MM-DD` (o `DateOnly` da API). Dia e mês aceitam um
 * dígito (`5/1/2027`). Texto fora do formato ou data inexistente (31/02) devolve `null`.
 */
export function parseBrazilianDate(text: string): string | null {
  const match = BRAZILIAN_DATE_PATTERN.exec(text.trim());
  if (!match) {
    return null;
  }
  const value = `${match[3]}-${pad(Number(match[2]))}-${pad(Number(match[1]))}`;
  try {
    parseDateOnly(value);
  } catch {
    return null;
  }
  return value;
}

/** Fuso padrão quando o aparelho não informa o próprio. */
export const FALLBACK_TIME_ZONE = 'America/Sao_Paulo';

/** Fuso IANA do aparelho (ex.: `America/Sao_Paulo`). */
export function getDeviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || FALLBACK_TIME_ZONE;
  } catch {
    return FALLBACK_TIME_ZONE;
  }
}

/** `true` quando o `Intl` reconhece o identificador IANA (ex.: `America/Sao_Paulo`). */
export function isValidTimeZone(timeZone: string): boolean {
  if (!timeZone.trim()) {
    return false;
  }
  try {
    new Intl.DateTimeFormat(LOCALE, { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** Aceita `Date`, ISO 8601 ou `YYYY-MM-DD` (este como dia local, sem deslocar pelo fuso). */
function toDate(value: Date | string): Date {
  if (value instanceof Date) {
    return value;
  }
  return DATE_ONLY_PATTERN.test(value) ? parseDateOnly(value) : new Date(value);
}

const formatters = {
  date: new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' }),
  shortDate: new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: '2-digit' }),
  time: new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' }),
  dateTime: new Intl.DateTimeFormat(LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }),
  weekday: new Intl.DateTimeFormat(LOCALE, { weekday: 'long' }),
  longDate: new Intl.DateTimeFormat(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }),
};

/** `05/12/2026` */
export function formatDate(value: Date | string): string {
  return formatters.date.format(toDate(value));
}

/** `05/12` */
export function formatShortDate(value: Date | string): string {
  return formatters.shortDate.format(toDate(value));
}

/** `20:30` */
export function formatTime(value: Date | string): string {
  return formatters.time.format(toDate(value));
}

/** `05/12/2026, 20:30` */
export function formatDateTime(value: Date | string): string {
  return formatters.dateTime.format(toDate(value));
}

/** `sábado` */
export function formatWeekday(value: Date | string): string {
  return formatters.weekday.format(toDate(value));
}

/** `sábado, 5 de dezembro` */
export function formatLongDate(value: Date | string): string {
  return formatters.longDate.format(toDate(value));
}

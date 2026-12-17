const LOCALE = 'pt-BR';

const weightFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export interface FormatWeightOptions {
  /** Acrescenta " kg". Padrão: `true`. */
  unit?: boolean;
}

/** Carga em kg com vírgula decimal: `82,5 kg`, `1.250 kg`, `20 kg`. */
export function formatWeight(kg: number, { unit = true }: FormatWeightOptions = {}): string {
  const value = weightFormatter.format(kg);
  return unit ? `${value} kg` : value;
}

const pad = (value: number): string => String(value).padStart(2, '0');

/**
 * Duração a partir de segundos: `mm:ss` abaixo de uma hora (`01:30`), `h:mm:ss` a partir dela
 * (`1:05:09`). Fração é truncada e valor negativo vira zero (relógio do aparelho ajustado).
 */
export function formatDuration(totalSeconds: number): string {
  const seconds = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${pad(minutes)}:${pad(rest)}`;
}

/** Número com vírgula decimal e até `maxDecimals` casas: `24.21` → `24,2` (padrão: 1 casa). */
export function formatDecimal(value: number, maxDecimals = 1): string {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

/**
 * Número curto para eixo de gráfico: `850`, `1,5 mil`, `12 mil`. Até 999 fica inteiro; acima,
 * em milhares com uma casa.
 */
export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return '0';
  }
  if (Math.abs(value) < 1000) {
    return formatDecimal(Math.round(value), 0);
  }
  return `${formatDecimal(value / 1000, 1)} mil`;
}

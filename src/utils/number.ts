const INTEGER_PATTERN = /^\d+$/;

// Parte inteira e, opcionalmente, uma vírgula ou um ponto seguido de casas decimais.
const DECIMAL_PATTERN = /^(\d+)(?:[.,](\d+))?$/;

/**
 * Número digitado pelo usuário, com vírgula ou ponto decimal: `"82,5"` → `82.5`.
 * Sem sinal, sem separador de milhar. Texto vazio ou inválido devolve `null`.
 */
export function parseDecimal(text: string): number | null {
  const match = DECIMAL_PATTERN.exec(text.trim());
  if (!match) {
    return null;
  }
  const value = Number(match[2] ? `${match[1]}.${match[2]}` : match[1]);
  return Number.isFinite(value) ? value : null;
}

/** Inteiro não negativo digitado pelo usuário: `"90"` → `90`. Texto vazio ou inválido → `null`. */
export function parseInteger(text: string): number | null {
  const value = text.trim();
  if (!INTEGER_PATTERN.test(value)) {
    return null;
  }
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/** Quantidade de casas decimais de um texto já validado por `parseDecimal`. */
export function countDecimalPlaces(text: string): number {
  const match = DECIMAL_PATTERN.exec(text.trim());
  return match?.[2]?.length ?? 0;
}

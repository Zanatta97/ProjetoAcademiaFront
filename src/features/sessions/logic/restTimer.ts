/**
 * Timer de descanso. Não existe contador: o app guarda o instante de fim (`restEndsAt`) e a tela
 * calcula o que falta a cada tique. Assim o descanso continua certo com o app em segundo plano,
 * com a tela bloqueada ou depois de o app ser morto (planejamento geral, "Tempo em segundo plano").
 */

export type Instant = Date | string | number;

const toMillis = (value: Instant): number =>
  value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);

/** Fim do descanso que começa agora. */
export function restEndsAtFrom(now: Instant, restSeconds: number): Date {
  return new Date(toMillis(now) + Math.max(0, restSeconds) * 1000);
}

/**
 * Segundos que faltam, arredondados para cima (o display mostra `00:01` até o último instante, e
 * `00:00` só quando acabou). Sem descanso ou já terminado: `0`.
 */
export function remainingSeconds(restEndsAt: Instant | null, now: Instant): number {
  if (restEndsAt === null) {
    return 0;
  }
  const diff = toMillis(restEndsAt) - toMillis(now);
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

/** O descanso acabou? Sem descanso (`null`) não há o que terminar: `false`. */
export function isFinished(restEndsAt: Instant | null, now: Instant): boolean {
  return restEndsAt !== null && toMillis(restEndsAt) <= toMillis(now);
}

/**
 * Soma ou subtrai tempo do descanso (−15 s, +15 s). Somar a um descanso já terminado conta a partir
 * de agora; subtrair nunca leva o fim para antes de agora (o descanso só termina).
 */
export function adjust(restEndsAt: Instant, deltaSeconds: number, now: Instant): Date {
  const nowMs = toMillis(now);
  const base = Math.max(toMillis(restEndsAt), nowMs);
  return new Date(Math.max(nowMs, base + deltaSeconds * 1000));
}

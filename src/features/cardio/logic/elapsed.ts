/**
 * Tempo do cardio, sempre calculado de `startedAt` (nada é contado): o cronômetro continua certo
 * depois de o app ir para o segundo plano ou ser morto.
 */

export type Instant = Date | string | number;

const toMillis = (value: Instant): number =>
  value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);

/** Segundos inteiros entre o início e `now`. Relógio voltou para antes do início: zero. */
export function elapsedSeconds(startedAt: Instant, now: Instant): number {
  const diff = toMillis(now) - toMillis(startedAt);
  return Number.isFinite(diff) && diff > 0 ? Math.floor(diff / 1000) : 0;
}

const pad = (value: number): string => String(value).padStart(2, '0');

/** Cronômetro grande: sempre `h:mm:ss` (`0:05:09`, `1:30:00`). */
export function formatClock(totalSeconds: number): string {
  const seconds = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}:${pad(minutes)}:${pad(seconds % 60)}`;
}

/** Duração em texto curto: `45 min`, `1 h 05 min`, `30 s`. */
export function formatCardioDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  if (seconds < 60) {
    return `${seconds} s`;
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours} h ${pad(minutes)} min` : `${minutes} min`;
}

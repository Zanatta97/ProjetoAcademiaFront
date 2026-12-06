/** Série do gráfico de progresso de um exercício. */
import type { ExerciseProgressPoint } from '../types';

export interface ProgressSeriesPoint {
  date: string;
  /** `dd/mm`. */
  label: string;
  /** Carga da melhor série do dia. */
  weightKg: number;
  reps: number;
  /**
   * Carga × repetições **da melhor série do dia**. A API não devolve o volume do exercício por dia
   * (só a melhor série), então este é o máximo que dá para mostrar.
   */
  bestSetVolumeKg: number;
}

/** A primeira é melhor? Maior carga; com a mesma carga, mais repetições (regra da API). */
export function isBetterSet(
  candidate: Pick<ExerciseProgressPoint, 'weightKg' | 'reps'>,
  current: Pick<ExerciseProgressPoint, 'weightKg' | 'reps'>,
): boolean {
  return (
    candidate.weightKg > current.weightKg ||
    (candidate.weightKg === current.weightKg && candidate.reps > current.reps)
  );
}

/**
 * Melhor série de cada dia, em ordem cronológica. A API já manda um ponto por dia; agrupar de novo
 * protege contra dois pontos na mesma data (e a ordem vira responsabilidade do app).
 */
export function bestByDay(points: readonly ExerciseProgressPoint[]): ExerciseProgressPoint[] {
  const byDate = new Map<string, ExerciseProgressPoint>();
  for (const point of points) {
    const current = byDate.get(point.recordedDate);
    if (!current || isBetterSet(point, current)) {
      byDate.set(point.recordedDate, point);
    }
  }
  return [...byDate.values()].sort((a, b) => a.recordedDate.localeCompare(b.recordedDate));
}

/** Pontos do gráfico de linha: melhor carga por dia (e o volume dessa série). */
export function buildProgressSeries(
  points: readonly ExerciseProgressPoint[],
): ProgressSeriesPoint[] {
  return bestByDay(points).map((point) => ({
    date: point.recordedDate,
    label: `${point.recordedDate.slice(8, 10)}/${point.recordedDate.slice(5, 7)}`,
    weightKg: point.weightKg,
    reps: point.reps,
    bestSetVolumeKg: Math.round(point.weightKg * point.reps * 100) / 100,
  }));
}

/** Melhor série do período (`null` sem pontos). */
export function bestOverall(
  points: readonly ExerciseProgressPoint[],
): ExerciseProgressPoint | null {
  let best: ExerciseProgressPoint | null = null;
  for (const point of points) {
    if (!best || isBetterSet(point, best)) {
      best = point;
    }
  }
  return best;
}

/** Série do gráfico de progresso de um exercício. */
import {
  comparableLoad,
  loadGroupOf,
  toVolumeKg,
  type Load,
  type LoadGroup,
} from '@/features/sessions/weightTypes';

import type { ExerciseProgressPoint } from '../types';

export interface ProgressSeriesPoint extends Load {
  date: string;
  /** `dd/mm`. */
  label: string;
  /** Carga da melhor série do dia na unidade do gráfico: kg (libra convertida) ou placas. */
  chartValue: number;
  reps: number;
  /**
   * Carga × repetições **da melhor série do dia**. A API não devolve o volume do exercício por dia
   * (só a melhor série), então este é o máximo que dá para mostrar.
   */
  bestSetVolumeKg: number;
}

type ComparableSet = Pick<ExerciseProgressPoint, 'weight' | 'weightType' | 'weightKg' | 'reps'>;

/**
 * A primeira é melhor? Maior carga; com a mesma carga, mais repetições (regra da API). Só faz
 * sentido entre cargas do mesmo grupo (`LoadGroup`): placa não se compara com kg.
 */
export function isBetterSet(candidate: ComparableSet, current: ComparableSet): boolean {
  const candidateLoad = comparableLoad(candidate);
  const currentLoad = comparableLoad(current);
  return (
    candidateLoad > currentLoad || (candidateLoad === currentLoad && candidate.reps > current.reps)
  );
}

const inGroup = (points: readonly ExerciseProgressPoint[], group: LoadGroup) =>
  points.filter((point) => loadGroupOf(point.weightType) === group);

/**
 * Grupos de carga com registro, do usado mais recentemente para o outro. Empate no último dia: kg e
 * lb primeiro.
 */
export function loadGroupsByRecency(points: readonly ExerciseProgressPoint[]): LoadGroup[] {
  const lastDate = new Map<LoadGroup, string>();
  for (const point of points) {
    const group = loadGroupOf(point.weightType);
    if (point.recordedDate > (lastDate.get(group) ?? '')) {
      lastDate.set(group, point.recordedDate);
    }
  }
  return (['mass', 'plate'] as const)
    .filter((group) => lastDate.has(group))
    .sort((a, b) => (lastDate.get(b) ?? '').localeCompare(lastDate.get(a) ?? ''));
}

/**
 * Melhor série de cada dia no grupo de carga, em ordem cronológica. A API já manda um ponto por dia
 * e grupo; agrupar de novo protege contra dois pontos na mesma data (e a ordem vira
 * responsabilidade do app).
 */
export function bestByDay(
  points: readonly ExerciseProgressPoint[],
  group: LoadGroup,
): ExerciseProgressPoint[] {
  const byDate = new Map<string, ExerciseProgressPoint>();
  for (const point of inGroup(points, group)) {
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
  group: LoadGroup,
): ProgressSeriesPoint[] {
  return bestByDay(points, group).map((point) => ({
    date: point.recordedDate,
    label: `${point.recordedDate.slice(8, 10)}/${point.recordedDate.slice(5, 7)}`,
    weight: point.weight,
    weightType: point.weightType,
    chartValue: comparableLoad(point),
    reps: point.reps,
    bestSetVolumeKg: Math.round(toVolumeKg(point) * point.reps * 100) / 100,
  }));
}

/** Melhor série do período no grupo de carga (`null` sem pontos). */
export function bestOverall(
  points: readonly ExerciseProgressPoint[],
  group: LoadGroup,
): ExerciseProgressPoint | null {
  let best: ExerciseProgressPoint | null = null;
  for (const point of inGroup(points, group)) {
    if (!best || isBetterSet(point, best)) {
      best = point;
    }
  }
  return best;
}

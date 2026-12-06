/** Série do gráfico de peso. */
import type { WeightEntryResponse } from '../types';

export interface WeightPoint {
  date: string;
  /** `dd/mm`. */
  label: string;
  weightKg: number;
}

/**
 * Registros carregados (a API manda do mais recente para o mais antigo) em ordem cronológica, um
 * por dia: com dois registros no mesmo dia, vale o que veio primeiro na lista (o mais recente).
 */
export function buildWeightSeries(entries: readonly WeightEntryResponse[]): WeightPoint[] {
  const byDate = new Map<string, number>();
  for (const entry of entries) {
    if (!byDate.has(entry.entryDate)) {
      byDate.set(entry.entryDate, entry.weight);
    }
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, weightKg]) => ({
      date,
      label: `${date.slice(8, 10)}/${date.slice(5, 7)}`,
      weightKg,
    }));
}

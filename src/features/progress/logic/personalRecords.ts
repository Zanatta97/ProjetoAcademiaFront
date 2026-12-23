/**
 * Recordes pessoais **aproximados** dentro do período, só para marcar no gráfico.
 *
 * Mesma regra da API (planejamento geral, "Recorde pessoal"): série de `Working` ou `Drop` (a API
 * já filtra os pontos assim) com carga maior que a melhor anterior; com a mesma carga, mais
 * repetições. A primeira vez não conta. Kg/lb e placas têm recordes separados.
 *
 * É aproximação porque o app só enxerga o período pedido e a melhor série de cada dia: o primeiro
 * ponto do período nunca é marcado (pode ter sido PR) e um dia que só empatou com um recorde de
 * antes do período pode aparecer marcado. O recorde oficial é o `isPersonalRecord` de cada série,
 * mostrado no histórico de treinos.
 */
import type { LoadGroup } from '@/features/sessions/weightTypes';

import type { ExerciseProgressPoint } from '../types';
import { bestByDay, isBetterSet } from './chartSeries';

/** Datas (`YYYY-MM-DD`) dos dias com recorde no período, no grupo de carga. */
export function detectPersonalRecords(
  points: readonly ExerciseProgressPoint[],
  group: LoadGroup,
): Set<string> {
  const records = new Set<string>();
  let best: ExerciseProgressPoint | null = null;

  for (const point of bestByDay(points, group)) {
    if (!best) {
      best = point;
      continue;
    }
    if (isBetterSet(point, best)) {
      records.add(point.recordedDate);
      best = point;
    }
  }
  return records;
}

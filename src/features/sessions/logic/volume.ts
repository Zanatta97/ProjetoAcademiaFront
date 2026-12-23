import { countsAsVolume, type SetType } from '@/features/workouts/setTypes';

import { toVolumeKg, type Load } from '../weightTypes';

export interface VolumeSet extends Load {
  setType: SetType;
  reps: number;
}

/**
 * Volume em kg: soma de carga × repetições das séries que contam como volume (`Working` e `Drop`).
 * Aquecimento e preparação ficam fora, libra é convertida e a placa vale 5 kg, como na API.
 * Arredonda para 2 casas (o `decimal(6,2)` da API) para não exibir resíduo de ponto flutuante.
 */
export function totalVolume(sets: readonly VolumeSet[]): number {
  const total = sets.reduce(
    (sum, set) => (countsAsVolume(set.setType) ? sum + toVolumeKg(set) * set.reps : sum),
    0,
  );
  return Math.round(total * 100) / 100;
}

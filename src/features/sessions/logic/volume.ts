import { countsAsVolume, type SetType } from '@/features/workouts/setTypes';

export interface VolumeSet {
  setType: SetType;
  weightKg: number;
  reps: number;
}

/**
 * Volume em kg: soma de `weightKg × reps` das séries que contam como volume (`Working` e `Drop`).
 * Aquecimento e preparação ficam fora, como na API. Arredonda para 2 casas (o `decimal(6,2)` da API)
 * para não exibir resíduo de ponto flutuante.
 */
export function totalVolume(sets: readonly VolumeSet[]): number {
  const total = sets.reduce(
    (sum, set) => (countsAsVolume(set.setType) ? sum + set.weightKg * set.reps : sum),
    0,
  );
  return Math.round(total * 100) / 100;
}

/**
 * Tipo de peso (kg, lb, placas) num lugar só: rótulos, conversão, volume, comparação e formatação.
 * As contas espelham `WeightTypeExtensions` e `SessionSet.ComparableLoad` da API.
 */
import { formatWeight } from '@/utils/format';

/** `WeightType` da API (enum como texto), na ordem do enum. */
export const WEIGHT_TYPES = ['Kg', 'Lb', 'Plate'] as const;

export type WeightType = (typeof WEIGHT_TYPES)[number];

/** Sem histórico nem escolha do usuário. */
export const DEFAULT_WEIGHT_TYPE: WeightType = 'Kg';

/** Rótulo da unidade (seletor, dica do campo, leitor de tela). */
export const weightTypeLabels: Record<WeightType, string> = {
  Kg: 'kg',
  Lb: 'lb',
  Plate: 'placas',
};

/** Peso estimado de uma placa. Só no volume: o valor real varia por máquina. */
export const ESTIMATED_KG_PER_PLATE = 5;

export function isWeightType(value: unknown): value is WeightType {
  return (WEIGHT_TYPES as readonly unknown[]).includes(value);
}

/** Carga na unidade em que o usuário registrou. */
export interface Load {
  weight: number;
  weightType: WeightType;
}

/** Carga como a API devolve: com o valor em kg, `null` em placas. */
export interface RecordedLoad extends Load {
  weightKg: number | null;
}

/**
 * Carga em kg; `null` em placas (não há peso real). Libra: `valor × 0,45359237` em 2 casas, metade
 * para longe do zero. A conta é feita com inteiros para o arredondamento bater com o `decimal` da
 * API (a carga tem no máximo 2 casas).
 */
export function convertToKg({ weight, weightType }: Load): number | null {
  switch (weightType) {
    case 'Kg':
      return weight;
    case 'Lb':
      return Math.floor((Math.round(weight * 100) * 45_359_237 + 50_000_000) / 100_000_000) / 100;
    case 'Plate':
      return null;
  }
}

/** Carga em kg para o cálculo de volume: a placa vale 5 kg estimados. */
export function toVolumeKg(load: Load): number {
  return convertToKg(load) ?? load.weight * ESTIMATED_KG_PER_PLATE;
}

/** Cargas que se comparam entre si: kg com lb (em kg) e placa só com placa. */
export type LoadGroup = 'mass' | 'plate';

export const loadGroupLabels: Record<LoadGroup, string> = {
  mass: 'Kg e lb',
  plate: 'Placas',
};

export function loadGroupOf(weightType: WeightType): LoadGroup {
  return weightType === 'Plate' ? 'plate' : 'mass';
}

/** Valor usado para comparar cargas do mesmo grupo: kg, ou o número de placas. */
export function comparableLoad(load: RecordedLoad): number {
  return load.weightKg ?? load.weight;
}

/** `10 placas`, `1 placa`, `1,5 placa` (o plural começa em 2; zero também vai no plural). */
const plateUnit = (count: number): string => (count > 0 && count < 2 ? 'placa' : 'placas');

/** Carga na unidade registrada: `82,5 kg`, `100 lb`, `10 placas`. */
export function formatLoad({ weight, weightType }: Load): string {
  if (weightType === 'Kg') {
    return formatWeight(weight);
  }
  const unit = weightType === 'Lb' ? 'lb' : plateUnit(weight);
  return `${formatWeight(weight, { unit: false })} ${unit}`;
}

/** Carga que pode ter sido gravada no aparelho antes do tipo de peso existir (só `weightKg`). */
export interface LegacyLoad {
  weight?: number | null;
  weightType?: unknown;
  weightKg?: number | null;
}

/** Completa os campos novos de uma carga antiga: sem `weight`, vale o `weightKg`, em kg. */
export function normalizeLoad(raw: LegacyLoad): RecordedLoad {
  if (typeof raw.weight !== 'number') {
    const weightKg = raw.weightKg ?? 0;
    return { weight: weightKg, weightType: 'Kg', weightKg };
  }
  const load: Load = {
    weight: raw.weight,
    weightType: isWeightType(raw.weightType) ? raw.weightType : DEFAULT_WEIGHT_TYPE,
  };
  return { ...load, weightKg: raw.weightKg ?? convertToKg(load) };
}

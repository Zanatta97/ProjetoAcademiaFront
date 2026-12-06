import type { ColorToken } from '@/theme';

/** `SetType` da API (enum como texto), na ordem do enum. */
export const SET_TYPES = ['WarmUp', 'Feeder', 'Working', 'Drop'] as const;

export type SetType = (typeof SET_TYPES)[number];

export const setTypeLabels: Record<SetType, string> = {
  WarmUp: 'Aquecimento',
  Feeder: 'Preparação',
  Working: 'Trabalho',
  Drop: 'Drop',
};

/**
 * Cor semântica de cada tipo (seção Design do planejamento geral): aquecimento em `warmup`, drop em
 * `failure`, trabalho em `primary`. Preparação, que também não conta volume, fica neutra: `amber` é
 * do timer e do recorde pessoal.
 */
export const setTypeColors: Record<SetType, ColorToken> = {
  WarmUp: 'warmup',
  Feeder: 'textMuted',
  Working: 'primary',
  Drop: 'failure',
};

export function isSetType(value: string): value is SetType {
  return (SET_TYPES as readonly string[]).includes(value);
}

/** Rótulo em português; valor desconhecido (enum novo na API) aparece como veio. */
export function getSetTypeLabel(value: string): string {
  return isSetType(value) ? setTypeLabels[value] : value;
}

/** Cor do tipo; valor desconhecido fica neutro. */
export function getSetTypeColor(value: string): ColorToken {
  return isSetType(value) ? setTypeColors[value] : 'textMuted';
}

/** Volume conta só `Working` e `Drop` (planejamento geral). */
export function countsAsVolume(setType: SetType): boolean {
  return setType === 'Working' || setType === 'Drop';
}

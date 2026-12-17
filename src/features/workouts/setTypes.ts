import type { Tone } from '@/theme';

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
 * Tom de cada tipo: aquecimento em `warmup`, drop em `failure` e trabalho neutro, como no protótipo
 * (é o caso comum; a cor marca a exceção). Preparação, que não conta volume, fica apagada: `amber` é
 * do timer e do recorde pessoal.
 */
export const setTypeTones: Record<SetType, Tone> = {
  WarmUp: 'warmup',
  Feeder: 'muted',
  Working: 'neutral',
  Drop: 'failure',
};

export function isSetType(value: string): value is SetType {
  return (SET_TYPES as readonly string[]).includes(value);
}

/** Rótulo em português; valor desconhecido (enum novo na API) aparece como veio. */
export function getSetTypeLabel(value: string): string {
  return isSetType(value) ? setTypeLabels[value] : value;
}

/** Tom do tipo; valor desconhecido fica apagado. */
export function getSetTypeTone(value: string): Tone {
  return isSetType(value) ? setTypeTones[value] : 'muted';
}

/** Volume conta só `Working` e `Drop` (planejamento geral). */
export function countsAsVolume(setType: SetType): boolean {
  return setType === 'Working' || setType === 'Drop';
}

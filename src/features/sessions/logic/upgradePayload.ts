import type { SessionSetRequest } from '../types';
import { normalizeLoad, type LegacyLoad } from '../weightTypes';

type StoredSet = Omit<SessionSetRequest, 'weight' | 'weightType' | 'observations'> &
  LegacyLoad & { observations?: string | null };

const isCurrentFormat = (set: StoredSet): boolean =>
  typeof set.weight === 'number' &&
  set.weightType !== undefined &&
  set.observations !== undefined &&
  !('weightKg' in set);

function upgradeSet(stored: StoredSet): SessionSetRequest {
  const { weight: _weight, weightType: _type, weightKg: _kg, observations, ...rest } = stored;
  const load = normalizeLoad(stored);
  return {
    ...rest,
    weight: load.weight,
    weightType: load.weightType,
    observations: observations ?? null,
  };
}

/**
 * Treino que entrou na fila de envio numa versão antiga do app (séries só com `weightKg`) →
 * formato atual, em kg. Payload já atual volta como veio, então converter de novo não muda nada.
 */
export function upgradeWorkoutPayload(payload: unknown): unknown {
  const sets = (payload as { sets?: unknown } | null)?.sets;
  if (!Array.isArray(sets) || (sets as StoredSet[]).every(isCurrentFormat)) {
    return payload;
  }
  return {
    ...(payload as object),
    sets: (sets as StoredSet[]).map((set) => (isCurrentFormat(set) ? set : upgradeSet(set))),
  };
}

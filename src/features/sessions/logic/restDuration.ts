import { DEFAULT_REST_SECONDS } from '@/features/profile/logic/profileDefaults';

const isPositive = (value: number | null | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

/**
 * Descanso depois de uma série, em segundos: o do exercício na ficha; sem ele, o padrão do perfil
 * (o último gravado no aparelho); sem perfil, 90 s.
 */
export function resolveRestSeconds(
  exerciseRestSeconds: number | null | undefined,
  profileDefaultRestSeconds: number | null | undefined,
): number {
  if (isPositive(exerciseRestSeconds)) {
    return exerciseRestSeconds;
  }
  if (isPositive(profileDefaultRestSeconds)) {
    return profileDefaultRestSeconds;
  }
  return DEFAULT_REST_SECONDS;
}

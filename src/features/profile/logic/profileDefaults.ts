import { getDeviceTimeZone } from '@/utils/dates';

import type { ProfileFormInput } from '../schemas';
import type { UserProfileResponse } from '../types';

/**
 * Descanso padrão do domínio (o mesmo da API), para quando nem a ficha nem o perfil em cache
 * informam o descanso.
 */
export const DEFAULT_REST_SECONDS = 90;

/**
 * Valores iniciais do formulário a partir do perfil da API (salvo ou, antes do primeiro
 * salvamento, os padrões que a API devolve). Fuso vazio cai no do aparelho.
 */
export function toProfileFormInput(profile: UserProfileResponse): ProfileFormInput {
  return {
    // `??`: a API anterior ao campo não devolve o nome.
    name: profile.name ?? '',
    heightCm: profile.heightCm == null ? '' : String(profile.heightCm),
    defaultRestTimeSeconds: String(profile.defaultRestTimeSeconds),
    weeklyCardioGoalMinutes: String(profile.weeklyCardioGoalMinutes),
    timeZone: profile.timeZone || getDeviceTimeZone(),
  };
}

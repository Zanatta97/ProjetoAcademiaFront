import { getDeviceTimeZone } from '@/utils/dates';

import type { ProfileFormInput } from '../schemas';
import type { UserProfileResponse } from '../types';

/** Padrões do domínio (os mesmos da API) para o perfil que ainda não foi salvo. */
export const DEFAULT_REST_SECONDS = 90;
export const DEFAULT_CARDIO_GOAL_MINUTES = 0;

/**
 * Valores iniciais do formulário: os do perfil salvo, ou os padrões quando a API ainda não tem
 * perfil (`null`). O fuso padrão é o do aparelho.
 */
export function toProfileFormInput(profile: UserProfileResponse | null): ProfileFormInput {
  if (!profile) {
    return {
      heightCm: '',
      defaultRestTimeSeconds: String(DEFAULT_REST_SECONDS),
      weeklyCardioGoalMinutes: String(DEFAULT_CARDIO_GOAL_MINUTES),
      timeZone: getDeviceTimeZone(),
    };
  }
  return {
    heightCm: profile.heightCm == null ? '' : String(profile.heightCm),
    defaultRestTimeSeconds: String(profile.defaultRestTimeSeconds),
    weeklyCardioGoalMinutes: String(profile.weeklyCardioGoalMinutes),
    timeZone: profile.timeZone || getDeviceTimeZone(),
  };
}

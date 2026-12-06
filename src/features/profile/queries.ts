import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { cachedQuery, type Cached } from '@/lib/query/cachedQuery';

import { getBmi, getProfile, upsertProfile } from './api';
import type { UpsertUserProfileRequest, UserProfileResponse } from './types';

export const profileKeys = {
  all: ['profile'] as const,
  detail: () => [...profileKeys.all, 'detail'] as const,
  bmi: () => [...profileKeys.all, 'bmi'] as const,
};

/** Chaves do `api_cache`. */
export const PROFILE_CACHE_KEY = 'profile';
export const BMI_CACHE_KEY = 'profile:bmi';

/** Perfil (os padrões da API antes do primeiro salvamento), com fallback para o cache local. */
export function useProfileQuery() {
  return useQuery({
    queryKey: profileKeys.detail(),
    queryFn: ({ signal }) => cachedQuery(PROFILE_CACHE_KEY, () => getProfile(signal)),
  });
}

export interface UseBmiQueryOptions {
  /** Só consulta com altura informada: sem ela a API responde 400 e não há IMC. */
  enabled?: boolean;
}

/**
 * Peso mais recente e IMC (`null` sem peso, sem perfil ou sem altura), com fallback para o cache
 * local.
 */
export function useBmiQuery({ enabled = true }: UseBmiQueryOptions = {}) {
  return useQuery({
    queryKey: profileKeys.bmi(),
    queryFn: ({ signal }) => cachedQuery(BMI_CACHE_KEY, () => getBmi(signal)),
    enabled,
  });
}

/** Salva o perfil. A resposta já entra na consulta do perfil; o IMC é recarregado (a altura muda). */
export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: UpsertUserProfileRequest) => upsertProfile(request),
    onSuccess: async (profile) => {
      queryClient.setQueryData<Cached<UserProfileResponse>>(profileKeys.detail(), {
        data: profile,
        fromCache: false,
        updatedAt: new Date().toISOString(),
      });
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
  });
}

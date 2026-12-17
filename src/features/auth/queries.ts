import { useMutation, useQueryClient } from '@tanstack/react-query';

import { upsertProfile } from '@/features/profile/api';
import { DEFAULT_REST_SECONDS } from '@/features/profile/logic/profileDefaults';
import { profileKeys } from '@/features/profile/queries';
import type { UserProfileResponse } from '@/features/profile/types';
import { useAuthStore } from '@/lib/auth/authStore';
import type { Cached } from '@/lib/query/cachedQuery';
import { getDeviceTimeZone } from '@/utils/dates';

import { login, register } from './api';
import type { LoginRequest, RegisterRequest } from './types';

/** Login: guarda os tokens e muda o `authStore` para `signedIn` (a guarda de rota leva às abas). */
export function useLoginMutation() {
  const signIn = useAuthStore((state) => state.signIn);

  return useMutation({
    mutationFn: async (request: LoginRequest) => {
      const tokens = await login(request);
      await signIn(tokens, request.email);
    },
  });
}

/** O que a tela de cadastro envia: as credenciais e o nome, que vai para o perfil. */
export interface RegisterAccountInput extends RegisterRequest {
  name: string;
}

/**
 * Cadastro seguido de login com as mesmas credenciais e da criação do perfil com o nome (e os
 * padrões do domínio). A API de auth só recebe e-mail e senha.
 */
export function useRegisterMutation() {
  const signIn = useAuthStore((state) => state.signIn);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ name, ...credentials }: RegisterAccountInput) => {
      await register(credentials);
      const tokens = await login(credentials);
      await signIn(tokens, credentials.email);

      try {
        const profile = await upsertProfile({
          name,
          heightCm: null,
          weeklyCardioGoalMinutes: 0,
          defaultRestTimeSeconds: DEFAULT_REST_SECONDS,
          timeZone: getDeviceTimeZone(),
        });
        queryClient.setQueryData<Cached<UserProfileResponse>>(profileKeys.detail(), {
          data: profile,
          fromCache: false,
          updatedAt: new Date().toISOString(),
        });
        // O Início monta logo após o `signIn` e pode ter buscado o perfil antes do PUT terminar.
        await queryClient.invalidateQueries({ queryKey: profileKeys.all });
      } catch {
        // A conta já existe e a sessão já está aberta: sem o perfil, o nome fica para a aba Perfil.
      }
    },
  });
}

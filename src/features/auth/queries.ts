import { useMutation } from '@tanstack/react-query';

import { useAuthStore } from '@/lib/auth/authStore';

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

/** Cadastro seguido de login com as mesmas credenciais. */
export function useRegisterMutation() {
  const signIn = useAuthStore((state) => state.signIn);

  return useMutation({
    mutationFn: async (request: RegisterRequest) => {
      await register(request);
      const tokens = await login(request);
      await signIn(tokens, request.email);
    },
  });
}

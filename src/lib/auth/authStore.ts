import { create } from 'zustand';

import { clearCache } from '@/lib/db/cache';
import { queryClient } from '@/lib/query/queryClient';

import { clearSession, loadSession, saveSession, type AuthTokens } from './tokenStorage';

export type AuthStatus = 'loading' | 'signedIn' | 'signedOut';

interface AuthState {
  /** `loading` até o `hydrate()` ler o Keystore; a splash fica na tela enquanto isso. */
  status: AuthStatus;
  email: string | null;
  /** Lê a sessão guardada. Não valida o token na API: sem rede, o app abre com a sessão local. */
  hydrate: () => Promise<void>;
  signIn: (tokens: AuthTokens, email: string) => Promise<void>;
  /**
   * Apaga tokens, `api_cache` e o cache em memória das consultas. A sessão de treino ativa e a fila
   * `pending_uploads` ficam: são do aparelho e são enviadas no próximo login.
   */
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  status: 'loading',
  email: null,

  hydrate: async () => {
    try {
      const session = await loadSession();
      set(
        session
          ? { status: 'signedIn', email: session.email }
          : { status: 'signedOut', email: null },
      );
    } catch {
      // Keystore ilegível (ex.: chave invalidada pelo sistema): entra deslogado em vez de travar.
      set({ status: 'signedOut', email: null });
    }
  },

  signIn: async (tokens, email) => {
    await saveSession(tokens, email);
    // Garante que nada de uma sessão anterior (cujo logout não conseguiu limpar) apareça na nova.
    await clearCacheSafely();
    set({ status: 'signedIn', email });
  },

  signOut: async () => {
    try {
      await clearSession();
    } finally {
      set({ status: 'signedOut', email: null });
      queryClient.clear();
    }
    await clearCacheSafely();
  },
}));

async function clearCacheSafely(): Promise<void> {
  try {
    await clearCache();
  } catch {
    // O banco local pode não ter aberto. O login seguinte limpa de novo antes de usar o cache.
  }
}

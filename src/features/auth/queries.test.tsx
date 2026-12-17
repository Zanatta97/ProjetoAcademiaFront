import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { upsertProfile } from '@/features/profile/api';
import { profileKeys } from '@/features/profile/queries';
import type { UserProfileResponse } from '@/features/profile/types';
import { ApiError, NetworkError } from '@/lib/http/ApiError';
import type { Cached } from '@/lib/query/cachedQuery';
import { getDeviceTimeZone } from '@/utils/dates';

import { login, register } from './api';
import { useRegisterMutation } from './queries';
import type { AccessTokenResponse } from './types';

const mockSignIn = jest.fn<Promise<void>, [AccessTokenResponse, string]>();

jest.mock('./api', () => ({
  login: jest.fn(),
  register: jest.fn(),
}));
jest.mock('@/features/profile/api', () => ({
  getBmi: jest.fn(),
  getProfile: jest.fn(),
  upsertProfile: jest.fn(),
}));
// `profileKeys` vem de `profile/queries`, que puxa o banco local (nativo) pelo `cachedQuery`.
jest.mock('@/lib/db/cache', () => ({
  readCache: jest.fn().mockResolvedValue(null),
  writeCache: jest.fn().mockResolvedValue('2026-12-05T20:00:00.000Z'),
}));
jest.mock('@/lib/auth/authStore', () => ({
  useAuthStore: (
    selector: (state: {
      signIn: (tokens: AccessTokenResponse, email: string) => Promise<void>;
    }) => unknown,
  ) => selector({ signIn: mockSignIn }),
}));

const registerMock = jest.mocked(register);
const loginMock = jest.mocked(login);
const upsertMock = jest.mocked(upsertProfile);

const tokens: AccessTokenResponse = {
  tokenType: 'Bearer',
  accessToken: 'access',
  expiresIn: 3600,
  refreshToken: 'refresh',
};

const savedProfile: UserProfileResponse = {
  userId: 'u1',
  name: 'Ana Souza',
  heightCm: null,
  weeklyCardioGoalMinutes: 0,
  defaultRestTimeSeconds: 90,
  timeZone: 'America/Sao_Paulo',
};

const input = { name: 'Ana Souza', email: 'ana@exemplo.com', password: 'segredo123' };
const credentials = { email: 'ana@exemplo.com', password: 'segredo123' };

function setup() {
  const client = new QueryClient({
    // `gcTime: Infinity` não agenda a coleta: o Jest termina sem timer pendurado.
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  });
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper, invalidate };
}

beforeEach(() => {
  registerMock.mockReset().mockResolvedValue(undefined);
  loginMock.mockReset().mockResolvedValue(tokens);
  upsertMock.mockReset().mockResolvedValue(savedProfile);
  mockSignIn.mockReset().mockResolvedValue(undefined);
});

describe('useRegisterMutation', () => {
  it('cadastra e entra só com e-mail e senha, e salva o nome no perfil', async () => {
    const { client, wrapper, invalidate } = setup();

    const { result } = await renderHook(() => useRegisterMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(input);
    });

    expect(registerMock).toHaveBeenCalledWith(credentials);
    expect(loginMock).toHaveBeenCalledWith(credentials);
    expect(mockSignIn).toHaveBeenCalledWith(tokens, 'ana@exemplo.com');
    expect(upsertMock).toHaveBeenCalledWith({
      name: 'Ana Souza',
      heightCm: null,
      weeklyCardioGoalMinutes: 0,
      defaultRestTimeSeconds: 90,
      timeZone: getDeviceTimeZone(),
    });
    expect(client.getQueryData<Cached<UserProfileResponse>>(profileKeys.detail())?.data).toEqual(
      savedProfile,
    );
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.all });
  });

  it('o perfil só é salvo depois de entrar (o PUT exige o token)', async () => {
    const order: string[] = [];
    mockSignIn.mockImplementation(async () => {
      order.push('signIn');
    });
    upsertMock.mockImplementation(async () => {
      order.push('upsertProfile');
      return savedProfile;
    });
    const { wrapper } = setup();

    const { result } = await renderHook(() => useRegisterMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(input);
    });

    expect(order).toEqual(['signIn', 'upsertProfile']);
  });

  it.each([
    ['erro da API', new ApiError(500, { status: 500 })],
    ['falha de rede', new NetworkError('offline')],
  ])('%s ao salvar o perfil não derruba o cadastro', async (_label, error) => {
    upsertMock.mockRejectedValueOnce(error);
    const { client, wrapper, invalidate } = setup();

    const { result } = await renderHook(() => useRegisterMutation(), { wrapper });
    let thrown: unknown;
    await act(async () => {
      thrown = await result.current.mutateAsync(input).catch((e: unknown) => e);
    });

    expect(thrown).toBeUndefined();
    expect(mockSignIn).toHaveBeenCalledWith(tokens, 'ana@exemplo.com');
    expect(client.getQueryData(profileKeys.detail())).toBeUndefined();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('erro no cadastro sobe e não entra nem salva o perfil', async () => {
    const error = new ApiError(400, { status: 400, errors: { DuplicateEmail: ['Já existe.'] } });
    registerMock.mockRejectedValueOnce(error);
    const { wrapper } = setup();

    const { result } = await renderHook(() => useRegisterMutation(), { wrapper });
    let thrown: unknown;
    await act(async () => {
      thrown = await result.current.mutateAsync(input).catch((e: unknown) => e);
    });

    expect(thrown).toBe(error);
    expect(loginMock).not.toHaveBeenCalled();
    expect(mockSignIn).not.toHaveBeenCalled();
    expect(upsertMock).not.toHaveBeenCalled();
  });
});

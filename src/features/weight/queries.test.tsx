import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/queries';
import { ApiError, NetworkError } from '@/lib/http/ApiError';

import { deleteWeightEntry } from './api';
import { useDeleteWeightEntryMutation, weightKeys } from './queries';

jest.mock('./api', () => ({
  createWeightEntry: jest.fn(),
  deleteWeightEntry: jest.fn(),
  listWeightEntries: jest.fn(),
}));
jest.mock('@/lib/db/cache', () => ({
  readCache: jest.fn().mockResolvedValue(null),
  writeCache: jest.fn().mockResolvedValue('2026-12-05T20:00:00.000Z'),
}));

const deleteMock = jest.mocked(deleteWeightEntry);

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
  return { wrapper, invalidate };
}

beforeEach(() => {
  deleteMock.mockReset();
});

describe('useDeleteWeightEntryMutation', () => {
  it('apaga pelo id e recarrega o histórico, o perfil e o IMC', async () => {
    deleteMock.mockResolvedValueOnce(undefined);
    const { wrapper, invalidate } = setup();

    const { result } = await renderHook(() => useDeleteWeightEntryMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(42);
    });

    expect(deleteMock).toHaveBeenCalledWith(42);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: weightKeys.all });
    // `profileKeys.all` cobre o perfil e o IMC.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: profileKeys.all });
  });

  it('404 (registro já apagado) conta como sucesso', async () => {
    deleteMock.mockRejectedValueOnce(new ApiError(404, { status: 404 }));
    const { wrapper, invalidate } = setup();

    const { result } = await renderHook(() => useDeleteWeightEntryMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(42);
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: weightKeys.all });
  });

  it('outro erro sobe e não recarrega nada', async () => {
    const error = new NetworkError('offline');
    deleteMock.mockRejectedValueOnce(error);
    const { wrapper, invalidate } = setup();

    const { result } = await renderHook(() => useDeleteWeightEntryMutation(), { wrapper });
    let thrown: unknown;
    await act(async () => {
      thrown = await result.current.mutateAsync(42).catch((e: unknown) => e);
    });

    expect(thrown).toBe(error);
    expect(invalidate).not.toHaveBeenCalled();
  });
});

import type { ReactNode } from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import type { Cached } from '@/lib/query/cachedQuery';

import { archiveWorkout, createWorkout, listWorkouts } from './api';
import { useCreateWorkoutMutation, useSetWorkoutArchivedMutation, workoutKeys } from './queries';
import type { WorkoutResponse, WorkoutSummaryResponse } from './types';

jest.mock('./api', () => ({
  archiveWorkout: jest.fn(),
  createWorkout: jest.fn(),
  listWorkouts: jest.fn(),
}));
jest.mock('@/lib/db/cache', () => ({
  readCache: jest.fn().mockResolvedValue(null),
  writeCache: jest.fn().mockResolvedValue('2026-12-05T20:00:00.000Z'),
}));

const workoutA: WorkoutResponse = {
  id: 1,
  name: 'Treino A',
  observations: null,
  daysOfWeek: 'Monday',
  exercises: [],
};
const summaryA: WorkoutSummaryResponse = { id: 1, name: 'Treino A', daysOfWeek: 'Monday' };

function setup() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity, staleTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const activeList = () =>
    client.getQueryData<Cached<WorkoutSummaryResponse[]>>(workoutKeys.list(false))?.data;
  return { client, wrapper, activeList };
}

const cached = <T,>(data: T): Cached<T> => ({ data, fromCache: false, updatedAt: '' });

beforeEach(() => {
  jest.mocked(listWorkouts).mockReset().mockResolvedValue([]);
});

describe('mutações da ficha', () => {
  it('criar põe a ficha na lista de ativas antes da recarga', async () => {
    const { client, wrapper, activeList } = setup();
    client.setQueryData(workoutKeys.list(false), cached<WorkoutSummaryResponse[]>([]));
    jest.mocked(createWorkout).mockResolvedValue(workoutA);

    const { result } = await renderHook(() => useCreateWorkoutMutation(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        name: 'Treino A',
        observations: null,
        daysOfWeek: 'Monday',
        exercises: [],
      });
    });

    expect(activeList()).toEqual([summaryA]);
    expect(client.getQueryData(workoutKeys.detail(1))).toMatchObject({ data: workoutA });
  });

  it('arquivar tira a ficha da lista de ativas', async () => {
    const { client, wrapper, activeList } = setup();
    client.setQueryData(workoutKeys.list(false), cached([summaryA]));
    jest.mocked(archiveWorkout).mockResolvedValue(workoutA);

    const { result } = await renderHook(() => useSetWorkoutArchivedMutation(1), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(true);
    });

    expect(archiveWorkout).toHaveBeenCalledWith(1);
    expect(activeList()).toEqual([]);
  });
});

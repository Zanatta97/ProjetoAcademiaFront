import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { cachedQuery, type Cached } from '@/lib/query/cachedQuery';

import {
  archiveWorkout,
  createWorkout,
  getWorkout,
  listWorkouts,
  unarchiveWorkout,
  updateWorkout,
} from './api';
import type {
  CreateWorkoutRequest,
  UpdateWorkoutRequest,
  WorkoutResponse,
  WorkoutSummaryResponse,
} from './types';

export const workoutKeys = {
  all: ['workouts'] as const,
  lists: () => [...workoutKeys.all, 'list'] as const,
  list: (includeArchived: boolean) => [...workoutKeys.lists(), { includeArchived }] as const,
  details: () => [...workoutKeys.all, 'detail'] as const,
  detail: (id: number) => [...workoutKeys.details(), id] as const,
};

/** Chaves do `api_cache`. */
export const workoutListCacheKey = (includeArchived: boolean) =>
  `workouts:list:${includeArchived ? 'all' : 'active'}`;
export const workoutCacheKey = (id: number) => `workouts:${id}`;

const isValidId = (id: number) => Number.isSafeInteger(id) && id > 0;

export interface UseWorkoutsQueryOptions {
  includeArchived?: boolean;
  enabled?: boolean;
}

/** Fichas (resumo), com fallback para o cache local. */
export function useWorkoutsQuery({
  includeArchived = false,
  enabled = true,
}: UseWorkoutsQueryOptions = {}) {
  return useQuery({
    queryKey: workoutKeys.list(includeArchived),
    queryFn: ({ signal }) =>
      cachedQuery(workoutListCacheKey(includeArchived), () =>
        listWorkouts({ includeArchived }, signal),
      ),
    enabled,
  });
}

function workoutDetailOptions(id: number) {
  return {
    queryKey: workoutKeys.detail(id),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      cachedQuery(workoutCacheKey(id), () => getWorkout(id, signal)),
    enabled: isValidId(id),
  };
}

/** Ficha completa. Fica no `api_cache`: é dela que o treino offline parte. */
export function useWorkoutQuery(id: number) {
  return useQuery(workoutDetailOptions(id));
}

/**
 * Detalhe de várias fichas de uma vez. A lista usa para mostrar o tamanho de cada ficha (o resumo
 * da API não traz) e, de quebra, deixa cada ficha gravada no aparelho para treinar offline.
 */
export function useWorkoutDetailsQueries(ids: readonly number[]) {
  return useQueries({ queries: ids.map((id) => workoutDetailOptions(id)) });
}

/**
 * A ficha está arquivada? A resposta da API não traz `isArchived`; a resposta é inferida da lista
 * de ativas: fora dela, arquivada. `undefined` enquanto a lista não chegou.
 */
export function useWorkoutArchivedState(id: number): boolean | undefined {
  const activeQuery = useWorkoutsQuery();
  const active = activeQuery.data?.data;
  return active ? !active.some((workout) => workout.id === id) : undefined;
}

/**
 * Depois de qualquer mudança: a resposta entra no detalhe, a lista de ativas já reflete a mudança
 * (o estado "arquivada" sai dela, então não pode esperar a recarga) e lista e detalhe recarregam.
 */
function useOnWorkoutChanged(archived = false) {
  const queryClient = useQueryClient();

  return async (workout: WorkoutResponse) => {
    queryClient.setQueryData<Cached<WorkoutResponse>>(workoutKeys.detail(workout.id), {
      data: workout,
      fromCache: false,
      updatedAt: new Date().toISOString(),
    });
    queryClient.setQueryData<Cached<WorkoutSummaryResponse[]>>(
      workoutKeys.list(false),
      (current) => {
        if (!current) {
          return current;
        }
        const others = current.data.filter((item) => item.id !== workout.id);
        const summary = { id: workout.id, name: workout.name, daysOfWeek: workout.daysOfWeek };
        return { ...current, data: archived ? others : [...others, summary] };
      },
    );
    await queryClient.invalidateQueries({ queryKey: workoutKeys.lists() });
    // Recarrega o detalhe (e grava no `api_cache`) se alguma tela o estiver mostrando.
    await queryClient.invalidateQueries({ queryKey: workoutKeys.detail(workout.id) });
  };
}

export function useCreateWorkoutMutation() {
  const onChanged = useOnWorkoutChanged();
  return useMutation({
    mutationFn: (request: CreateWorkoutRequest) => createWorkout(request),
    onSuccess: onChanged,
  });
}

export function useUpdateWorkoutMutation(id: number) {
  const onChanged = useOnWorkoutChanged();
  return useMutation({
    mutationFn: (request: UpdateWorkoutRequest) => updateWorkout(id, request),
    onSuccess: onChanged,
  });
}

/** Arquiva (`archived: true`) ou desarquiva (`false`). */
export function useSetWorkoutArchivedMutation(id: number) {
  const onArchived = useOnWorkoutChanged(true);
  const onUnarchived = useOnWorkoutChanged(false);
  return useMutation({
    mutationFn: (archived: boolean) => (archived ? archiveWorkout(id) : unarchiveWorkout(id)),
    onSuccess: (workout, archived) => (archived ? onArchived(workout) : onUnarchived(workout)),
  });
}

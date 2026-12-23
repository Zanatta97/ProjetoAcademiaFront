/**
 * Teste da tela do treino ativo. Fica fora de `src/app` porque o Expo Router trata todo arquivo
 * daquela pasta como rota.
 */
import { fireEvent, screen } from '@testing-library/react-native';

import ActiveSessionScreen from '@/app/session/active';
import * as repository from '@/features/sessions/repository';
import { useActiveSessionStore } from '@/features/sessions/store';
import type {
  ActiveSession,
  CompletedSet,
  LastPerformanceResponse,
  SessionDraft,
} from '@/features/sessions/types';
import type { WorkoutResponse } from '@/features/workouts/types';
import { cancelScheduledNotification, scheduleRestEnd } from '@/lib/notifications';
import { syncPendingUploads } from '@/lib/sync/pendingQueue';
import { pressDialogButton, renderWithDialog, resetDialogs } from '@/testing/dialog';

const workout: WorkoutResponse = {
  id: 7,
  name: 'Treino A',
  observations: null,
  daysOfWeek: 'Monday',
  exercises: [
    {
      id: 10,
      exerciseId: 1,
      exerciseName: 'Supino reto',
      order: 1,
      restSeconds: 120,
      observations: 'Banco no furo 3',
      plannedSets: [
        {
          id: 100,
          order: 1,
          quantity: 2,
          setType: 'Working',
          targetRepsMin: 8,
          targetRepsMax: null,
          dropTargetReps: null,
        },
      ],
    },
  ],
};

/** Banco fake: o que o repositório "gravou". */
const mockDb: { session: ActiveSession | null; sets: CompletedSet[] } = { session: null, sets: [] };

jest.mock('@/features/sessions/repository', () => ({
  loadActiveSession: jest.fn(async () =>
    mockDb.session ? { session: { ...mockDb.session }, sets: [...mockDb.sets] } : null,
  ),
  startActiveSession: jest.fn(
    async (input: {
      clientId: string;
      workout: WorkoutResponse;
      startedAt: string;
      lastPerformance: LastPerformanceResponse[] | null;
    }) => {
      if (mockDb.session) return false;
      mockDb.session = {
        clientId: input.clientId,
        workoutId: input.workout.id,
        workout: input.workout,
        startedAt: input.startedAt,
        restEndsAt: null,
        restNotificationId: null,
        currentExerciseIndex: 0,
        draft: { inputs: {}, extraRows: {} },
        lastPerformance: input.lastPerformance,
      };
      return true;
    },
  ),
  saveCompletedSet: jest.fn(async (_clientId: string, set: CompletedSet) => {
    mockDb.sets = [...mockDb.sets.filter((item) => item.rowKey !== set.rowKey), set];
  }),
  updateCompletedSet: jest.fn(async () => undefined),
  deleteCompletedSet: jest.fn(async () => undefined),
  saveRest: jest.fn(async (restEndsAt: string | null, notificationId: string | null) => {
    if (mockDb.session) {
      mockDb.session = { ...mockDb.session, restEndsAt, restNotificationId: notificationId };
    }
  }),
  saveCurrentExerciseIndex: jest.fn(async () => undefined),
  saveDraft: jest.fn(async (draft: SessionDraft) => {
    if (mockDb.session) mockDb.session = { ...mockDb.session, draft };
  }),
  discardActiveSession: jest.fn(async () => undefined),
  finishActiveSession: jest.fn(async () => {
    mockDb.session = null;
    mockDb.sets = [];
  }),
}));

jest.mock('@/lib/notifications', () => ({
  scheduleRestEnd: jest.fn(async () => 'notif-1'),
  cancelScheduledNotification: jest.fn(async () => undefined),
  ensureNotificationPermission: jest.fn(async () => true),
  canScheduleExactAlarms: jest.fn(async () => true),
  requestExactAlarms: jest.fn(async () => true),
  playRestEndFeedback: jest.fn(async () => undefined),
  setRestAlertHandledByScreen: jest.fn(),
}));

const mockLast: { value: LastPerformanceResponse[] | null } = { value: null };
jest.mock('@/features/sessions/lastPerformance', () => ({
  readLastPerformance: jest.fn(async () => mockLast.value),
  useMissingLastPerformance: () => undefined,
}));

jest.mock('@/lib/sync/pendingQueue', () => ({ syncPendingUploads: jest.fn() }));
jest.mock('@/lib/db/cache', () => ({ readCache: jest.fn(async () => null) }));
jest.mock('@/utils/uuid', () => ({ generateUuid: () => '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b' }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

jest.mock('@/features/workouts/queries', () => ({
  useWorkoutQuery: () => ({
    data: { data: workout, fromCache: true, updatedAt: '2026-12-05T10:00:00.000Z' },
    isPending: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    back: jest.fn(),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ workoutId: '7' }),
}));

const scheduleMock = jest.mocked(scheduleRestEnd);
const syncMock = jest.mocked(syncPendingUploads);

beforeEach(() => {
  resetDialogs();
  mockDb.session = null;
  mockDb.sets = [];
  mockLast.value = null;
  mockReplace.mockReset();
  scheduleMock.mockClear();
  jest.mocked(cancelScheduledNotification).mockClear();
  jest.mocked(repository.saveCompletedSet).mockClear();
  jest.mocked(repository.saveRest).mockClear();
  jest.mocked(repository.finishActiveSession).mockClear();
  syncMock.mockReset();
  useActiveSessionStore.setState({
    status: 'idle',
    session: null,
    sets: [],
    profileRestSeconds: null,
    finished: null,
  });
});

async function renderStarted() {
  await renderWithDialog(<ActiveSessionScreen />);
  // Sem treino em andamento, a tela começa um com a ficha do cache.
  expect(await screen.findByText('Supino reto')).toBeOnTheScreen();
  expect(repository.startActiveSession).toHaveBeenCalled();
}

async function completeFirstSet() {
  await fireEvent.changeText(screen.getByLabelText('Supino reto, série 1: carga em kg'), '82,5');
  await fireEvent.changeText(screen.getByLabelText('Supino reto, série 1: repetições'), '8');
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Concluir Supino reto, série 1' }));
}

describe('ActiveSessionScreen', () => {
  it('concluir uma série grava no aparelho e agenda o aviso do descanso', async () => {
    await renderStarted();
    const before = Date.now();

    await completeFirstSet();

    expect(repository.saveCompletedSet).toHaveBeenCalledWith(
      '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
      expect.objectContaining({
        rowKey: '10:0',
        exerciseId: 1,
        plannedSetId: 100,
        setType: 'Working',
        weight: 82.5,
        weightType: 'Kg',
        observations: null,
        reps: 8,
        order: 1,
      }),
    );

    // Descanso do exercício (120 s), agendado como notificação e gravado com o id dela.
    expect(scheduleMock).toHaveBeenCalledTimes(1);
    const endsAt = scheduleMock.mock.calls[0]![0];
    expect(endsAt.getTime() - before).toBeGreaterThanOrEqual(119_000);
    expect(endsAt.getTime() - before).toBeLessThanOrEqual(121_000);
    expect(repository.saveRest).toHaveBeenLastCalledWith(endsAt.toISOString(), 'notif-1');

    expect(
      await screen.findByRole('checkbox', { name: 'Desfazer conclusão: Supino reto, série 1' }),
    ).toBeChecked();
    expect(screen.getByRole('button', { name: 'Pular descanso' })).toBeOnTheScreen();
    // A próxima linha vem pré-preenchida com a série anterior.
    expect(screen.getByLabelText('Supino reto, série 2: carga em kg').props.value).toBe('82,5');
  });

  it('a última execução é só dica: vazio usa a carga e o tipo dela, nunca a observação', async () => {
    mockLast.value = [
      {
        exerciseId: 1,
        sets: [1, 2].map((setNumber) => ({
          setType: 'Working' as const,
          setNumber,
          weight: 10 + setNumber,
          weightType: 'Plate' as const,
          reps: 9,
          observations: 'Cotovelo fechado',
        })),
      },
    ];
    await renderStarted();
    expect(screen.getByText('Banco no furo 3')).toBeOnTheScreen();

    const weight = (row: number) =>
      screen.getByLabelText(`Supino reto, série ${row}: carga em placas`);
    expect(weight(1).props).toMatchObject({ value: '', placeholder: '11' });
    expect(screen.getAllByPlaceholderText('Cotovelo fechado')).toHaveLength(2);

    await fireEvent.changeText(screen.getByLabelText('Supino reto, série 1: repetições'), '8');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Concluir Supino reto, série 1' }));

    expect(repository.saveCompletedSet).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ weight: 11, weightType: 'Plate', reps: 8, observations: null }),
    );
    // A linha concluída mostra o valor usado; a seguinte continua com a própria dica.
    expect(weight(1).props.value).toBe('11');
    expect(weight(2).props).toMatchObject({ value: '', placeholder: '12' });

    // Outro tipo de peso: 12 placas não viram 12 kg.
    await fireEvent.press(screen.getByRole('button', { name: 'Supino reto, série 2: peso em kg' }));
    expect(screen.getByLabelText('Supino reto, série 2: carga em kg').props.placeholder).toBe('kg');
  });

  it('linha sem repetições não conclui e explica o motivo', async () => {
    await renderStarted();

    await fireEvent.press(screen.getByRole('checkbox', { name: 'Concluir Supino reto, série 1' }));

    expect(screen.getByText('Informe as repetições.')).toBeOnTheScreen();
    expect(repository.saveCompletedSet).not.toHaveBeenCalled();
  });

  it('pular o descanso cancela o aviso agendado', async () => {
    await renderStarted();
    await completeFirstSet();

    await fireEvent.press(await screen.findByRole('button', { name: 'Pular descanso' }));

    expect(cancelScheduledNotification).toHaveBeenLastCalledWith('notif-1');
    expect(repository.saveRest).toHaveBeenLastCalledWith(null, null);
  });

  it('finalizar enfileira o treino, tenta enviar e abre o resumo', async () => {
    syncMock.mockResolvedValueOnce({
      sent: [
        {
          clientId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
          kind: 'workout',
          response: { clientId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b', sets: [] },
        },
      ],
      failed: [],
      offline: false,
      skipped: false,
    });

    await renderStarted();
    await completeFirstSet();
    await fireEvent.press(screen.getByRole('button', { name: 'Finalizar treino' }));

    // Confirmação avisa da série não concluída.
    expect(screen.getByRole('header', { name: 'Finalizar treino?' })).toBeOnTheScreen();
    expect(screen.getByText(/1 série não concluída fica de fora/)).toBeOnTheScreen();
    expect(repository.finishActiveSession).not.toHaveBeenCalled();
    await pressDialogButton('Finalizar');

    expect(repository.finishActiveSession).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
        workoutId: 7,
        sets: [expect.objectContaining({ exerciseId: 1, weight: 82.5, weightType: 'Kg', reps: 8 })],
      }),
    );
    expect(syncMock).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/session/summary');
    expect(useActiveSessionStore.getState().finished?.upload.status).toBe('synced');
  });

  it('não finaliza sem nenhuma série concluída', async () => {
    await renderStarted();

    await fireEvent.press(screen.getByRole('button', { name: 'Finalizar treino' }));

    expect(screen.getByRole('header', { name: 'Nenhuma série concluída' })).toBeOnTheScreen();
    await pressDialogButton('OK');

    expect(screen.queryByText('Nenhuma série concluída')).not.toBeOnTheScreen();
    expect(repository.finishActiveSession).not.toHaveBeenCalled();
  });

  it('"Continuar treinando" fecha a confirmação e mantém o treino', async () => {
    await renderStarted();
    await completeFirstSet();
    await fireEvent.press(screen.getByRole('button', { name: 'Finalizar treino' }));
    await pressDialogButton('Continuar treinando');

    expect(screen.queryByText('Finalizar treino?')).not.toBeOnTheScreen();
    expect(repository.finishActiveSession).not.toHaveBeenCalled();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('descartar pede confirmação, apaga e volta ao início, sem popup preso', async () => {
    await renderStarted();
    await fireEvent.press(screen.getByRole('button', { name: 'Descartar treino' }));
    expect(screen.getByRole('header', { name: 'Descartar treino?' })).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
    await pressDialogButton('Descartar');

    expect(repository.discardActiveSession).toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(screen.queryByText('Descartar treino?')).not.toBeOnTheScreen();
  });

  it('retoma o treino em andamento em vez de começar outro', async () => {
    mockDb.session = {
      clientId: 'existente',
      workoutId: 7,
      workout,
      startedAt: new Date(Date.now() - 600_000).toISOString(),
      restEndsAt: null,
      restNotificationId: null,
      currentExerciseIndex: 0,
      draft: { inputs: {}, extraRows: { '10': 1 } },
      lastPerformance: [],
    };
    jest.mocked(repository.startActiveSession).mockClear();

    await renderWithDialog(<ActiveSessionScreen />);

    expect(await screen.findByText('Supino reto')).toBeOnTheScreen();
    expect(repository.startActiveSession).not.toHaveBeenCalled();
    // A série extra gravada no rascunho continua lá.
    expect(screen.getByText('Série extra')).toBeOnTheScreen();
  });
});

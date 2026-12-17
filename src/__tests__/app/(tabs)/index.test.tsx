/**
 * Teste da aba Início com o dashboard. Fica fora de `src/app` porque o Expo Router trata todo
 * arquivo daquela pasta como rota.
 */
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react-native';

import HomeScreen from '@/app/(tabs)';
import { addDays, greeting, mondayOf, todayInTimeZone } from '@/features/dashboard/logic/week';
import type { DashboardDayResponse, WeeklyDashboardResponse } from '@/features/dashboard/types';

const TIME_ZONE = 'America/Sao_Paulo';

// As datas acompanham o dia em que o teste roda: "hoje" é o de verdade, no fuso do perfil.
const today = todayInTimeZone(TIME_ZONE);
const currentWeekStart = mondayOf(today);
const previousWeekStart = addDays(currentWeekStart, -7);
// O treino feito fica na segunda, ou na terça quando hoje é segunda (hoje precisa estar só planejado).
const sessionDayIndex = today === currentWeekStart ? 1 : 0;

interface QueryState {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  isRefetching: boolean;
  error: unknown;
  data: unknown;
  refetch: jest.Mock;
}

const mockRefetch = jest.fn();
const mockPush = jest.fn();

const loaded = (data: WeeklyDashboardResponse, fromCache = false): QueryState => ({
  isPending: false,
  isError: false,
  isFetching: false,
  isRefetching: false,
  error: null,
  data: { data, fromCache, updatedAt: '2026-12-05T10:00:00.000Z' },
  refetch: mockRefetch,
});

function week(weekStart: string, overrides: Partial<WeeklyDashboardResponse> = {}) {
  const days: DashboardDayResponse[] = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(weekStart, index);
    return {
      date,
      plannedWorkoutIds: date === today ? [10] : [],
      sessions:
        index === sessionDayIndex
          ? [
              {
                id: 1,
                clientId: 'c1',
                workoutId: 10,
                startedAt: `${date}T13:00:00Z`,
                durationSeconds: 3600,
                totalVolumeKg: 12500,
                personalRecordCount: 1,
              },
            ]
          : [],
      cardioMinutesCompleted: 0,
    };
  });

  const dashboard: WeeklyDashboardResponse = {
    weekStart,
    weekEnd: addDays(weekStart, 6),
    timeZone: TIME_ZONE,
    workouts: { planned: 4, completed: 3 },
    weekTotalVolumeKg: 12500,
    previousWeekTotalVolumeKg: 10000,
    cardioProgress: { minutesCompleted: 75, goalMinutes: 150, sessionCount: 2 },
    activeWorkoutTimeSeconds: 3600,
    totalActiveTimeSeconds: 2 * 3600 + 5 * 60,
    weeklyWorkouts: [
      {
        id: 10,
        name: 'Peito e tríceps',
        observations: null,
        daysOfWeek: 'Monday',
        exercises: [],
      },
    ],
    days,
    ...overrides,
  };
  return dashboard;
}

const mockUseWeekly = jest.fn<QueryState, [string | null]>();

jest.mock('@/features/dashboard/queries', () => ({
  useWeeklyDashboardQuery: (weekStart: string | null) => mockUseWeekly(weekStart),
}));

/** Só o que a saudação lê do perfil: `data.data.name`. */
interface ProfileQueryState {
  isPending: boolean;
  isError: boolean;
  data: { data: { name?: string | null } } | undefined;
}

let mockProfileState: ProfileQueryState;

jest.mock('@/features/profile/queries', () => ({
  useProfileQuery: () => mockProfileState,
}));

const profileWithName = (name: string | null): ProfileQueryState => ({
  isPending: false,
  isError: false,
  data: { data: { name } },
});

// `getOfflineNotice` vem do `cachedQuery`, que puxa o banco local (nativo).
jest.mock('@/lib/db/cache', () => ({ readCache: jest.fn(), writeCache: jest.fn() }));

jest.mock('@/lib/sync/pendingQueue', () => ({
  pendingUploadKeys: { all: ['pendingUploads'] },
  usePendingUploads: () => ({ entries: [], count: 0, failed: [], isPending: false }),
  syncPendingUploads: jest.fn(),
  discardPendingUpload: jest.fn(),
}));

jest.mock('@/features/sessions/store', () => {
  const hook = (selector: (state: { session: null }) => unknown) => selector({ session: null });
  hook.getState = () => ({ hydrate: jest.fn() });
  return { useActiveSessionStore: hook };
});

jest.mock('@/features/cardio/store', () => {
  const hook = (selector: (state: { cardio: null }) => unknown) => selector({ cardio: null });
  hook.getState = () => ({ hydrate: jest.fn() });
  return { useActiveCardioStore: hook };
});

jest.mock('expo-router', () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
  useFocusEffect: jest.fn(),
}));

function renderScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<HomeScreen />, { wrapper });
}

beforeEach(() => {
  mockRefetch.mockReset();
  mockPush.mockReset();
  mockProfileState = profileWithName(null);
  mockUseWeekly.mockReset().mockImplementation((weekStart) =>
    weekStart === null
      ? loaded(week(currentWeekStart))
      : loaded(
          week(weekStart, {
            workouts: { planned: 3, completed: 1 },
            weekTotalVolumeKg: 4000,
            previousWeekTotalVolumeKg: 0,
          }),
        ),
  );
});

describe('HomeScreen — dashboard', () => {
  it('mostra os números da semana atual', async () => {
    await renderScreen();

    expect(mockUseWeekly).toHaveBeenCalledWith(null);
    expect(screen.getByText('Esta semana')).toBeOnTheScreen();
    expect(screen.getByText('3/4')).toBeOnTheScreen();
    expect(screen.getByText('75/150 min')).toBeOnTheScreen();
    expect(screen.getByText('12.500 kg')).toBeOnTheScreen();
    expect(screen.getByText('+25% vs semana anterior')).toBeOnTheScreen();
    expect(screen.getByText('2 h 05 min')).toBeOnTheScreen();
    expect(screen.getByLabelText('Treinos: 3 de 4')).toBeOnTheScreen();
  });

  it('mostra hoje na faixa dos dias e a ficha planejada para hoje com Iniciar', async () => {
    await renderScreen();

    expect(screen.getByTestId(`week-day-${today}`).props.accessibilityLabel).toMatch(
      /hoje: treino planejado/,
    );
    expect(screen.getByText('Treino de hoje')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Iniciar Peito e tríceps' }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/session/active',
      params: { workoutId: '10' },
    });
  });

  it('não avança além da semana atual', async () => {
    await renderScreen();

    expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeDisabled();
  });

  it('‹ pede a semana anterior e › volta para a atual', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));

    expect(mockUseWeekly).toHaveBeenLastCalledWith(null);
    expect(mockUseWeekly).toHaveBeenCalledWith(previousWeekStart);
    expect(screen.getByText('Semana passada')).toBeOnTheScreen();
    expect(screen.getByText('1/3')).toBeOnTheScreen();
    expect(screen.getByText('Sem volume na semana anterior')).toBeOnTheScreen();
    // "Treino de hoje" só aparece na semana atual.
    expect(screen.queryByText('Treino de hoje')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Semana anterior' }));
    expect(mockUseWeekly).toHaveBeenCalledWith(addDays(previousWeekStart, -7));
    expect(screen.getByText('Há 2 semanas')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Próxima semana' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Próxima semana' }));

    expect(screen.getByText('Esta semana')).toBeOnTheScreen();
    expect(screen.getByText('3/4')).toBeOnTheScreen();
  });

  it('desenha o volume por dia depois de medir a largura', async () => {
    await renderScreen();

    await fireEvent(screen.getByTestId('daily-volume-chart'), 'layout', {
      nativeEvent: { layout: { width: 320, height: 200, x: 0, y: 0 } },
    });

    const expected = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
      .map((label, index) => `${label}=${index === sessionDayIndex ? 12500 : 0}`)
      .join(';');
    expect(screen.getByTestId('mock-bar-chart').props.accessibilityHint).toBe(expected);
  });

  it('sem dado e com erro, mostra o erro com Tentar de novo', async () => {
    mockUseWeekly.mockReturnValue({
      isPending: false,
      isError: true,
      isFetching: false,
      isRefetching: false,
      error: new Error('falhou'),
      data: undefined,
      refetch: mockRefetch,
    });
    await renderScreen();

    expect(screen.getByText('Não foi possível carregar a semana')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(mockRefetch).toHaveBeenCalled();
  });

  it('com o dado vindo do cache, mostra a faixa offline', async () => {
    mockUseWeekly.mockReturnValue(loaded(week(currentWeekStart), true));
    await renderScreen();

    expect(screen.getByText('Sem conexão — exibindo os últimos dados')).toBeOnTheScreen();
  });
});

describe('HomeScreen — saudação', () => {
  const salutation = () => greeting(new Date().getHours());

  it('com nome no perfil, cumprimenta pelo primeiro nome', async () => {
    mockProfileState = profileWithName('Ana Paula Souza');
    await renderScreen();

    expect(screen.getByRole('header', { name: `${salutation()}, Ana!` })).toBeOnTheScreen();
  });

  it('sem nome no perfil, só a saudação', async () => {
    await renderScreen();

    expect(screen.getByRole('header', { name: `${salutation()}!` })).toBeOnTheScreen();
  });

  it('API que ainda não devolve o nome: só a saudação', async () => {
    mockProfileState = { isPending: false, isError: false, data: { data: {} } };
    await renderScreen();

    expect(screen.getByRole('header', { name: `${salutation()}!` })).toBeOnTheScreen();
  });

  it.each([
    ['carregando', { isPending: true, isError: false, data: undefined }],
    ['com erro', { isPending: false, isError: true, data: undefined }],
  ])('perfil %s: só a saudação, sem estado próprio', async (_label, state) => {
    mockProfileState = state;
    await renderScreen();

    expect(screen.getByRole('header', { name: `${salutation()}!` })).toBeOnTheScreen();
    expect(screen.queryByText('Carregando o perfil')).toBeNull();
  });
});

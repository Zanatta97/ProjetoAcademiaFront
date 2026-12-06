/**
 * Teste do catálogo de exercícios. Fica fora de `src/app` porque o Expo Router trata todo arquivo
 * daquela pasta como rota.
 */
import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import ExercisesScreen from '@/app/exercises/index';
import { listExercises } from '@/features/exercises/api';
import { useExerciseSelectionStore } from '@/features/exercises/selectionStore';
import type { ExerciseResponse } from '@/features/exercises/types';
import type { PagedResponse } from '@/lib/http/types';

jest.mock('@/features/exercises/api', () => ({ listExercises: jest.fn() }));
jest.mock('@/lib/db/cache', () => ({
  readCache: jest.fn().mockResolvedValue(null),
  writeCache: jest.fn().mockResolvedValue('2026-12-05T20:00:00.000Z'),
}));

const mockPush = jest.fn();
const mockBack = jest.fn();
let mockParams: { select?: string } = {};

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
  useLocalSearchParams: () => mockParams,
}));

const listMock = jest.mocked(listExercises);

const benchPress: ExerciseResponse = {
  id: 1,
  name: 'Supino reto',
  muscleGroup: 'Chest',
  isArchived: false,
  observations: null,
  isGlobal: true,
};
const row: ExerciseResponse = {
  id: 2,
  name: 'Remada curvada',
  muscleGroup: 'Back',
  isArchived: false,
  observations: 'Pegada pronada',
  isGlobal: false,
};

function paged(items: ExerciseResponse[]): PagedResponse<ExerciseResponse> {
  return {
    items,
    page: 1,
    pageSize: 30,
    totalCount: items.length,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  };
}

function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<ExercisesScreen />, { wrapper });
}

/** Último filtro com que a API foi chamada. */
const lastFilters = () => listMock.mock.calls.at(-1)?.[0];

beforeEach(() => {
  jest.useFakeTimers();
  listMock.mockReset().mockResolvedValue(paged([benchPress, row]));
  mockPush.mockReset();
  mockBack.mockReset();
  mockParams = {};
  useExerciseSelectionStore.setState({ onSelect: null });
});

afterEach(() => {
  jest.useRealTimers();
});

describe('ExercisesScreen', () => {
  it('lista nome, grupo e selo "Global"', async () => {
    await renderScreen();

    expect(await screen.findByText('Supino reto')).toBeOnTheScreen();
    expect(screen.getByText('Remada curvada')).toBeOnTheScreen();
    expect(screen.getByText('Global')).toBeOnTheScreen();
    expect(listMock).toHaveBeenCalledWith(
      { search: '', muscleGroup: null, includeArchived: false },
      { page: 1, pageSize: 30 },
      expect.anything(),
    );
  });

  it('busca pelo nome depois do debounce', async () => {
    await renderScreen();
    await screen.findByText('Supino reto');

    await fireEvent.changeText(screen.getByLabelText('Buscar'), 'supino');
    // Antes do debounce a API não recebe o termo.
    expect(lastFilters()).toMatchObject({ search: '' });

    listMock.mockResolvedValueOnce(paged([benchPress]));
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(lastFilters()).toMatchObject({ search: 'supino' });
    expect(await screen.findByText('Supino reto')).toBeOnTheScreen();
    expect(screen.queryByText('Remada curvada')).not.toBeOnTheScreen();
  });

  it('filtra pelo grupo muscular e volta a "Todos"', async () => {
    await renderScreen();
    await screen.findByText('Supino reto');

    listMock.mockResolvedValueOnce(paged([row]));
    await fireEvent.press(screen.getByRole('button', { name: 'Costas' }));

    expect(lastFilters()).toMatchObject({ muscleGroup: 'Back' });
    expect(await screen.findByText('Remada curvada')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Costas' })).toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'Todos' }));

    expect(lastFilters()).toMatchObject({ muscleGroup: null });
  });

  it('"Mostrar arquivados" pede os arquivados à API', async () => {
    await renderScreen();
    await screen.findByText('Supino reto');

    await fireEvent(screen.getByLabelText('Mostrar arquivados'), 'valueChange', true);

    expect(lastFilters()).toMatchObject({ includeArchived: true });
  });

  it('sem resultado para o filtro, oferece limpar os filtros', async () => {
    await renderScreen();
    await screen.findByText('Supino reto');

    listMock.mockResolvedValueOnce(paged([]));
    await fireEvent.press(screen.getByRole('button', { name: 'Abdômen' }));

    expect(await screen.findByText('Nenhum exercício encontrado')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(lastFilters()).toMatchObject({ muscleGroup: null, search: '' });
  });

  it('fora do seletor, tocar no exercício abre o detalhe', async () => {
    await renderScreen();

    await fireEvent.press(await screen.findByRole('button', { name: /^Remada curvada/ }));

    expect(mockPush).toHaveBeenCalledWith('/exercises/2');
  });

  it('no modo seletor, tocar no exercício chama onSelect e volta', async () => {
    const onSelect = jest.fn();
    useExerciseSelectionStore.getState().begin(onSelect);
    mockParams = { select: '1' };
    await renderScreen();

    expect(screen.getByText('Escolher exercício')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Mostrar arquivados')).not.toBeOnTheScreen();

    await fireEvent.press(await screen.findByRole('button', { name: /^Supino reto/ }));

    expect(onSelect).toHaveBeenCalledWith(benchPress);
    expect(mockBack).toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
    expect(useExerciseSelectionStore.getState().onSelect).toBeNull();
  });

  it('erro sem dado mostra "Tentar de novo"', async () => {
    listMock.mockReset().mockRejectedValue(new Error('falhou'));
    await renderScreen();

    expect(await screen.findByText('Não foi possível carregar os exercícios')).toBeOnTheScreen();

    listMock.mockResolvedValue(paged([row]));
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Remada curvada')).toBeOnTheScreen();
  });
});

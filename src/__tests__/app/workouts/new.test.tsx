/**
 * Teste da tela de nova ficha. Fica fora de `src/app` porque o Expo Router trata todo arquivo
 * daquela pasta como rota.
 */
import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import NewWorkoutScreen from '@/app/workouts/new';
import { useExerciseSelectionStore } from '@/features/exercises/selectionStore';
import type { ExerciseResponse } from '@/features/exercises/types';
import { createWorkout } from '@/features/workouts/api';
import type { WorkoutResponse } from '@/features/workouts/types';
import { ApiError } from '@/lib/http/ApiError';

jest.mock('@/features/workouts/api', () => ({ createWorkout: jest.fn() }));
jest.mock('@/lib/db/cache', () => ({
  readCache: jest.fn().mockResolvedValue(null),
  writeCache: jest.fn().mockResolvedValue('2026-12-05T20:00:00.000Z'),
}));

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
  },
}));

const createMock = jest.mocked(createWorkout);

const benchPress: ExerciseResponse = {
  id: 1,
  name: 'Supino reto',
  muscleGroup: 'Chest',
  isArchived: false,
  observations: null,
  isGlobal: true,
};

const created: WorkoutResponse = {
  id: 7,
  name: 'Treino A',
  observations: null,
  daysOfWeek: 'Monday',
  exercises: [],
};

function renderScreen() {
  const client = new QueryClient({
    // `gcTime` infinito: sem o timer de coleta (5 min), que seguraria o Jest aberto no fim.
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { gcTime: Infinity },
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return render(<NewWorkoutScreen />, { wrapper });
}

/** "Adicionar exercício" abre o seletor; o teste faz o papel do catálogo e escolhe o exercício. */
async function pickExercise(exercise: ExerciseResponse) {
  await fireEvent.press(screen.getByRole('button', { name: 'Adicionar exercício' }));
  expect(mockPush).toHaveBeenLastCalledWith('/exercises?select=1');
  await act(async () => {
    useExerciseSelectionStore.getState().select(exercise);
  });
}

beforeEach(() => {
  createMock.mockReset().mockResolvedValue(created);
  mockPush.mockReset();
  mockBack.mockReset();
  mockReplace.mockReset();
  useExerciseSelectionStore.setState({ onSelect: null });
});

describe('NewWorkoutScreen', () => {
  it('monta a ficha e envia o request esperado', async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Treino A');
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Segunda' }));
    expect(screen.getByRole('checkbox', { name: 'Segunda' })).toBeChecked();

    await pickExercise(benchPress);
    expect(screen.getByText('Supino reto')).toBeOnTheScreen();

    // Linha 1: uma série de aquecimento de 15.
    await fireEvent.press(screen.getByRole('button', { name: 'Aquecimento' }));
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: quantidade'), '1');
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: repetições'), '15');

    // Linha 2: três séries de trabalho na faixa de 6 a 8.
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar série em Supino reto' }));
    await fireEvent(
      screen.getByLabelText('Supino reto, linha 2: faixa de repetições'),
      'valueChange',
      true,
    );
    await fireEvent.changeText(
      screen.getByLabelText('Supino reto, linha 2: mínimo de repetições'),
      '6',
    );
    await fireEvent.changeText(
      screen.getByLabelText('Supino reto, linha 2: máximo de repetições'),
      '8',
    );
    await fireEvent.changeText(screen.getByLabelText('Supino reto: descanso em segundos'), '120');
    await fireEvent.changeText(
      screen.getByLabelText('Supino reto: observações'),
      'Banco no furo 3',
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Criar ficha' }));

    expect(createMock).toHaveBeenCalledWith({
      name: 'Treino A',
      observations: null,
      daysOfWeek: 'Monday',
      exercises: [
        {
          exerciseId: 1,
          restSeconds: 120,
          observations: 'Banco no furo 3',
          plannedSets: [
            { quantity: 1, setType: 'WarmUp', targetRepsMin: 15, targetRepsMax: null },
            { quantity: 3, setType: 'Working', targetRepsMin: 6, targetRepsMax: 8 },
          ],
        },
      ],
    });
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/workouts/[id]',
      params: { id: '7' },
    });
  });

  it('drop: envia as repetições de cada etapa', async () => {
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Treino B');
    await pickExercise(benchPress);
    await fireEvent.press(screen.getByRole('button', { name: 'Drop' }));
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: quantidade'), '1');
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: etapa 1'), '10');
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: etapa 2'), '8');
    await fireEvent.press(
      screen.getByRole('button', { name: 'Supino reto, linha 1: adicionar etapa' }),
    );
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: etapa 3'), '6');

    await fireEvent.press(screen.getByRole('button', { name: 'Criar ficha' }));

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        daysOfWeek: 'None',
        exercises: [
          {
            exerciseId: 1,
            restSeconds: null,
            observations: null,
            plannedSets: [
              {
                quantity: 1,
                setType: 'Drop',
                targetRepsMin: 10,
                targetRepsMax: null,
                dropTargetReps: [10, 8, 6],
              },
            ],
          },
        ],
      }),
    );
  });

  it('sem nome e sem exercício, mostra os erros e não chama a API', async () => {
    await renderScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Criar ficha' }));

    expect(await screen.findByText('Informe o nome da ficha.')).toBeOnTheScreen();
    expect(screen.getByText('Adicione ao menos 1 exercício.')).toBeOnTheScreen();
    expect(createMock).not.toHaveBeenCalled();
  });

  it('erro aninhado da API aparece no campo da série', async () => {
    createMock.mockRejectedValueOnce(
      new ApiError(400, {
        status: 400,
        errors: {
          'Exercises[0].PlannedSets[0].TargetRepsMin': [
            'O alvo de repetições mínimas deve ser maior que 0.',
          ],
        },
      }),
    );
    await renderScreen();

    await fireEvent.changeText(screen.getByLabelText('Nome'), 'Treino A');
    await pickExercise(benchPress);
    await fireEvent.changeText(screen.getByLabelText('Supino reto, linha 1: repetições'), '10');
    await fireEvent.press(screen.getByRole('button', { name: 'Criar ficha' }));

    expect(
      await screen.findByText('O alvo de repetições mínimas deve ser maior que 0.'),
    ).toBeOnTheScreen();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});

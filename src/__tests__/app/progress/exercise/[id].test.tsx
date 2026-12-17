/**
 * Teste do detalhe de progresso de um exercício. Fica fora de `src/app` porque o Expo Router trata
 * todo arquivo daquela pasta como rota.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import ExerciseProgressScreen from '@/app/progress/exercise/[id]';
import type { ExerciseProgressResponse } from '@/features/progress/types';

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
const mockBack = jest.fn();

const response: ExerciseProgressResponse = {
  exerciseName: 'Supino reto',
  progress: [
    { recordedDate: '2026-11-10', weightKg: 80, reps: 8 },
    { recordedDate: '2026-11-17', weightKg: 80, reps: 10 },
    { recordedDate: '2026-11-24', weightKg: 77.5, reps: 12 },
    { recordedDate: '2026-12-01', weightKg: 82.5, reps: 5 },
  ],
};

const loaded = (data: ExerciseProgressResponse): QueryState => ({
  isPending: false,
  isError: false,
  isFetching: false,
  isRefetching: false,
  error: null,
  data: { data, fromCache: false, updatedAt: '2026-12-05T10:00:00.000Z' },
  refetch: mockRefetch,
});

const mockUseProgress = jest.fn<QueryState, [number, string]>();

jest.mock('@/features/progress/queries', () => ({
  useExerciseProgressQuery: (id: number, period: string) => mockUseProgress(id, period),
}));

jest.mock('@/lib/db/cache', () => ({ readCache: jest.fn(), writeCache: jest.fn() }));

jest.mock('expo-router', () => ({
  router: { back: () => mockBack() },
  useLocalSearchParams: () => ({ id: '7', name: 'Supino reto' }),
}));

beforeEach(() => {
  mockRefetch.mockReset();
  mockBack.mockReset();
  mockUseProgress.mockReset().mockReturnValue(loaded(response));
});

describe('ExerciseProgressScreen', () => {
  it('abre em 3 meses e mostra a melhor série e os registros, do mais recente ao mais antigo', async () => {
    await render(<ExerciseProgressScreen />);

    expect(mockUseProgress).toHaveBeenCalledWith(7, '3m');
    expect(screen.getByRole('header', { name: 'Supino reto' })).toBeOnTheScreen();
    expect(screen.getAllByText('82,5 kg × 5').length).toBeGreaterThan(0);

    const rows = screen.getAllByLabelText(/kg por \d+ repetições/);
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual([
      '01/12/2026: 82,5 kg por 5 repetições, recorde',
      '24/11/2026: 77,5 kg por 12 repetições',
      '17/11/2026: 80 kg por 10 repetições, recorde',
      '10/11/2026: 80 kg por 8 repetições',
    ]);
  });

  it('trocar o período consulta o novo período', async () => {
    await render(<ExerciseProgressScreen />);

    await fireEvent.press(screen.getByRole('button', { name: '1 ano' }));
    expect(mockUseProgress).toHaveBeenLastCalledWith(7, '1y');
    expect(screen.getByRole('button', { name: '1 ano' })).toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: '4 semanas' }));
    expect(mockUseProgress).toHaveBeenLastCalledWith(7, '4w');
  });

  it('desenha a melhor carga por dia com os recordes destacados', async () => {
    await render(<ExerciseProgressScreen />);

    await fireEvent(screen.getByTestId('exercise-progress-chart'), 'layout', {
      nativeEvent: { layout: { width: 320, height: 200, x: 0, y: 0 } },
    });

    expect(screen.getByTestId('mock-line-chart').props.accessibilityHint).toBe(
      '10/11=80;17/11=80;24/11=77.5;01/12=82.5',
    );
  });

  it('sem registro no período, explica e sugere um período maior', async () => {
    mockUseProgress.mockReturnValue(loaded({ exerciseName: 'Supino reto', progress: [] }));
    await render(<ExerciseProgressScreen />);

    expect(screen.getByText('Nenhum registro no período')).toBeOnTheScreen();
  });

  it('erro sem dado mostra Tentar de novo', async () => {
    mockUseProgress.mockReturnValue({
      isPending: false,
      isError: true,
      isFetching: false,
      isRefetching: false,
      error: new Error('falhou'),
      data: undefined,
      refetch: mockRefetch,
    });
    await render(<ExerciseProgressScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(mockRefetch).toHaveBeenCalled();
  });
});

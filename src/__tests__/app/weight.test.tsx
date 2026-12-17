/**
 * Teste da tela de histórico de peso. Fica fora de `src/app` porque o Expo Router trata todo
 * arquivo daquela pasta como rota.
 */
import { Alert, type AlertButton } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import WeightScreen from '@/app/weight';
import type { WeightEntryResponse } from '@/features/weight/types';
import { NetworkError } from '@/lib/http/ApiError';

const mockDelete = jest.fn<void, [number]>();
const mockCreate = jest.fn();

const entries: WeightEntryResponse[] = [
  { id: 12, userId: 'u1', entryDate: '2026-12-04', weight: 82.5 },
  { id: 11, userId: 'u1', entryDate: '2026-12-01', weight: 83 },
];

interface DeleteState {
  mutate: typeof mockDelete;
  isPending: boolean;
  isError: boolean;
  error: unknown;
}

let mockDeleteState: DeleteState;

// A tela importa `getOfflineNotice` do `cachedQuery`, que puxa o banco local (nativo).
jest.mock('@/lib/db/cache', () => ({ readCache: jest.fn(), writeCache: jest.fn() }));

jest.mock('@/features/weight/queries', () => ({
  useWeightEntriesQuery: () => ({
    isPending: false,
    isError: false,
    isFetching: false,
    isRefetching: false,
    isFetchingNextPage: false,
    isFetchNextPageError: false,
    hasNextPage: false,
    error: null,
    refetch: jest.fn(),
    fetchNextPage: jest.fn(),
    data: {
      pages: [
        {
          data: { items: entries, page: 1, pageSize: 20, totalCount: 2, hasNextPage: false },
          fromCache: false,
          updatedAt: '2026-12-05T10:00:00.000Z',
        },
      ],
      pageParams: [1],
    },
  }),
  useCreateWeightEntryMutation: () => ({ mutateAsync: mockCreate, isPending: false }),
  useDeleteWeightEntryMutation: () => mockDeleteState,
}));

jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

let alertSpy: jest.SpyInstance;

beforeEach(() => {
  mockDelete.mockReset();
  mockDeleteState = { mutate: mockDelete, isPending: false, isError: false, error: null };
  alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
});

afterEach(() => {
  alertSpy.mockRestore();
});

/** Toca no botão da confirmação (`Alert.alert`) com o texto dado. */
async function pressAlertButton(buttonText: string) {
  const buttons = alertSpy.mock.calls.at(-1)?.[2] as AlertButton[];
  await act(async () => {
    buttons.find((button) => button.text === buttonText)?.onPress?.();
  });
}

describe('WeightScreen — apagar registro', () => {
  it('pede confirmação e apaga pelo id ao confirmar', async () => {
    await render(<WeightScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Apagar o registro de 04/12/2026' }));

    expect(alertSpy).toHaveBeenCalledWith(
      'Apagar registro?',
      expect.stringContaining('82,5 kg em 04/12/2026'),
      expect.any(Array),
    );
    expect(mockDelete).not.toHaveBeenCalled();

    await pressAlertButton('Apagar');

    expect(mockDelete).toHaveBeenCalledWith(12);
  });

  it('cancelar não apaga', async () => {
    await render(<WeightScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Apagar o registro de 01/12/2026' }));
    await pressAlertButton('Cancelar');

    expect(mockDelete).not.toHaveBeenCalled();
  });

  it('com uma exclusão em andamento, os botões de apagar ficam desabilitados', async () => {
    mockDeleteState = { ...mockDeleteState, isPending: true };
    await render(<WeightScreen />);

    expect(screen.getByRole('button', { name: 'Apagar o registro de 04/12/2026' })).toBeDisabled();
  });

  it('erro ao apagar aparece numa faixa', async () => {
    mockDeleteState = { ...mockDeleteState, isError: true, error: new NetworkError('offline') };
    await render(<WeightScreen />);

    expect(
      screen.getByText(
        'Não foi possível apagar o registro. Sem conexão com o servidor. Verifique a internet e tente de novo.',
      ),
    ).toBeOnTheScreen();
  });
});

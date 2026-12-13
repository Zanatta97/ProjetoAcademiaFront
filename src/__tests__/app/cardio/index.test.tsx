/**
 * Teste da tela de cardio. Fica fora de `src/app` porque o Expo Router trata todo arquivo daquela
 * pasta como rota.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import CardioScreen from '@/app/cardio';
import * as repository from '@/features/cardio/repository';
import { useActiveCardioStore } from '@/features/cardio/store';
import type { ActiveCardio } from '@/features/cardio/types';
import { syncPendingUploads } from '@/lib/sync/pendingQueue';
import { pressDialogButton, renderWithDialog, resetDialogs } from '@/testing/dialog';

const CLIENT_ID = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';

/** Banco fake: o cardio que o repositório "gravou". */
const mockDb: { cardio: ActiveCardio | null } = { cardio: null };

jest.mock('@/features/cardio/repository', () => ({
  loadActiveCardio: jest.fn(async () => mockDb.cardio),
  startActiveCardio: jest.fn(async (cardio: ActiveCardio) => {
    if (mockDb.cardio) return false;
    mockDb.cardio = cardio;
    return true;
  }),
  discardActiveCardio: jest.fn(async () => {
    mockDb.cardio = null;
  }),
  finishActiveCardio: jest.fn(async () => {
    mockDb.cardio = null;
  }),
}));

jest.mock('@/lib/sync/pendingQueue', () => ({ syncPendingUploads: jest.fn() }));
jest.mock('@/utils/uuid', () => ({ generateUuid: () => '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b' }));

const mockReplace = jest.fn();
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    push: (...args: unknown[]) => mockPush(...args),
    back: jest.fn(),
  },
}));

const syncMock = jest.mocked(syncPendingUploads);

beforeEach(() => {
  resetDialogs();
  mockDb.cardio = null;
  mockReplace.mockReset();
  mockPush.mockReset();
  syncMock.mockReset();
  jest.mocked(repository.startActiveCardio).mockClear();
  jest.mocked(repository.finishActiveCardio).mockClear();
  jest.mocked(repository.discardActiveCardio).mockClear();
  useActiveCardioStore.setState({ status: 'idle', cardio: null, finished: null });
});

describe('CardioScreen', () => {
  it('iniciar grava o startedAt no aparelho e mostra o cronômetro', async () => {
    await render(<CardioScreen />);
    const before = Date.now();

    await fireEvent.press(await screen.findByRole('button', { name: 'Iniciar cardio' }));

    expect(repository.startActiveCardio).toHaveBeenCalledWith({
      clientId: CLIENT_ID,
      startedAt: expect.any(String),
    });
    const startedAt = jest.mocked(repository.startActiveCardio).mock.calls[0]![0].startedAt;
    expect(Math.abs(Date.parse(startedAt) - before)).toBeLessThan(2000);
    expect(await screen.findByText('Cardio em andamento')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Finalizar cardio' })).toBeOnTheScreen();
  });

  it('retoma o cronômetro pelo startedAt gravado (sobrevive a matar o app)', async () => {
    mockDb.cardio = {
      clientId: CLIENT_ID,
      startedAt: new Date(Date.now() - (3600 + 5 * 60 + 9) * 1000).toISOString(),
    };

    await render(<CardioScreen />);

    expect(await screen.findByText('1:05:09')).toBeOnTheScreen();
  });

  it('finalizar enfileira, tenta enviar e mostra o resumo curto', async () => {
    const startedAt = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    mockDb.cardio = { clientId: CLIENT_ID, startedAt };
    syncMock.mockResolvedValueOnce({
      sent: [],
      failed: [],
      offline: true,
      skipped: false,
    });

    await renderWithDialog(<CardioScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Finalizar cardio' }));
    expect(screen.getByRole('header', { name: 'Finalizar cardio?' })).toBeOnTheScreen();
    expect(screen.getByText('Duração: 30 min.')).toBeOnTheScreen();
    expect(repository.finishActiveCardio).not.toHaveBeenCalled();
    await pressDialogButton('Finalizar');

    expect(repository.finishActiveCardio).toHaveBeenCalledWith({
      clientId: CLIENT_ID,
      startedAt,
      finishedAt: expect.any(String),
    });
    expect(syncMock).toHaveBeenCalled();
    expect(await screen.findByText('Cardio finalizado')).toBeOnTheScreen();
    expect(screen.getByText(/Pendente: salvo no aparelho/)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Voltar ao início' }));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('com rede, o resumo diz que sincronizou', async () => {
    mockDb.cardio = {
      clientId: CLIENT_ID,
      startedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
    };
    syncMock.mockResolvedValueOnce({
      sent: [{ clientId: CLIENT_ID, kind: 'cardio', response: {} }],
      failed: [],
      offline: false,
      skipped: false,
    });

    await renderWithDialog(<CardioScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Finalizar cardio' }));
    await pressDialogButton('Finalizar');

    expect(await screen.findByText('Sincronizado.')).toBeOnTheScreen();
  });

  it('descartar pede confirmação, apaga e volta ao início', async () => {
    mockDb.cardio = { clientId: CLIENT_ID, startedAt: new Date().toISOString() };

    await renderWithDialog(<CardioScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Descartar cardio' }));
    expect(screen.getByRole('header', { name: 'Descartar cardio?' })).toBeOnTheScreen();
    expect(repository.discardActiveCardio).not.toHaveBeenCalled();
    await pressDialogButton('Descartar');

    expect(repository.discardActiveCardio).toHaveBeenCalled();
    expect(repository.finishActiveCardio).not.toHaveBeenCalled();
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('cancelar a confirmação mantém o cardio rodando', async () => {
    mockDb.cardio = { clientId: CLIENT_ID, startedAt: new Date().toISOString() };

    await renderWithDialog(<CardioScreen />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Finalizar cardio' }));
    await pressDialogButton('Continuar');

    expect(repository.finishActiveCardio).not.toHaveBeenCalled();
    expect(screen.queryByText('Finalizar cardio?')).not.toBeOnTheScreen();
    expect(screen.getByText('Cardio em andamento')).toBeOnTheScreen();
  });

  it('o histórico abre a partir da tela', async () => {
    await render(<CardioScreen />);

    await fireEvent.press(await screen.findByRole('button', { name: 'Histórico de cardio' }));

    expect(mockPush).toHaveBeenCalledWith('/cardio/history');
  });
});

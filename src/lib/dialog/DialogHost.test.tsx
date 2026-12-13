import { AccessibilityInfo, Text } from 'react-native';
import { act, fireEvent, screen } from '@testing-library/react-native';

import { pressDialogButton, renderWithDialog, resetDialogs } from '@/testing/dialog';

import { dialog, REPEATED_TAP_MS, useDialogStore } from './dialog';

let now = 0;

beforeEach(() => {
  resetDialogs();
  now = 10_000;
  jest.spyOn(performance, 'now').mockImplementation(() => now);
});

afterEach(() => {
  jest.restoreAllMocks();
});

/** Chama a API de fora do React e guarda cada resposta recebida. */
async function open<T>(start: () => Promise<T>) {
  const onSettled = jest.fn<void, [T]>();
  await act(async () => {
    void start().then(onSettled);
  });
  return onSettled;
}

const confirmDelete = () =>
  dialog.confirm({
    title: 'Apagar registro?',
    message: 'Não dá para desfazer.',
    confirmLabel: 'Apagar',
    destructive: true,
  });

const renderHost = () => renderWithDialog(<Text>Tela</Text>);

describe('dialog.confirm', () => {
  it('mostra título, mensagem e botões, e responde true ao confirmar', async () => {
    await renderHost();
    const onSettled = await open(confirmDelete);

    expect(screen.getByRole('header', { name: 'Apagar registro?' })).toBeOnTheScreen();
    expect(screen.getByText('Não dá para desfazer.')).toBeOnTheScreen();
    expect(onSettled).not.toHaveBeenCalled();

    await pressDialogButton('Apagar');

    expect(onSettled.mock.calls).toEqual([[true]]);
    expect(screen.queryByText('Apagar registro?')).not.toBeOnTheScreen();
  });

  it('responde false ao cancelar', async () => {
    await renderHost();
    const onSettled = await open(confirmDelete);

    await pressDialogButton('Cancelar');

    expect(onSettled.mock.calls).toEqual([[false]]);
    expect(screen.queryByText('Apagar registro?')).not.toBeOnTheScreen();
  });

  it('o voltar do Android cancela', async () => {
    await renderHost();
    const onSettled = await open(confirmDelete);

    await fireEvent(screen.getByTestId('dialog'), 'requestClose');

    expect(onSettled.mock.calls).toEqual([[false]]);
    expect(screen.queryByText('Apagar registro?')).not.toBeOnTheScreen();
  });

  it('o toque fora cancela', async () => {
    await renderHost();
    const onSettled = await open(confirmDelete);

    await fireEvent.press(screen.getByTestId('dialog-scrim', { includeHiddenElements: true }));

    expect(onSettled.mock.calls).toEqual([[false]]);
  });

  it('o toque no texto do card não fecha', async () => {
    await renderHost();
    const onSettled = await open(confirmDelete);

    await fireEvent.press(screen.getByText('Não dá para desfazer.'));

    expect(onSettled).not.toHaveBeenCalled();
    expect(screen.getByText('Apagar registro?')).toBeOnTheScreen();
  });

  it('o popup já saiu da fila quando quem chamou continua (e pode navegar)', async () => {
    await renderHost();
    const queueOnContinue = await open(async () => {
      await confirmDelete();
      return useDialogStore.getState().queue.length;
    });

    await pressDialogButton('Apagar');

    expect(queueOnContinue.mock.calls).toEqual([[0]]);
    expect(screen.queryByTestId('dialog')).not.toBeOnTheScreen();
  });

  it('um popup aberto pela resposta do anterior aparece e espera resposta própria', async () => {
    await renderHost();
    const onSettled = await open(async () => {
      await confirmDelete();
      await dialog.alert({ title: 'Não foi possível apagar' });
    });

    await pressDialogButton('Apagar');

    expect(screen.getByText('Não foi possível apagar')).toBeOnTheScreen();
    expect(onSettled).not.toHaveBeenCalled();

    now += REPEATED_TAP_MS;
    await pressDialogButton('OK');
    expect(onSettled).toHaveBeenCalledTimes(1);
  });
});

describe('dialog.alert', () => {
  const showError = () => dialog.alert({ title: 'Não foi possível finalizar', message: 'Motivo.' });

  it('tem um botão só e termina ao fechar', async () => {
    await renderHost();
    const onSettled = await open(showError);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    await pressDialogButton('OK');

    expect(onSettled).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Motivo.')).not.toBeOnTheScreen();
  });

  it('o voltar do Android fecha; o toque fora não', async () => {
    await renderHost();
    const onSettled = await open(showError);

    await fireEvent.press(screen.getByTestId('dialog-scrim', { includeHiddenElements: true }));
    expect(onSettled).not.toHaveBeenCalled();

    await fireEvent(screen.getByTestId('dialog'), 'requestClose');
    expect(onSettled).toHaveBeenCalledTimes(1);
  });
});

describe('fila', () => {
  it('mostra um por vez, na ordem, e responde todos', async () => {
    await renderHost();
    const first = await open(confirmDelete);
    const second = await open(() => dialog.alert({ title: 'Segundo aviso' }));

    expect(screen.getByText('Apagar registro?')).toBeOnTheScreen();
    expect(screen.queryByText('Segundo aviso')).not.toBeOnTheScreen();

    await pressDialogButton('Cancelar');
    expect(first.mock.calls).toEqual([[false]]);
    expect(second).not.toHaveBeenCalled();
    expect(screen.getByText('Segundo aviso')).toBeOnTheScreen();

    now += REPEATED_TAP_MS;
    await pressDialogButton('OK');
    expect(second).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('dialog')).not.toBeOnTheScreen();
  });

  it('o segundo toque de um toque duplo não responde o próximo popup', async () => {
    await renderHost();
    const first = await open(confirmDelete);
    const second = await open(confirmDelete);

    await pressDialogButton('Apagar');
    now += REPEATED_TAP_MS - 1;
    await pressDialogButton('Apagar');

    expect(first.mock.calls).toEqual([[true]]);
    expect(second).not.toHaveBeenCalled();

    now += 1;
    await pressDialogButton('Apagar');
    expect(second.mock.calls).toEqual([[true]]);
  });

  it('duas respostas ao mesmo popup antes de redesenhar respondem uma vez', async () => {
    await renderHost();
    const onSettled = await open(confirmDelete);
    const { queue, settle } = useDialogStore.getState();
    const { id } = queue[0]!.request;

    await act(async () => {
      settle(id, true);
      now += REPEATED_TAP_MS;
      settle(id, true);
      settle(id, false);
    });

    expect(onSettled.mock.calls).toEqual([[true]]);
  });

  it('chamada feita antes de o host existir aparece quando ele monta', async () => {
    const onSettled = jest.fn();
    void confirmDelete().then(onSettled);

    await renderHost();
    await pressDialogButton('Apagar');

    expect(onSettled).toHaveBeenCalledWith(true);
  });
});

describe('acessibilidade', () => {
  it('leva o leitor de tela ao título ao abrir e a cada popup da fila', async () => {
    const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent');
    await renderHost();
    await open(confirmDelete);
    await open(() => dialog.alert({ title: 'Segundo aviso' }));
    expect(focus).not.toHaveBeenCalled();

    await fireEvent(screen.getByTestId('dialog'), 'show');
    expect(focus).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenLastCalledWith(expect.anything(), 'focus');

    await pressDialogButton('Cancelar');
    expect(focus).toHaveBeenCalledTimes(2);
  });
});

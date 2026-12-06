/**
 * Teste da rota de login. Fica fora de `src/app` porque o Expo Router trata todo arquivo daquela
 * pasta como rota (e levaria o teste para o bundle).
 */
import { fireEvent, render, screen } from '@testing-library/react-native';

import LoginScreen from '@/app/(auth)/login';
import { ApiError } from '@/lib/http/ApiError';

const mockMutateAsync = jest.fn<Promise<void>, [unknown]>();
const mockReplace = jest.fn();

jest.mock('@/features/auth/queries', () => ({
  useLoginMutation: () => ({ mutateAsync: mockMutateAsync, isPending: false }),
}));

jest.mock('expo-router', () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

beforeEach(() => {
  mockMutateAsync.mockReset().mockResolvedValue(undefined);
  mockReplace.mockReset();
});

async function fillAndSubmit(email: string, password: string) {
  await fireEvent.changeText(screen.getByLabelText('E-mail'), email);
  await fireEvent.changeText(screen.getByLabelText('Senha'), password);
  await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));
}

describe('LoginScreen', () => {
  it('mostra os erros de validação e não chama a API', async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Informe o e-mail.')).toBeOnTheScreen();
    expect(screen.getByText('Informe a senha.')).toBeOnTheScreen();
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('recusa e-mail inválido', async () => {
    await render(<LoginScreen />);

    await fillAndSubmit('ana@', 'segredo123');

    expect(await screen.findByText('Informe um e-mail válido.')).toBeOnTheScreen();
    expect(mockMutateAsync).not.toHaveBeenCalled();
  });

  it('chama a mutation com o e-mail sem espaços e a senha', async () => {
    await render(<LoginScreen />);

    await fillAndSubmit('  ana@exemplo.com ', 'segredo123');

    expect(mockMutateAsync).toHaveBeenCalledTimes(1);
    expect(mockMutateAsync).toHaveBeenCalledWith({
      email: 'ana@exemplo.com',
      password: 'segredo123',
    });
  });

  it('401 mostra "E-mail ou senha incorretos." na faixa acima do botão', async () => {
    mockMutateAsync.mockRejectedValueOnce(new ApiError(401, { status: 401, detail: 'Failed' }));
    await render(<LoginScreen />);

    await fillAndSubmit('ana@exemplo.com', 'errada123');

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
  });

  it('leva o erro de campo da API para o formulário', async () => {
    mockMutateAsync.mockRejectedValueOnce(
      new ApiError(400, { status: 400, errors: { Email: ['O e-mail está bloqueado.'] } }),
    );
    await render(<LoginScreen />);

    await fillAndSubmit('ana@exemplo.com', 'segredo123');

    expect(await screen.findByText('O e-mail está bloqueado.')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
  });

  it('o link "Criar conta" leva ao cadastro', async () => {
    await render(<LoginScreen />);

    await fireEvent.press(screen.getByRole('link', { name: 'Criar conta' }));

    expect(mockReplace).toHaveBeenCalledWith('/register');
  });
});

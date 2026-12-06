import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '@/components/ui/Button';

describe('Button', () => {
  it('renderiza o rótulo como botão acessível', async () => {
    await render(<Button label="Iniciar treino" onPress={jest.fn()} />);

    expect(screen.getByRole('button', { name: 'Iniciar treino' })).toBeOnTheScreen();
  });

  it('dispara onPress ao ser tocado', async () => {
    const onPress = jest.fn();
    await render(<Button label="Salvar" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('não dispara onPress enquanto está em loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Salvar" onPress={onPress} loading />);

    const button = screen.getByRole('button', { name: 'Salvar' });
    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
    expect(button).toBeDisabled();
    expect(button).toBeBusy();
  });

  it('não dispara onPress quando desabilitado', async () => {
    const onPress = jest.fn();
    await render(<Button label="Salvar" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));

    expect(onPress).not.toHaveBeenCalled();
  });
});

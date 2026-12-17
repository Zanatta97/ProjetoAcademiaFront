import type { ReactElement } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider, type Metrics } from 'react-native-safe-area-context';

import { useDialogStore } from '@/lib/dialog/dialog';
import { DialogHost } from '@/lib/dialog/DialogHost';

const METRICS: Metrics = {
  frame: { x: 0, y: 0, width: 360, height: 800 },
  insets: { top: 24, bottom: 24, left: 0, right: 0 },
};

/** Desenha a tela com o popup do app por cima, como no `_layout` raiz. */
export async function renderWithDialog(ui: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={METRICS}>
      {ui}
      <DialogHost />
    </SafeAreaProvider>,
  );
}

/** Toca num botão do popup e espera a continuação de quem o abriu. */
export async function pressDialogButton(name: string) {
  await fireEvent.press(screen.getByRole('button', { name }));
  // A continuação roda depois do `await` da promise, fora do evento de toque.
  await act(async () => undefined);
}

/** Esvazia a fila entre os testes. */
export function resetDialogs() {
  useDialogStore.setState({ queue: [], lastSettledAt: -Infinity });
}

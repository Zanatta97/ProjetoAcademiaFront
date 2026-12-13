import { useEffect } from 'react';
import { Appearance } from 'react-native';
import * as SystemUI from 'expo-system-ui';

import { useTheme } from './useTheme';

/**
 * Leva o modo do app para o que o sistema desenha: o fundo da janela (aparece na transição entre
 * telas e atrás do teclado) e o estilo dos componentes nativos, como diálogo e menu de texto.
 * Chamado uma vez, no `_layout` raiz, antes de a splash sair.
 */
export function useSystemTheme(): void {
  const { mode, colors } = useTheme();

  useEffect(() => {
    Appearance.setColorScheme(mode);
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => {
      // Sem a janela (app indo para o segundo plano) não há o que pintar: a tela já tem fundo próprio.
    });
  }, [mode, colors]);
}

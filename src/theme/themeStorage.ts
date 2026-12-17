import Storage from 'expo-sqlite/kv-store';

import type { ThemeMode } from './colors';

/**
 * Chave no kv-store do `expo-sqlite`, que é um arquivo à parte do banco do app: não depende das
 * migrations e o logout não apaga.
 */
export const THEME_MODE_KEY = 'theme.mode';

export const DEFAULT_THEME_MODE: ThemeMode = 'dark';

/**
 * Modo guardado no aparelho. A leitura é síncrona para o primeiro desenho já sair na cor certa. Sem
 * nada gravado, com valor desconhecido ou com falha de leitura, vale o padrão.
 */
export function loadThemeMode(): ThemeMode {
  try {
    return Storage.getItemSync(THEME_MODE_KEY) === 'light' ? 'light' : DEFAULT_THEME_MODE;
  } catch {
    return DEFAULT_THEME_MODE;
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    Storage.setItemSync(THEME_MODE_KEY, mode);
  } catch {
    // Não gravou: a troca vale até fechar o app.
  }
}

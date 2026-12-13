import { create } from 'zustand';

import type { ThemeMode } from './colors';
import { loadThemeMode, saveThemeMode } from './themeStorage';

interface ThemeState {
  mode: ThemeMode;
  /** Troca na hora em todas as telas e grava no aparelho. */
  setMode: (mode: ThemeMode) => void;
}

/** Preferência do aparelho, não da conta: continua a mesma depois do logout. */
export const useThemeStore = create<ThemeState>()((set) => ({
  mode: loadThemeMode(),

  setMode: (mode) => {
    set({ mode });
    saveThemeMode(mode);
  },
}));

import { create } from 'zustand';

import type { ExerciseResponse } from './types';

export type ExerciseSelectHandler = (exercise: ExerciseResponse) => void;

interface ExerciseSelectionState {
  /** Quem abriu o catálogo como seletor e espera a escolha. */
  onSelect: ExerciseSelectHandler | null;
  /** Registra quem recebe a escolha. Chame antes de `router.push('/exercises?select=1')`. */
  begin: (onSelect: ExerciseSelectHandler) => void;
  /** Entrega a escolha e encerra a seleção. Devolve `false` se ninguém estava esperando. */
  select: (exercise: ExerciseResponse) => boolean;
  /** Encerra sem escolha (ex.: o usuário voltou). */
  cancel: () => void;
}

/**
 * Seletor de exercício. O Expo Router não devolve valor ao voltar de uma tela, então quem abre o
 * catálogo registra um callback aqui e o catálogo (com `select=1`) o chama ao tocar num item:
 *
 * ```ts
 * useExerciseSelectionStore.getState().begin((exercise) => append(exercise));
 * router.push('/exercises?select=1');
 * ```
 */
export const useExerciseSelectionStore = create<ExerciseSelectionState>()((set, get) => ({
  onSelect: null,

  begin: (onSelect) => set({ onSelect }),

  select: (exercise) => {
    const { onSelect } = get();
    set({ onSelect: null });
    if (!onSelect) {
      return false;
    }
    onSelect(exercise);
    return true;
  },

  cancel: () => set({ onSelect: null }),
}));

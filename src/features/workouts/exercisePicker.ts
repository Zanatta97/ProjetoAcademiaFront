import { router } from 'expo-router';

import { useExerciseSelectionStore } from '@/features/exercises/selectionStore';

import type { PickedExercise } from './components/WorkoutForm';

/**
 * Abre o catálogo como seletor (`/exercises?select=1`) e entrega o exercício escolhido a
 * `onPicked`. Voltar sem escolher cancela (o catálogo limpa a seleção ao sair).
 */
export function openExercisePicker(onPicked: (exercise: PickedExercise) => void): void {
  useExerciseSelectionStore
    .getState()
    .begin((exercise) => onPicked({ id: exercise.id, name: exercise.name }));
  router.push('/exercises?select=1');
}

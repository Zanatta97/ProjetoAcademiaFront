import type { ExerciseResponse } from '@/features/exercises/types';

import { indexCatalogByName, summarizeExercisesProgress } from './exerciseList';

const exercise = (id: number, name: string, isArchived = false): ExerciseResponse => ({
  id,
  name,
  muscleGroup: 'Chest',
  isArchived,
  observations: null,
  isGlobal: false,
});

describe('indexCatalogByName', () => {
  it('liga o nome ao exercício ignorando acento e caixa', () => {
    const index = indexCatalogByName([exercise(1, 'Rosca bíceps')]);
    expect(index.get('rosca biceps')?.id).toBe(1);
  });

  it('nome repetido fica ambíguo e sai do índice', () => {
    const index = indexCatalogByName([exercise(1, 'Supino'), exercise(2, 'supino')]);
    expect(index.has('supino')).toBe(false);
  });
});

describe('summarizeExercisesProgress', () => {
  const catalog = [exercise(1, 'Supino reto'), exercise(2, 'Agachamento', true)];

  it('melhor série, dias com registro, id do catálogo e ordem pelo treino mais recente', () => {
    const result = summarizeExercisesProgress(
      [
        {
          exerciseName: 'Supino reto',
          progress: [
            { recordedDate: '2026-11-20', weight: 80, weightType: 'Kg', weightKg: 80, reps: 8 },
            { recordedDate: '2026-11-27', weight: 82.5, weightType: 'Kg', weightKg: 82.5, reps: 5 },
          ],
        },
        {
          exerciseName: 'Agachamento',
          progress: [
            { recordedDate: '2026-12-02', weight: 100, weightType: 'Kg', weightKg: 100, reps: 6 },
          ],
        },
        {
          exerciseName: 'Remada',
          progress: [
            { recordedDate: '2026-11-01', weight: 60, weightType: 'Kg', weightKg: 60, reps: 10 },
          ],
        },
        { exerciseName: 'Sem registro', progress: [] },
      ],
      catalog,
    );

    expect(result).toEqual([
      {
        exerciseName: 'Agachamento',
        exerciseId: 2,
        isArchived: true,
        bestLoad: { weight: 100, weightType: 'Kg' },
        bestReps: 6,
        recordCount: 1,
        lastDate: '2026-12-02',
      },
      {
        exerciseName: 'Supino reto',
        exerciseId: 1,
        isArchived: false,
        bestLoad: { weight: 82.5, weightType: 'Kg' },
        bestReps: 5,
        recordCount: 2,
        lastDate: '2026-11-27',
      },
      {
        exerciseName: 'Remada',
        exerciseId: null,
        isArchived: false,
        bestLoad: { weight: 60, weightType: 'Kg' },
        bestReps: 10,
        recordCount: 1,
        lastDate: '2026-11-01',
      },
    ]);
  });
});

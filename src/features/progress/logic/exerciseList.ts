/** Lista da aba Progresso: um item por exercício treinado no período. */
import type { ExerciseResponse } from '@/features/exercises/types';
import type { Load } from '@/features/sessions/weightTypes';

import type { ExerciseProgressResponse } from '../types';
import { bestOverall, loadGroupsByRecency } from './chartSeries';

export interface ExerciseProgressSummary {
  exerciseName: string;
  /** Pelo catálogo (a resposta da API não traz o id). `null`: nome não achado ou repetido. */
  exerciseId: number | null;
  isArchived: boolean;
  /** Melhor carga do grupo (kg/lb ou placas) usado mais recentemente, na unidade registrada. */
  bestLoad: Load;
  bestReps: number;
  /** Dias com registro no período. */
  recordCount: number;
  /** Último dia com registro, `YYYY-MM-DD`. */
  lastDate: string;
}

const normalizeName = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

/**
 * Nome → exercício do catálogo. Nome repetido (um global e um do usuário com o mesmo nome) fica
 * ambíguo e não entra: melhor não abrir o detalhe do que abrir o exercício errado.
 */
export function indexCatalogByName(
  catalog: readonly ExerciseResponse[],
): Map<string, ExerciseResponse> {
  const index = new Map<string, ExerciseResponse>();
  const repeated = new Set<string>();

  for (const exercise of catalog) {
    const key = normalizeName(exercise.name);
    if (index.has(key)) {
      repeated.add(key);
    }
    index.set(key, exercise);
  }
  for (const key of repeated) {
    index.delete(key);
  }
  return index;
}

/**
 * Resume cada exercício (melhor série e número de dias) e ordena pelo treino mais recente; empate,
 * pelo nome. Exercício sem ponto no período fica de fora.
 */
export function summarizeExercisesProgress(
  responses: readonly ExerciseProgressResponse[],
  catalog: readonly ExerciseResponse[],
): ExerciseProgressSummary[] {
  const byName = indexCatalogByName(catalog);
  const summaries: ExerciseProgressSummary[] = [];

  for (const response of responses) {
    const [group] = loadGroupsByRecency(response.progress);
    const best = group ? bestOverall(response.progress, group) : null;
    if (!best) {
      continue;
    }
    const exercise = byName.get(normalizeName(response.exerciseName));
    const lastDate = response.progress.reduce(
      (latest, point) => (point.recordedDate > latest ? point.recordedDate : latest),
      '',
    );
    summaries.push({
      exerciseName: response.exerciseName,
      exerciseId: exercise?.id ?? null,
      isArchived: exercise?.isArchived ?? false,
      bestLoad: { weight: best.weight, weightType: best.weightType },
      bestReps: best.reps,
      recordCount: new Set(response.progress.map((point) => point.recordedDate)).size,
      lastDate,
    });
  }

  return summaries.sort(
    (a, b) =>
      b.lastDate.localeCompare(a.lastDate) || a.exerciseName.localeCompare(b.exerciseName, 'pt-BR'),
  );
}

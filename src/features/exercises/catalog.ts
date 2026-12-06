import { cachedQuery, type Cached } from '@/lib/query/cachedQuery';

import { listExercises } from './api';
import type { ExerciseResponse } from './types';

/** Chave do catálogo completo no `api_cache`. */
export const ALL_EXERCISES_CACHE_KEY = 'exercises:all';

/** Maior página que a API aceita. */
export const CATALOG_PAGE_SIZE = 100;

/** Trava contra laço infinito se a API responder `hasNextPage` sempre verdadeiro. */
const MAX_PAGES = 100;

async function fetchAllPages(): Promise<ExerciseResponse[]> {
  const exercises: ExerciseResponse[] = [];
  let page = 1;

  for (;;) {
    const result = await listExercises(
      { includeArchived: true },
      { page, pageSize: CATALOG_PAGE_SIZE },
    );
    exercises.push(...result.items);

    if (!result.hasNextPage || page >= MAX_PAGES) {
      return exercises;
    }
    page += 1;
  }
}

/**
 * Catálogo completo (globais e do usuário, **inclusive arquivados**), percorrendo as páginas de
 * 100. Grava a lista em `api_cache` (`exercises:all`) para o seletor da ficha e o treino offline;
 * sem rede, devolve a última lista gravada (`fromCache`).
 *
 * Quem usa filtra o que precisa: o seletor esconde os arquivados; o histórico usa todos para achar
 * o nome.
 */
export function fetchAllExercises(): Promise<Cached<ExerciseResponse[]>> {
  return cachedQuery(ALL_EXERCISES_CACHE_KEY, fetchAllPages);
}

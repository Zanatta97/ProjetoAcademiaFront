/** Contrato de `GET /api/exercises/{id}/progress` e `GET /api/dashboard/progress`. */

/** Melhor série de um dia (maior carga; empate, mais repetições), só `Working` e `Drop`. */
export interface ExerciseProgressPoint {
  /** `YYYY-MM-DD`, no fuso do perfil. */
  recordedDate: string;
  reps: number;
  weightKg: number;
}

/**
 * Evolução de um exercício no período: um ponto por dia, em ordem cronológica. A resposta não traz
 * o `id` do exercício (lacuna documentada): a lista geral liga o nome ao id pelo catálogo.
 */
export interface ExerciseProgressResponse {
  exerciseName: string;
  progress: ExerciseProgressPoint[];
}

/** Período consultado, em `YYYY-MM-DD` (os dois inclusivos). */
export interface DateRange {
  startDate: string;
  endDate: string;
}

/** Contrato de `GET /api/dashboard/weekly`. */
import type { WorkoutResponse } from '@/features/workouts/types';

export interface WorkoutCountResponse {
  /** Soma, dia a dia, das fichas planejadas para o dia da semana. */
  planned: number;
  /** Sessões de treino da semana (duas no mesmo dia contam duas). */
  completed: number;
}

export interface CardioProgressResponse {
  /** Soma dos minutos inteiros de cada dia. */
  minutesCompleted: number;
  /** `WeeklyCardioGoalMinutes` do perfil; 0 é "sem meta". */
  goalMinutes: number;
  sessionCount: number;
}

/** Sessão de treino de um dia. Diferente do `WorkoutSessionResponse`, esta traz o `id`. */
export interface DaySessionResponse {
  id: number;
  clientId: string;
  workoutId: number;
  /** ISO 8601. */
  startedAt: string;
  durationSeconds: number;
  totalVolumeKg: number;
  personalRecordCount: number;
}

export interface DashboardDayResponse {
  /** `YYYY-MM-DD`, no fuso do perfil. */
  date: string;
  /** Fichas cujo `daysOfWeek` inclui este dia. */
  plannedWorkoutIds: number[];
  /** Em ordem de início. */
  sessions: DaySessionResponse[];
  cardioMinutesCompleted: number;
}

/**
 * Semana de segunda a domingo no fuso do perfil. Sem `startDate`, a API usa a semana de hoje; com
 * ela, a semana que contém a data (a API recua até a segunda).
 */
export interface WeeklyDashboardResponse {
  /** Segunda, `YYYY-MM-DD`. */
  weekStart: string;
  /** Domingo, `YYYY-MM-DD`. */
  weekEnd: string;
  /** Fuso IANA usado no cálculo (o do perfil). */
  timeZone: string;
  workouts: WorkoutCountResponse;
  weekTotalVolumeKg: number;
  previousWeekTotalVolumeKg: number;
  cardioProgress: CardioProgressResponse;
  activeWorkoutTimeSeconds: number;
  /** Treino + cardio. */
  totalActiveTimeSeconds: number;
  /** Fichas ativas hoje (não as da semana consultada), com os exercícios. */
  weeklyWorkouts: WorkoutResponse[];
  /** Sempre 7, de segunda a domingo. */
  days: DashboardDayResponse[];
}

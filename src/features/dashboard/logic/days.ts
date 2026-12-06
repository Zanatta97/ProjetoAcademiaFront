/** Dias da semana do dashboard (faixa de segunda a domingo e gráfico de volume por dia). */
import { dayOfWeekShortLabels, type DayOfWeek } from '@/features/workouts/logic/daysOfWeek';
import type { WorkoutResponse } from '@/features/workouts/types';

import type { DashboardDayResponse } from '../types';
import { dayOfWeekOf } from './week';

/** `done`: houve treino. `planned`: há ficha para o dia e nenhum treino. `rest`: nada planejado. */
export type DayStatus = 'done' | 'planned' | 'rest';

export interface WeekDay {
  date: string;
  dayOfWeek: DayOfWeek;
  /** `Seg`, `Ter`… */
  label: string;
  /** Dia do mês. */
  dayNumber: number;
  status: DayStatus;
  isToday: boolean;
  /** Depois de hoje (planejado no futuro ainda pode ser feito). */
  isFuture: boolean;
  sessionCount: number;
  plannedCount: number;
  volumeKg: number;
  cardioMinutes: number;
}

/** Soma o volume das sessões do dia. */
export function dayVolume(day: DashboardDayResponse): number {
  return day.sessions.reduce((sum, session) => sum + session.totalVolumeKg, 0);
}

/**
 * Os dias da resposta (já de segunda a domingo) com o estado de cada um. `today` é o dia de hoje no
 * fuso do perfil (`todayInTimeZone`).
 */
export function buildWeekDays(days: readonly DashboardDayResponse[], today: string): WeekDay[] {
  return [...days]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((day) => {
      const dayOfWeek = dayOfWeekOf(day.date);
      const status: DayStatus =
        day.sessions.length > 0 ? 'done' : day.plannedWorkoutIds.length > 0 ? 'planned' : 'rest';

      return {
        date: day.date,
        dayOfWeek,
        label: dayOfWeekShortLabels[dayOfWeek],
        dayNumber: Number(day.date.slice(8, 10)),
        status,
        isToday: day.date === today,
        isFuture: day.date > today,
        sessionCount: day.sessions.length,
        plannedCount: day.plannedWorkoutIds.length,
        volumeKg: dayVolume(day),
        cardioMinutes: day.cardioMinutesCompleted,
      };
    });
}

export interface DailyVolume {
  date: string;
  label: string;
  volumeKg: number;
  isToday: boolean;
}

/** Série do gráfico de barras: volume de cada dia (soma de `totalVolumeKg` das sessões). */
export function volumeByDay(days: readonly WeekDay[]): DailyVolume[] {
  return days.map((day) => ({
    date: day.date,
    label: day.label,
    volumeKg: day.volumeKg,
    isToday: day.isToday,
  }));
}

/** Descrição do dia para o leitor de tela: `Segunda, 1: treino feito`. */
export function describeDayStatus(day: WeekDay): string {
  if (day.status === 'done') {
    return day.sessionCount === 1 ? 'treino feito' : `${day.sessionCount} treinos feitos`;
  }
  if (day.status === 'planned') {
    return day.isFuture || day.isToday ? 'treino planejado' : 'treino planejado, não feito';
  }
  return 'descanso';
}

/**
 * Fichas planejadas para `today`, na ordem do `weeklyWorkouts`. Vazio quando hoje não está na
 * semana mostrada.
 */
export function workoutsPlannedFor(
  days: readonly DashboardDayResponse[],
  workouts: readonly WorkoutResponse[],
  today: string,
): WorkoutResponse[] {
  const day = days.find((item) => item.date === today);
  if (!day) {
    return [];
  }
  const ids = new Set(day.plannedWorkoutIds);
  return workouts.filter((workout) => ids.has(workout.id));
}

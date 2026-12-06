import type { WorkoutResponse } from '@/features/workouts/types';

import type { DashboardDayResponse, DaySessionResponse } from '../types';
import { buildWeekDays, describeDayStatus, volumeByDay, workoutsPlannedFor } from './days';

const session = (totalVolumeKg: number): DaySessionResponse => ({
  id: 1,
  clientId: 'c',
  workoutId: 10,
  startedAt: '2026-11-30T10:00:00Z',
  durationSeconds: 3600,
  totalVolumeKg,
  personalRecordCount: 0,
});

const day = (
  date: string,
  plannedWorkoutIds: number[] = [],
  sessions: DaySessionResponse[] = [],
): DashboardDayResponse => ({ date, plannedWorkoutIds, sessions, cardioMinutesCompleted: 0 });

const week: DashboardDayResponse[] = [
  day('2026-11-30', [10], [session(4000)]),
  day('2026-12-01'),
  day('2026-12-02', [11]),
  day('2026-12-03', [], [session(1500), session(500)]),
  day('2026-12-04'),
  day('2026-12-05', [10]),
  day('2026-12-06', [11]),
];

describe('buildWeekDays', () => {
  const days = buildWeekDays(week, '2026-12-05');

  it('mantém de segunda a domingo, com rótulo e dia do mês', () => {
    expect(days.map((item) => item.label)).toEqual([
      'Seg',
      'Ter',
      'Qua',
      'Qui',
      'Sex',
      'Sáb',
      'Dom',
    ]);
    expect(days.map((item) => item.dayNumber)).toEqual([30, 1, 2, 3, 4, 5, 6]);
  });

  it('feito quando houve treino (mesmo sem estar planejado), planejado, descanso', () => {
    expect(days.map((item) => item.status)).toEqual([
      'done',
      'rest',
      'planned',
      'done',
      'rest',
      'planned',
      'planned',
    ]);
  });

  it('marca hoje e os dias futuros', () => {
    expect(days.filter((item) => item.isToday).map((item) => item.date)).toEqual(['2026-12-05']);
    expect(days.filter((item) => item.isFuture).map((item) => item.date)).toEqual(['2026-12-06']);
  });

  it('ordena pela data mesmo se a resposta vier fora de ordem', () => {
    const shuffled = buildWeekDays([...week].reverse(), '2026-12-05');
    expect(shuffled[0]?.date).toBe('2026-11-30');
  });

  it('descreve o estado para o leitor de tela', () => {
    expect(days.map(describeDayStatus)).toEqual([
      'treino feito',
      'descanso',
      'treino planejado, não feito',
      '2 treinos feitos',
      'descanso',
      'treino planejado',
      'treino planejado',
    ]);
  });
});

describe('volumeByDay', () => {
  it('soma o totalVolumeKg das sessões de cada dia', () => {
    const series = volumeByDay(buildWeekDays(week, '2026-12-05'));
    expect(series.map((item) => item.volumeKg)).toEqual([4000, 0, 0, 2000, 0, 0, 0]);
    expect(series[5]).toMatchObject({ label: 'Sáb', isToday: true });
  });
});

describe('workoutsPlannedFor', () => {
  const workout = (id: number): WorkoutResponse => ({
    id,
    name: `Ficha ${id}`,
    observations: null,
    daysOfWeek: 'Monday',
    exercises: [],
  });

  it('as fichas planejadas para hoje', () => {
    expect(
      workoutsPlannedFor(week, [workout(10), workout(11)], '2026-12-05').map((item) => item.id),
    ).toEqual([10]);
  });

  it('hoje fora da semana mostrada: nenhuma', () => {
    expect(workoutsPlannedFor(week, [workout(10)], '2026-12-12')).toEqual([]);
  });
});

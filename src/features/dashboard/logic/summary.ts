/** Números do card "Semana": variação do volume, progresso dos treinos e do cardio. */

export type VolumeTrend = 'up' | 'down' | 'same' | 'new' | 'none';

export interface VolumeChange {
  /**
   * `up`/`down`/`same`: comparado com a semana anterior. `new`: há volume agora e a anterior foi 0
   * (não há base para a porcentagem). `none`: as duas semanas sem volume.
   */
  trend: VolumeTrend;
  /** Inteiro, com sinal; `null` em `new` e `none`. */
  percent: number | null;
}

/** Variação % do volume da semana em relação à anterior. */
export function volumeChange(currentKg: number, previousKg: number): VolumeChange {
  const current = Math.max(0, currentKg);
  const previous = Math.max(0, previousKg);

  if (previous === 0) {
    return { trend: current > 0 ? 'new' : 'none', percent: null };
  }

  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) {
    return { trend: 'same', percent: 0 };
  }
  return { trend: percent > 0 ? 'up' : 'down', percent };
}

/** Texto da variação: `+12% vs semana anterior`, `Sem treino na semana anterior`… */
export function describeVolumeChange(change: VolumeChange): string {
  switch (change.trend) {
    case 'up':
      return `+${change.percent}% vs semana anterior`;
    case 'down':
      return `${change.percent}% vs semana anterior`;
    case 'same':
      return 'Igual à semana anterior';
    case 'new':
      return 'Sem volume na semana anterior';
    case 'none':
      return 'Sem volume nesta semana';
  }
}

export interface GoalProgress {
  /** Há meta (ou treino planejado) para comparar. */
  hasGoal: boolean;
  /** De 0 a 1, para a barra (passar da meta enche a barra). */
  ratio: number;
  /** Inteiro, pode passar de 100. `null` sem meta. */
  percent: number | null;
  reached: boolean;
}

function progress(done: number, goal: number): GoalProgress {
  const value = Math.max(0, done);
  if (goal <= 0) {
    return { hasGoal: false, ratio: 0, percent: null, reached: false };
  }
  return {
    hasGoal: true,
    ratio: Math.min(1, value / goal),
    percent: Math.round((value / goal) * 100),
    reached: value >= goal,
  };
}

/** Minutos de cardio × meta semanal. Meta 0 é "sem meta". */
export function cardioProgress(minutesCompleted: number, goalMinutes: number): GoalProgress {
  return progress(minutesCompleted, goalMinutes);
}

/** Treinos feitos × planejados. Sem nada planejado, não há barra. */
export function workoutProgress(completed: number, planned: number): GoalProgress {
  return progress(completed, planned);
}

/** Tempo ativo em texto curto: `0 min`, `45 min`, `2 h 05 min`. */
export function formatActiveTime(totalSeconds: number): string {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours} h ${String(rest).padStart(2, '0')} min` : `${minutes} min`;
}

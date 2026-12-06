import type { ExerciseProgressPoint } from '../types';
import { bestByDay, bestOverall, buildProgressSeries, isBetterSet } from './chartSeries';

const point = (recordedDate: string, weightKg: number, reps: number): ExerciseProgressPoint => ({
  recordedDate,
  weightKg,
  reps,
});

describe('isBetterSet', () => {
  it('maior carga vence; com a mesma carga, mais repetições', () => {
    expect(isBetterSet({ weightKg: 82.5, reps: 3 }, { weightKg: 80, reps: 10 })).toBe(true);
    expect(isBetterSet({ weightKg: 80, reps: 9 }, { weightKg: 80, reps: 8 })).toBe(true);
    expect(isBetterSet({ weightKg: 80, reps: 8 }, { weightKg: 80, reps: 8 })).toBe(false);
    expect(isBetterSet({ weightKg: 70, reps: 20 }, { weightKg: 80, reps: 1 })).toBe(false);
  });
});

describe('bestByDay', () => {
  it('um ponto por dia (a melhor série) e em ordem cronológica', () => {
    expect(
      bestByDay([
        point('2026-12-03', 80, 8),
        point('2026-11-28', 75, 10),
        point('2026-12-03', 80, 10),
        point('2026-12-03', 77.5, 12),
      ]),
    ).toEqual([point('2026-11-28', 75, 10), point('2026-12-03', 80, 10)]);
  });
});

describe('buildProgressSeries', () => {
  it('melhor carga por dia, rótulo dd/mm e o volume da melhor série', () => {
    expect(buildProgressSeries([point('2026-12-03', 80, 8), point('2026-11-28', 75, 10)])).toEqual([
      { date: '2026-11-28', label: '28/11', weightKg: 75, reps: 10, bestSetVolumeKg: 750 },
      { date: '2026-12-03', label: '03/12', weightKg: 80, reps: 8, bestSetVolumeKg: 640 },
    ]);
  });

  it('sem pontos, série vazia', () => {
    expect(buildProgressSeries([])).toEqual([]);
  });
});

describe('bestOverall', () => {
  it('a melhor série do período', () => {
    expect(bestOverall([point('2026-11-28', 80, 10), point('2026-12-03', 82.5, 5)])).toEqual(
      point('2026-12-03', 82.5, 5),
    );
    expect(bestOverall([])).toBeNull();
  });
});

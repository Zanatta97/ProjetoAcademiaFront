import type { ExerciseProgressPoint } from '../types';
import {
  bestByDay,
  bestOverall,
  buildProgressSeries,
  isBetterSet,
  loadGroupsByRecency,
} from './chartSeries';

const point = (recordedDate: string, weightKg: number, reps: number): ExerciseProgressPoint => ({
  recordedDate,
  weight: weightKg,
  weightType: 'Kg',
  weightKg,
  reps,
});

const kg = (weightKg: number, reps: number) => point('2026-12-03', weightKg, reps);

describe('isBetterSet', () => {
  it('maior carga vence; com a mesma carga, mais repetições', () => {
    expect(isBetterSet(kg(82.5, 3), kg(80, 10))).toBe(true);
    expect(isBetterSet(kg(80, 9), kg(80, 8))).toBe(true);
    expect(isBetterSet(kg(80, 8), kg(80, 8))).toBe(false);
    expect(isBetterSet(kg(70, 20), kg(80, 1))).toBe(false);
  });
});

describe('bestByDay', () => {
  it('um ponto por dia (a melhor série) e em ordem cronológica', () => {
    expect(
      bestByDay(
        [
          point('2026-12-03', 80, 8),
          point('2026-11-28', 75, 10),
          point('2026-12-03', 80, 10),
          point('2026-12-03', 77.5, 12),
        ],
        'mass',
      ),
    ).toEqual([point('2026-11-28', 75, 10), point('2026-12-03', 80, 10)]);
  });
});

describe('buildProgressSeries', () => {
  it('melhor carga por dia, rótulo dd/mm e o volume da melhor série', () => {
    expect(
      buildProgressSeries([point('2026-12-03', 80, 8), point('2026-11-28', 75, 10)], 'mass'),
    ).toEqual([
      {
        date: '2026-11-28',
        label: '28/11',
        weight: 75,
        weightType: 'Kg',
        chartValue: 75,
        reps: 10,
        bestSetVolumeKg: 750,
      },
      {
        date: '2026-12-03',
        label: '03/12',
        weight: 80,
        weightType: 'Kg',
        chartValue: 80,
        reps: 8,
        bestSetVolumeKg: 640,
      },
    ]);
  });

  it('sem pontos, série vazia', () => {
    expect(buildProgressSeries([], 'mass')).toEqual([]);
  });
});

describe('bestOverall', () => {
  it('a melhor série do período', () => {
    expect(
      bestOverall([point('2026-11-28', 80, 10), point('2026-12-03', 82.5, 5)], 'mass'),
    ).toEqual(point('2026-12-03', 82.5, 5));
    expect(bestOverall([], 'mass')).toBeNull();
  });
});

describe('kg/lb e placas', () => {
  const plates = (recordedDate: string, weight: number): ExerciseProgressPoint => ({
    recordedDate,
    weight,
    weightType: 'Plate',
    weightKg: null,
    reps: 8,
  });
  const points = [point('2026-12-01', 40, 8), plates('2026-12-01', 60), plates('2026-12-03', 12)];

  it('não se misturam no dia, na melhor série nem no gráfico', () => {
    expect(bestOverall(points, 'mass')?.weight).toBe(40);
    expect(bestOverall(points, 'plate')?.weight).toBe(60);
    expect(buildProgressSeries(points, 'plate').map((item) => item.chartValue)).toEqual([60, 12]);
  });

  it('grupos do usado mais recentemente para o outro', () => {
    expect(loadGroupsByRecency(points)).toEqual(['plate', 'mass']);
    expect(loadGroupsByRecency([])).toEqual([]);
  });
});

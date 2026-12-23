import type { ExerciseProgressPoint } from '../types';
import { detectPersonalRecords } from './personalRecords';

const point = (recordedDate: string, weightKg: number, reps: number): ExerciseProgressPoint => ({
  recordedDate,
  weight: weightKg,
  weightType: 'Kg',
  weightKg,
  reps,
});

describe('detectPersonalRecords', () => {
  it('o primeiro ponto do período não conta', () => {
    expect(detectPersonalRecords([point('2026-11-01', 100, 5)], 'mass').size).toBe(0);
  });

  it('maior carga que a melhor anterior é recorde', () => {
    const records = detectPersonalRecords(
      [point('2026-11-01', 80, 8), point('2026-11-05', 82.5, 6), point('2026-11-09', 85, 4)],
      'mass',
    );
    expect([...records]).toEqual(['2026-11-05', '2026-11-09']);
  });

  it('mesma carga com mais repetições é recorde; igual não é', () => {
    const records = detectPersonalRecords(
      [point('2026-11-01', 80, 8), point('2026-11-05', 80, 8), point('2026-11-09', 80, 9)],
      'mass',
    );
    expect([...records]).toEqual(['2026-11-09']);
  });

  it('carga menor, mesmo com muitas repetições, não é recorde (compara com a melhor)', () => {
    const records = detectPersonalRecords(
      [point('2026-11-01', 100, 5), point('2026-11-05', 80, 15), point('2026-11-09', 100, 4)],
      'mass',
    );
    expect(records.size).toBe(0);
  });

  it('ordena por data antes de comparar', () => {
    const records = detectPersonalRecords(
      [point('2026-11-09', 90, 5), point('2026-11-01', 80, 5)],
      'mass',
    );
    expect([...records]).toEqual(['2026-11-09']);
  });
});

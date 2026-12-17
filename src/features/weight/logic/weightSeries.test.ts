import type { WeightEntryResponse } from '../types';
import { buildWeightSeries } from './weightSeries';

let nextId = 1;
const entry = (entryDate: string, weight: number): WeightEntryResponse => ({
  id: nextId++,
  userId: 'u1',
  entryDate,
  weight,
});

describe('buildWeightSeries', () => {
  it('põe em ordem cronológica, com rótulo dd/mm', () => {
    expect(
      buildWeightSeries([
        entry('2026-12-05', 82),
        entry('2026-11-28', 83.4),
        entry('2026-11-20', 84),
      ]),
    ).toEqual([
      { date: '2026-11-20', label: '20/11', weightKg: 84 },
      { date: '2026-11-28', label: '28/11', weightKg: 83.4 },
      { date: '2026-12-05', label: '05/12', weightKg: 82 },
    ]);
  });

  it('um ponto por dia: vale o primeiro da lista (o mais recente)', () => {
    expect(buildWeightSeries([entry('2026-12-05', 81.8), entry('2026-12-05', 82.4)])).toEqual([
      { date: '2026-12-05', label: '05/12', weightKg: 81.8 },
    ]);
  });

  it('sem registros, série vazia', () => {
    expect(buildWeightSeries([])).toEqual([]);
  });
});

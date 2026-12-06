import { totalVolume } from './volume';

describe('totalVolume', () => {
  it('soma carga × repetições só de trabalho e drop', () => {
    expect(
      totalVolume([
        { setType: 'WarmUp', weightKg: 20, reps: 15 },
        { setType: 'Feeder', weightKg: 40, reps: 5 },
        { setType: 'Working', weightKg: 60, reps: 8 },
        { setType: 'Working', weightKg: 62.5, reps: 6 },
        { setType: 'Drop', weightKg: 40, reps: 10 },
      ]),
    ).toBe(60 * 8 + 62.5 * 6 + 40 * 10);
  });

  it('sem séries que contam, zero', () => {
    expect(totalVolume([])).toBe(0);
    expect(totalVolume([{ setType: 'WarmUp', weightKg: 20, reps: 10 }])).toBe(0);
  });

  it('não exibe resíduo de ponto flutuante', () => {
    expect(totalVolume([{ setType: 'Working', weightKg: 0.1, reps: 3 }])).toBe(0.3);
  });
});

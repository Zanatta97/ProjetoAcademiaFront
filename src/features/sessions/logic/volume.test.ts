import { totalVolume } from './volume';

describe('totalVolume', () => {
  it('soma carga × repetições só de trabalho e drop', () => {
    expect(
      totalVolume([
        { setType: 'WarmUp', weight: 20, weightType: 'Kg', reps: 15 },
        { setType: 'Feeder', weight: 40, weightType: 'Kg', reps: 5 },
        { setType: 'Working', weight: 60, weightType: 'Kg', reps: 8 },
        { setType: 'Working', weight: 62.5, weightType: 'Kg', reps: 6 },
        { setType: 'Drop', weight: 40, weightType: 'Kg', reps: 10 },
      ]),
    ).toBe(60 * 8 + 62.5 * 6 + 40 * 10);
  });

  it('converte libra arredondando em 2 casas e estima a placa em 5 kg, como a API', () => {
    expect(totalVolume([{ setType: 'Working', weight: 100, weightType: 'Lb', reps: 10 }])).toBe(
      453.6,
    );
    expect(totalVolume([{ setType: 'Working', weight: 10, weightType: 'Plate', reps: 8 }])).toBe(
      400,
    );
  });

  it('sem séries que contam, zero', () => {
    expect(totalVolume([])).toBe(0);
    expect(totalVolume([{ setType: 'WarmUp', weight: 20, weightType: 'Kg', reps: 10 }])).toBe(0);
  });

  it('não exibe resíduo de ponto flutuante', () => {
    expect(totalVolume([{ setType: 'Working', weight: 0.1, weightType: 'Kg', reps: 3 }])).toBe(0.3);
  });
});

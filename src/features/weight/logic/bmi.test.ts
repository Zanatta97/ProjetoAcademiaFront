import {
  bmiCategoryLabels,
  calculateBmi,
  classifyBmi,
  getBmiLabel,
} from '@/features/weight/logic/bmi';

describe('calculateBmi', () => {
  it('peso ÷ altura² com 2 casas, como a API', () => {
    expect(calculateBmi(82.5, 180)).toBe(25.46);
    expect(calculateBmi(70, 175)).toBe(22.86);
  });

  it.each([
    [null, 180],
    [80, null],
    [undefined, 180],
    [0, 180],
    [80, 0],
    [-1, 180],
    [Number.NaN, 180],
  ])('peso %p e altura %p não calculam', (weight, height) => {
    expect(calculateBmi(weight, height)).toBeNull();
  });
});

describe('classifyBmi', () => {
  it.each([
    [18.49, 'underweight'],
    [18.5, 'normal'],
    [24.99, 'normal'],
    [25, 'overweight'],
    [29.99, 'overweight'],
    [30, 'obesityClass1'],
    [35, 'obesityClass2'],
    [39.99, 'obesityClass2'],
    [40, 'obesityClass3'],
  ])('IMC %p → %s', (bmi, category) => {
    expect(classifyBmi(bmi)).toBe(category);
  });
});

describe('getBmiLabel', () => {
  it('devolve a faixa em português', () => {
    expect(getBmiLabel(22.86)).toBe('Peso normal');
    expect(getBmiLabel(25.46)).toBe('Sobrepeso');
    expect(getBmiLabel(17)).toBe('Abaixo do peso');
    expect(getBmiLabel(42)).toBe('Obesidade grau III');
  });

  it('tem rótulo para toda faixa', () => {
    expect(Object.values(bmiCategoryLabels)).toEqual([
      'Abaixo do peso',
      'Peso normal',
      'Sobrepeso',
      'Obesidade grau I',
      'Obesidade grau II',
      'Obesidade grau III',
    ]);
  });
});

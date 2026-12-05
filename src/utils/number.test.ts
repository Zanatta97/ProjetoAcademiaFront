import { countDecimalPlaces, parseDecimal, parseInteger } from '@/utils/number';

describe('parseDecimal', () => {
  it.each([
    ['82,5', 82.5],
    ['82.5', 82.5],
    [' 80 ', 80],
    ['0,05', 0.05],
  ])('"%s" → %p', (text, expected) => {
    expect(parseDecimal(text)).toBe(expected);
  });

  it.each(['', 'abc', '-1', '1.250,5', '1,', ',5', '1 000'])('"%s" → null', (text) => {
    expect(parseDecimal(text)).toBeNull();
  });
});

describe('parseInteger', () => {
  it('aceita só dígitos', () => {
    expect(parseInteger(' 90 ')).toBe(90);
    expect(parseInteger('0')).toBe(0);
    expect(parseInteger('9,5')).toBeNull();
    expect(parseInteger('-3')).toBeNull();
    expect(parseInteger('')).toBeNull();
  });
});

describe('countDecimalPlaces', () => {
  it('conta as casas depois da vírgula ou do ponto', () => {
    expect(countDecimalPlaces('80')).toBe(0);
    expect(countDecimalPlaces('80,5')).toBe(1);
    expect(countDecimalPlaces('80.125')).toBe(3);
  });
});

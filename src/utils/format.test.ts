import { formatCompactNumber, formatDuration, formatWeight } from '@/utils/format';

describe('formatWeight', () => {
  it.each([
    [82.5, '82,5 kg'],
    [20, '20 kg'],
    [2.25, '2,25 kg'],
    [1250, '1.250 kg'],
    [0, '0 kg'],
  ])('%p kg → %p', (kg, expected) => {
    expect(formatWeight(kg)).toBe(expected);
  });

  it('arredonda para no máximo 2 casas', () => {
    expect(formatWeight(10.126)).toBe('10,13 kg');
  });

  it('sem unidade', () => {
    expect(formatWeight(82.5, { unit: false })).toBe('82,5');
  });
});

describe('formatDuration', () => {
  it.each([
    [0, '00:00'],
    [5, '00:05'],
    [90, '01:30'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [3909, '1:05:09'],
    [36000, '10:00:00'],
  ])('%i s → %s', (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });

  it('trunca fração e trata negativo e inválido como zero', () => {
    expect(formatDuration(90.9)).toBe('01:30');
    expect(formatDuration(-5)).toBe('00:00');
    expect(formatDuration(Number.NaN)).toBe('00:00');
  });
});

describe('formatCompactNumber', () => {
  it.each([
    [0, '0'],
    [850.4, '850'],
    [1500, '1,5 mil'],
    [12000, '12 mil'],
    [Number.NaN, '0'],
  ])('%p → %p', (value, expected) => {
    expect(formatCompactNumber(value)).toBe(expected);
  });
});

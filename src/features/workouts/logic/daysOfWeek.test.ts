import {
  describeDays,
  formatDaysOfWeek,
  getDayOfWeek,
  isPlannedFor,
  NO_DAYS,
  parseDaysOfWeek,
  sortDays,
} from './daysOfWeek';

describe('parseDaysOfWeek', () => {
  it('lê o texto do [Flags] da API, de segunda a domingo', () => {
    expect(parseDaysOfWeek('Sunday, Monday, Wednesday')).toEqual(['Monday', 'Wednesday', 'Sunday']);
  });

  it('"None", vazio e nulo viram lista vazia', () => {
    expect(parseDaysOfWeek('None')).toEqual([]);
    expect(parseDaysOfWeek('')).toEqual([]);
    expect(parseDaysOfWeek(null)).toEqual([]);
    expect(parseDaysOfWeek(undefined)).toEqual([]);
  });

  it('ignora espaços, repetidos e nomes desconhecidos', () => {
    expect(parseDaysOfWeek(' Friday ,Friday, Funday ,Tuesday')).toEqual(['Tuesday', 'Friday']);
  });

  it('aceita o número do enum (Sunday = 1 … Saturday = 64)', () => {
    // 2 (segunda) + 8 (quarta) + 64 (sábado)
    expect(parseDaysOfWeek(74)).toEqual(['Monday', 'Wednesday', 'Saturday']);
    expect(parseDaysOfWeek('1')).toEqual(['Sunday']);
    expect(parseDaysOfWeek(0)).toEqual([]);
  });
});

describe('formatDaysOfWeek', () => {
  it('monta o texto que a API aceita, em ordem e sem repetidos', () => {
    expect(formatDaysOfWeek(['Friday', 'Monday', 'Friday'])).toBe('Monday, Friday');
  });

  it('sem dia, devolve "None"', () => {
    expect(formatDaysOfWeek([])).toBe(NO_DAYS);
  });

  it('ida e volta preserva os dias', () => {
    const days = parseDaysOfWeek('Saturday, Tuesday, Thursday');
    expect(parseDaysOfWeek(formatDaysOfWeek(days))).toEqual(days);
    expect(formatDaysOfWeek(parseDaysOfWeek('None'))).toBe('None');
  });
});

describe('sortDays', () => {
  it('ordena de segunda a domingo', () => {
    expect(sortDays(['Sunday', 'Saturday', 'Monday'])).toEqual(['Monday', 'Saturday', 'Sunday']);
  });
});

describe('isPlannedFor', () => {
  // 07/12/2026 é uma segunda-feira; 13/12/2026, um domingo.
  const monday = new Date(2026, 11, 7, 9, 0);
  const sunday = new Date(2026, 11, 13, 23, 30);

  it('usa o dia local da data', () => {
    expect(getDayOfWeek(monday)).toBe('Monday');
    expect(getDayOfWeek(sunday)).toBe('Sunday');
  });

  it('aceita o texto da API ou a lista de dias', () => {
    expect(isPlannedFor('Monday, Thursday', monday)).toBe(true);
    expect(isPlannedFor('Monday, Thursday', sunday)).toBe(false);
    expect(isPlannedFor(['Sunday'], sunday)).toBe(true);
  });

  it('ficha sem dia nunca está planejada', () => {
    expect(isPlannedFor('None', monday)).toBe(false);
  });
});

describe('describeDays', () => {
  it('resume em português', () => {
    expect(describeDays([])).toBe('Sem dia fixo');
    expect(describeDays(['Wednesday'])).toBe('Qua');
    expect(describeDays(['Friday', 'Monday', 'Wednesday'])).toBe('Seg, Qua e Sex');
    expect(describeDays(['Monday', 'Tuesday'], { long: true })).toBe('Segunda e Terça');
    expect(
      describeDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
    ).toBe('Todos os dias');
  });
});

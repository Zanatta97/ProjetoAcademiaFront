import {
  formatDate,
  formatDateTime,
  formatLongDate,
  formatShortDate,
  formatTime,
  formatWeekday,
  getDeviceTimeZone,
  isValidTimeZone,
  parseBrazilianDate,
  parseDateOnly,
  toDateOnly,
  toIsoString,
} from '@/utils/dates';

// Datas montadas no fuso local, para o teste valer em qualquer fuso da máquina.
const saturdayEvening = new Date(2026, 11, 5, 20, 30, 15);

describe('toDateOnly', () => {
  it('usa o dia local, com zeros à esquerda', () => {
    expect(toDateOnly(saturdayEvening)).toBe('2026-12-05');
    expect(toDateOnly(new Date(2027, 0, 9, 23, 59))).toBe('2027-01-09');
  });
});

describe('parseDateOnly', () => {
  it('volta para meia-noite local do mesmo dia', () => {
    const date = parseDateOnly('2026-12-05');

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(5);
    expect(date.getHours()).toBe(0);
    expect(toDateOnly(date)).toBe('2026-12-05');
  });

  it.each(['2026-02-31', '05/12/2026', '2026-1-5', ''])('recusa "%s"', (value) => {
    expect(() => parseDateOnly(value)).toThrow(/Data inválida/);
  });
});

describe('toIsoString', () => {
  it('gera ISO 8601 em UTC', () => {
    expect(toIsoString(new Date(Date.UTC(2026, 11, 5, 23, 0, 0)))).toBe('2026-12-05T23:00:00.000Z');
  });
});

describe('formatação pt-BR', () => {
  it('data, data curta, hora e data com hora', () => {
    expect(formatDate(saturdayEvening)).toBe('05/12/2026');
    expect(formatShortDate(saturdayEvening)).toBe('05/12');
    expect(formatTime(saturdayEvening)).toBe('20:30');
    expect(formatDateTime(saturdayEvening)).toBe('05/12/2026, 20:30');
  });

  it('dia da semana e data por extenso', () => {
    expect(formatWeekday(saturdayEvening)).toBe('sábado');
    expect(formatLongDate(saturdayEvening)).toBe('sábado, 5 de dezembro');
  });

  it('DateOnly da API é formatado no próprio dia, sem deslocar pelo fuso', () => {
    expect(formatDate('2026-12-05')).toBe('05/12/2026');
    expect(formatWeekday('2026-12-05')).toBe('sábado');
  });

  it('aceita ISO 8601 da API', () => {
    expect(formatDate(saturdayEvening.toISOString())).toBe('05/12/2026');
  });
});

describe('parseBrazilianDate', () => {
  it('DD/MM/AAAA vira YYYY-MM-DD', () => {
    expect(parseBrazilianDate('05/12/2026')).toBe('2026-12-05');
    expect(parseBrazilianDate(' 5/1/2027 ')).toBe('2027-01-05');
  });

  it.each(['31/02/2026', '2026-12-05', '05/12/26', ''])('recusa "%s"', (text) => {
    expect(parseBrazilianDate(text)).toBeNull();
  });
});

describe('fuso horário', () => {
  it('reconhece identificador IANA', () => {
    expect(isValidTimeZone('America/Sao_Paulo')).toBe(true);
    expect(isValidTimeZone('Brasil/Gaucho')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  it('o fuso do aparelho é um identificador válido', () => {
    expect(isValidTimeZone(getDeviceTimeZone())).toBe(true);
  });
});

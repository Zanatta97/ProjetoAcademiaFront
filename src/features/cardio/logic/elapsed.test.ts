import { elapsedSeconds, formatCardioDuration, formatClock } from './elapsed';

const startedAt = '2026-12-05T20:00:00.000Z';

describe('elapsedSeconds', () => {
  it('calcula do início gravado, não de um contador', () => {
    expect(elapsedSeconds(startedAt, '2026-12-05T20:00:59.900Z')).toBe(59);
    // App morto e reaberto 1 h 5 min depois: o tempo continua certo.
    expect(elapsedSeconds(startedAt, new Date('2026-12-05T21:05:09.000Z'))).toBe(3909);
  });

  it('relógio do aparelho voltou para antes do início: zero', () => {
    expect(elapsedSeconds(startedAt, '2026-12-05T19:59:00.000Z')).toBe(0);
  });
});

describe('formatClock', () => {
  it('sempre h:mm:ss', () => {
    expect(formatClock(0)).toBe('0:00:00');
    expect(formatClock(309)).toBe('0:05:09');
    expect(formatClock(3909)).toBe('1:05:09');
    expect(formatClock(-5)).toBe('0:00:00');
  });
});

describe('formatCardioDuration', () => {
  it('texto curto para resumo e histórico', () => {
    expect(formatCardioDuration(30)).toBe('30 s');
    expect(formatCardioDuration(45 * 60 + 20)).toBe('45 min');
    expect(formatCardioDuration(3909)).toBe('1 h 05 min');
  });
});

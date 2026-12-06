import { adjust, isFinished, remainingSeconds, restEndsAtFrom } from './restTimer';

const now = new Date('2026-12-05T20:00:00.000Z');
const at = (seconds: number) => new Date(now.getTime() + seconds * 1000);

describe('restEndsAtFrom', () => {
  it('soma o descanso ao instante da conclusão', () => {
    expect(restEndsAtFrom(now, 90).toISOString()).toBe('2026-12-05T20:01:30.000Z');
  });
});

describe('remainingSeconds', () => {
  it('conta o que falta a partir do instante gravado, não de um contador', () => {
    const endsAt = at(90).toISOString();

    expect(remainingSeconds(endsAt, now)).toBe(90);
    expect(remainingSeconds(endsAt, at(30))).toBe(60);
    // O app ficou 10 min em segundo plano: o descanso já acabou.
    expect(remainingSeconds(endsAt, at(600))).toBe(0);
  });

  it('arredonda para cima: mostra 1 s até o último instante', () => {
    expect(remainingSeconds(at(90), at(89.2))).toBe(1);
    expect(remainingSeconds(at(90), at(90))).toBe(0);
  });

  it('sem descanso, zero', () => {
    expect(remainingSeconds(null, now)).toBe(0);
  });
});

describe('isFinished', () => {
  it('termina exatamente no instante de fim', () => {
    expect(isFinished(at(90), at(89.9))).toBe(false);
    expect(isFinished(at(90), at(90))).toBe(true);
    expect(isFinished(at(90).toISOString(), at(120))).toBe(true);
  });

  it('sem descanso não há o que terminar', () => {
    expect(isFinished(null, now)).toBe(false);
  });
});

describe('adjust', () => {
  it('+15 s e −15 s mexem no fim do descanso', () => {
    expect(adjust(at(60), 15, now)).toEqual(at(75));
    expect(adjust(at(60), -15, now)).toEqual(at(45));
  });

  it('subtrair além do que falta termina agora, nunca no passado', () => {
    expect(adjust(at(10), -15, now)).toEqual(now);
  });

  it('somar a um descanso já terminado conta a partir de agora', () => {
    expect(adjust(at(-30), 15, now)).toEqual(at(15));
  });
});

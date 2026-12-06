import { resolveRestSeconds } from './restDuration';

describe('resolveRestSeconds', () => {
  it('usa o descanso do exercício quando a ficha define', () => {
    expect(resolveRestSeconds(120, 60)).toBe(120);
  });

  it('sem descanso no exercício, usa o padrão do perfil', () => {
    expect(resolveRestSeconds(null, 75)).toBe(75);
    expect(resolveRestSeconds(undefined, 75)).toBe(75);
  });

  it('sem os dois, 90 s', () => {
    expect(resolveRestSeconds(null, null)).toBe(90);
    expect(resolveRestSeconds(0, 0)).toBe(90);
  });
});

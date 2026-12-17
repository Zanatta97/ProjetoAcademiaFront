import {
  addDays,
  dayOfWeekOf,
  describeWeekOffset,
  firstName,
  formatWeekRange,
  greeting,
  greetingFor,
  mondayOf,
  nextWeekStart,
  todayInTimeZone,
  weeksBetween,
} from './week';

describe('addDays', () => {
  it('soma e subtrai dias atravessando mês e ano', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-12-01', -7)).toBe('2026-11-24');
    expect(addDays('2026-12-28', 7)).toBe('2027-01-04');
  });

  it('não pula dia na mudança do horário de verão', () => {
    // Em 2018 o Brasil adiantou o relógio na madrugada de 04/11.
    expect(addDays('2018-11-03', 1)).toBe('2018-11-04');
    expect(addDays('2018-11-04', 1)).toBe('2018-11-05');
  });

  it('recusa texto fora do formato', () => {
    expect(() => addDays('05/12/2026', 1)).toThrow('Data inválida');
  });
});

describe('dayOfWeekOf e mondayOf', () => {
  it('acha o dia da semana pela data, sem o fuso do aparelho', () => {
    expect(dayOfWeekOf('2026-12-05')).toBe('Saturday');
    expect(dayOfWeekOf('2026-11-30')).toBe('Monday');
    expect(dayOfWeekOf('2026-12-06')).toBe('Sunday');
  });

  it('a semana começa na segunda, e domingo pertence à semana que terminou', () => {
    expect(mondayOf('2026-12-05')).toBe('2026-11-30');
    expect(mondayOf('2026-11-30')).toBe('2026-11-30');
    expect(mondayOf('2026-12-06')).toBe('2026-11-30');
    expect(mondayOf('2026-12-07')).toBe('2026-12-07');
  });
});

describe('todayInTimeZone', () => {
  // 06/12/2026 01:30 UTC: ainda é dia 5 em São Paulo (UTC−3), já é dia 6 em Lisboa.
  const instant = new Date('2026-12-06T01:30:00Z');

  it('usa o fuso do perfil, não o UTC', () => {
    expect(todayInTimeZone('America/Sao_Paulo', instant)).toBe('2026-12-05');
    expect(todayInTimeZone('Europe/Lisbon', instant)).toBe('2026-12-06');
  });

  it('a virada da semana segue o fuso: domingo 22h em São Paulo ainda é a semana anterior', () => {
    const sundayNight = new Date('2026-12-07T01:00:00Z');
    expect(mondayOf(todayInTimeZone('America/Sao_Paulo', sundayNight))).toBe('2026-11-30');
    expect(mondayOf(todayInTimeZone('UTC', sundayNight))).toBe('2026-12-07');
  });

  it('fuso inválido cai no dia do aparelho', () => {
    const local = new Date(2026, 11, 5, 12, 0);
    expect(todayInTimeZone('Fuso/Inexistente', local)).toBe('2026-12-05');
  });
});

describe('nextWeekStart', () => {
  it('avança uma semana', () => {
    expect(nextWeekStart('2026-11-16', '2026-11-30')).toBe('2026-11-23');
  });

  it('chegar na semana atual devolve null (a tela pede a atual)', () => {
    expect(nextWeekStart('2026-11-23', '2026-11-30')).toBeNull();
  });

  it('nunca passa da semana atual', () => {
    expect(nextWeekStart('2026-11-30', '2026-11-30')).toBeNull();
  });

  it('sem saber a semana atual, só avança', () => {
    expect(nextWeekStart('2026-11-23', undefined)).toBe('2026-11-30');
  });
});

describe('formatWeekRange', () => {
  it('no mesmo mês', () => {
    expect(formatWeekRange('2027-03-01', '2027-03-07')).toBe('1–7 mar');
  });

  it('virando o mês', () => {
    expect(formatWeekRange('2026-11-30', '2026-12-06')).toBe('30 nov – 6 dez');
  });

  it('virando o ano', () => {
    expect(formatWeekRange('2026-12-28', '2027-01-03')).toBe('28 dez 2026 – 3 jan 2027');
  });
});

describe('greeting', () => {
  it('pela hora do dia', () => {
    expect(greeting(6)).toBe('Bom dia');
    expect(greeting(12)).toBe('Boa tarde');
    expect(greeting(19)).toBe('Boa noite');
    expect(greeting(2)).toBe('Boa noite');
  });
});

describe('firstName', () => {
  it('pega a primeira palavra, sem os espaços das pontas', () => {
    expect(firstName('Samuel Zanatta')).toBe('Samuel');
    expect(firstName('  Ana   Paula ')).toBe('Ana');
    expect(firstName('Samuel')).toBe('Samuel');
  });

  it.each([null, undefined, '', '   '])('sem nome (%p) devolve null', (name) => {
    expect(firstName(name)).toBeNull();
  });
});

describe('greetingFor', () => {
  it('com nome, a saudação da hora e o primeiro nome', () => {
    expect(greetingFor(21, 'Samuel Zanatta')).toBe('Boa noite, Samuel!');
    expect(greetingFor(8, 'Ana')).toBe('Bom dia, Ana!');
    expect(greetingFor(14, ' Ana Paula ')).toBe('Boa tarde, Ana!');
  });

  it.each([null, undefined, '', '   '])('sem nome (%p), só a saudação', (name) => {
    expect(greetingFor(21, name)).toBe('Boa noite!');
  });
});

describe('weeksBetween e describeWeekOffset', () => {
  it('conta as semanas até a atual e descreve', () => {
    expect(weeksBetween('2026-11-30', '2026-11-30')).toBe(0);
    expect(weeksBetween('2026-11-23', '2026-11-30')).toBe(1);
    expect(weeksBetween('2026-10-26', '2026-11-30')).toBe(5);
    expect(describeWeekOffset(0)).toBe('Esta semana');
    expect(describeWeekOffset(1)).toBe('Semana passada');
    expect(describeWeekOffset(5)).toBe('Há 5 semanas');
  });
});

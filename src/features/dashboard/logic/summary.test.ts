import {
  cardioProgress,
  describeVolumeChange,
  formatActiveTime,
  volumeChange,
  workoutProgress,
} from './summary';

describe('volumeChange', () => {
  it('calcula a variação % em relação à semana anterior', () => {
    expect(volumeChange(5600, 5000)).toEqual({ trend: 'up', percent: 12 });
    expect(volumeChange(4000, 5000)).toEqual({ trend: 'down', percent: -20 });
    expect(volumeChange(5001, 5000)).toEqual({ trend: 'same', percent: 0 });
  });

  it('semana anterior sem volume: não há porcentagem', () => {
    expect(volumeChange(3000, 0)).toEqual({ trend: 'new', percent: null });
    expect(volumeChange(0, 0)).toEqual({ trend: 'none', percent: null });
  });

  it('semana atual zerada contra uma anterior com volume é −100%', () => {
    expect(volumeChange(0, 2500)).toEqual({ trend: 'down', percent: -100 });
  });

  it('descreve a variação', () => {
    expect(describeVolumeChange({ trend: 'up', percent: 12 })).toBe('+12% vs semana anterior');
    expect(describeVolumeChange({ trend: 'down', percent: -20 })).toBe('-20% vs semana anterior');
    expect(describeVolumeChange({ trend: 'new', percent: null })).toBe(
      'Sem volume na semana anterior',
    );
  });
});

describe('cardioProgress', () => {
  it('porcentagem da meta', () => {
    expect(cardioProgress(75, 150)).toEqual({
      hasGoal: true,
      ratio: 0.5,
      percent: 50,
      reached: false,
    });
  });

  it('passar da meta enche a barra, mas a porcentagem continua', () => {
    expect(cardioProgress(180, 150)).toEqual({
      hasGoal: true,
      ratio: 1,
      percent: 120,
      reached: true,
    });
  });

  it('meta 0 é "sem meta"', () => {
    expect(cardioProgress(40, 0)).toEqual({
      hasGoal: false,
      ratio: 0,
      percent: null,
      reached: false,
    });
  });
});

describe('workoutProgress', () => {
  it('feitos × planejados', () => {
    expect(workoutProgress(3, 4)).toMatchObject({ hasGoal: true, ratio: 0.75, percent: 75 });
  });

  it('treino a mais que o planejado não estoura a barra', () => {
    expect(workoutProgress(5, 4)).toMatchObject({ ratio: 1, reached: true });
  });

  it('nada planejado: sem barra', () => {
    expect(workoutProgress(2, 0)).toMatchObject({ hasGoal: false, ratio: 0 });
  });
});

describe('formatActiveTime', () => {
  it('em minutos e horas', () => {
    expect(formatActiveTime(0)).toBe('0 min');
    expect(formatActiveTime(45 * 60 + 59)).toBe('45 min');
    expect(formatActiveTime(2 * 3600 + 5 * 60)).toBe('2 h 05 min');
  });
});

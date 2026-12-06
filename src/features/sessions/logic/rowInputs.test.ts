import type { CompletedSet } from '../types';
import { parseRowInputs, resolveRowInputs, weightToText } from './rowInputs';
import type { SessionRow } from './sessionRows';

const row = (key: string): SessionRow => ({
  key,
  workoutExerciseId: 10,
  exerciseId: 1,
  plannedSetId: 100,
  setType: 'Working',
  label: '1',
  target: '8 reps',
  targetReps: 8,
  isExtra: false,
});

const completed = (rowKey: string, weightKg: number, reps: number): CompletedSet => ({
  rowKey,
  exerciseId: 1,
  plannedSetId: 100,
  order: 1,
  setType: 'Working',
  weightKg,
  reps,
  completedAt: '2026-12-05T20:00:00.000Z',
});

describe('resolveRowInputs', () => {
  const rows = [row('10:0'), row('10:1'), row('10:2')];

  it('pré-preenche com a série anterior do mesmo exercício', () => {
    const values = resolveRowInputs(rows, new Map([['10:0', completed('10:0', 82.5, 8)]]), {});

    expect(values.get('10:0')).toEqual({ weight: '82,5', reps: '8' });
    expect(values.get('10:1')).toEqual({ weight: '82,5', reps: '8' });
    expect(values.get('10:2')).toEqual({ weight: '82,5', reps: '8' });
  });

  it('o que foi digitado vale mais e passa adiante', () => {
    const values = resolveRowInputs(rows, new Map([['10:0', completed('10:0', 80, 8)]]), {
      '10:1': { weight: '85' },
    });

    expect(values.get('10:1')).toEqual({ weight: '85', reps: '8' });
    expect(values.get('10:2')).toEqual({ weight: '85', reps: '8' });
  });

  it('primeira linha sem nada fica vazia', () => {
    expect(resolveRowInputs(rows, new Map(), {}).get('10:0')).toEqual({ weight: '', reps: '' });
  });
});

describe('parseRowInputs', () => {
  it('aceita vírgula decimal', () => {
    expect(parseRowInputs({ weight: '82,5', reps: '8' })).toEqual({
      ok: true,
      weightKg: 82.5,
      reps: 8,
    });
  });

  it('carga vazia é peso do corpo (0 kg)', () => {
    expect(parseRowInputs({ weight: '', reps: '12' })).toMatchObject({ ok: true, weightKg: 0 });
  });

  it.each([
    [{ weight: '80', reps: '' }, 'Informe as repetições.'],
    [{ weight: '80', reps: '0' }, 'Informe as repetições.'],
    [{ weight: 'abc', reps: '8' }, 'Carga inválida'],
    [{ weight: '80,125', reps: '8' }, '2 casas decimais'],
    [{ weight: '10000', reps: '8' }, 'limite'],
    [{ weight: '80', reps: '1000' }, '999'],
  ])('recusa %j', (values, message) => {
    const result = parseRowInputs(values);
    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.error).toContain(message);
  });
});

describe('weightToText', () => {
  it('vírgula decimal, sem separador de milhar', () => {
    expect(weightToText(82.5)).toBe('82,5');
    expect(weightToText(1250)).toBe('1250');
  });
});

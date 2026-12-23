import type { CompletedSet } from '../types';
import type { RowHint } from './hints';
import { EMPTY_ROW_VALUES, parseRowInputs, resolveRowInputs, weightToText } from './rowInputs';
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
  weight: weightKg,
  weightType: 'Kg',
  reps,
  completedAt: '2026-12-05T20:00:00.000Z',
  observations: null,
});

describe('resolveRowInputs', () => {
  const rows = [row('10:0'), row('10:1'), row('10:2')];

  it('pré-preenche com a série anterior do mesmo exercício', () => {
    const values = resolveRowInputs(rows, new Map([['10:0', completed('10:0', 82.5, 8)]]), {});

    expect(values.get('10:0')).toMatchObject({ weight: '82,5', reps: '8' });
    expect(values.get('10:1')).toMatchObject({ weight: '82,5', reps: '8' });
    expect(values.get('10:2')).toMatchObject({ weight: '82,5', reps: '8' });
  });

  it('o que foi digitado vale mais e passa adiante', () => {
    const values = resolveRowInputs(rows, new Map([['10:0', completed('10:0', 80, 8)]]), {
      '10:1': { weight: '85' },
    });

    expect(values.get('10:1')).toMatchObject({ weight: '85', reps: '8' });
    expect(values.get('10:2')).toMatchObject({ weight: '85', reps: '8' });
  });

  it('primeira linha sem nada fica vazia', () => {
    expect(resolveRowInputs(rows, new Map(), {}).get('10:0')).toMatchObject({
      weight: '',
      reps: '',
    });
  });
});

describe('dicas da última execução', () => {
  const rows = [row('10:0'), row('10:1')];
  const hint: RowHint = { weight: 10, weightType: 'Plate', reps: 9, observations: 'Devagar' };

  it('linha com dica não herda a anterior: fica vazia, no tipo da dica', () => {
    const second = resolveRowInputs(
      rows,
      new Map([['10:0', completed('10:0', 80, 8)]]),
      {},
      new Map([['10:1', hint]]),
    ).get('10:1')!;

    expect(second).toMatchObject({ weight: '', weightType: 'Plate', reps: '', hintWeight: 10 });
    // Vazio usa a carga da dica; a observação dela não é gravada.
    expect(parseRowInputs({ ...second, reps: '8' })).toEqual({
      ok: true,
      weight: 10,
      weightType: 'Plate',
      reps: 8,
      observations: null,
    });
    expect(parseRowInputs({ ...second, weight: '0', reps: '8' })).toMatchObject({ weight: 0 });
  });

  it('trocar o tipo de peso descarta a carga da dica', () => {
    const first = resolveRowInputs(
      rows,
      new Map(),
      { '10:0': { weightType: 'Kg' } },
      new Map([['10:0', hint]]),
    ).get('10:0');

    expect(first).toMatchObject({ weightType: 'Kg', hintWeight: null, hintReps: 9 });
  });

  it('carga de um rascunho antigo, sem tipo, continua em kg', () => {
    const first = resolveRowInputs(
      rows,
      new Map(),
      { '10:0': { weight: '80' } },
      new Map([['10:0', hint]]),
    ).get('10:0');

    expect(first).toMatchObject({ weight: '80', weightType: 'Kg' });
  });
});

describe('parseRowInputs', () => {
  it('aceita vírgula decimal', () => {
    expect(parseRowInputs({ ...EMPTY_ROW_VALUES, weight: '82,5', reps: '8' })).toEqual({
      ok: true,
      weight: 82.5,
      weightType: 'Kg',
      reps: 8,
      observations: null,
    });
  });

  it('carga vazia é peso do corpo (0 kg)', () => {
    expect(parseRowInputs({ ...EMPTY_ROW_VALUES, reps: '12' })).toMatchObject({
      ok: true,
      weight: 0,
    });
  });

  it.each([
    [{ weight: '80', reps: '' }, 'Informe as repetições.'],
    [{ weight: '80', reps: '0' }, 'Informe as repetições.'],
    [{ weight: 'abc', reps: '8' }, 'Carga inválida'],
    [{ weight: '80,125', reps: '8' }, '2 casas decimais'],
    [{ weight: '10000', reps: '8' }, 'limite'],
    [{ weight: '80', reps: '1000' }, '999'],
  ])('recusa %j', (values, message) => {
    const result = parseRowInputs({ ...EMPTY_ROW_VALUES, ...values });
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

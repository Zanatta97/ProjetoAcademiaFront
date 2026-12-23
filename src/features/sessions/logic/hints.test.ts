import type { LastSetResponse } from '../types';
import { buildRowHints } from './hints';
import type { SessionRow } from './sessionRows';

const row = (key: string, exerciseId: number, setType: SessionRow['setType']): SessionRow => ({
  key,
  workoutExerciseId: Number(key.split(':')[0]),
  exerciseId,
  plannedSetId: null,
  setType,
  label: '1',
  target: '',
  targetReps: null,
  isExtra: false,
});

const last = (setType: SessionRow['setType'], setNumber: number, weight: number) =>
  ({
    setType,
    setNumber,
    weight,
    weightType: 'Kg',
    reps: 8,
    observations: null,
  }) satisfies LastSetResponse;

describe('buildRowHints', () => {
  it('casa por exercício, tipo e posição, continuando a contagem quando o exercício se repete', () => {
    const rows = [
      row('10:0', 1, 'WarmUp'),
      row('10:1', 1, 'Working'),
      row('11:0', 2, 'Working'),
      row('12:0', 1, 'Working'),
      row('12:1', 1, 'Working'),
    ];
    const hints = buildRowHints(rows, [
      {
        exerciseId: 1,
        sets: [last('WarmUp', 1, 20), last('Working', 1, 80), last('Working', 2, 85)],
      },
    ]);

    expect([...hints].map(([key, hint]) => [key, hint.weight])).toEqual([
      ['10:0', 20],
      ['10:1', 80],
      ['12:0', 85],
    ]);
  });

  it('sem histórico, nenhuma dica', () => {
    expect(buildRowHints([row('10:0', 1, 'Working')], null).size).toBe(0);
  });
});

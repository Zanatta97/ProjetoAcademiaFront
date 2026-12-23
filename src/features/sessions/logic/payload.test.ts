import type { CompletedSet, CreateWorkoutSessionRequest } from '../types';
import { buildWorkoutSessionPayload, validateWorkoutSessionPayload } from './payload';

const CLIENT_ID = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';
const startedAt = '2026-12-05T19:00:00.000Z';
const finishedAt = new Date('2026-12-05T20:00:00.000Z');

const set = (overrides: Partial<CompletedSet> = {}): CompletedSet => ({
  rowKey: '10:0',
  exerciseId: 1,
  plannedSetId: 100,
  order: 1,
  setType: 'Working',
  weight: 80,
  weightType: 'Kg',
  reps: 8,
  completedAt: '2026-12-05T19:10:00.000Z',
  observations: null,
  ...overrides,
});

describe('buildWorkoutSessionPayload', () => {
  it('monta o request da API com as séries em ordem de conclusão', () => {
    const payload = buildWorkoutSessionPayload({
      clientId: CLIENT_ID,
      workoutId: 7,
      startedAt,
      finishedAt,
      observations: '  Bom treino  ',
      sets: [
        set({ rowKey: '10:1', order: 2, completedAt: '2026-12-05T19:12:00.000Z' }),
        set({
          rowKey: '11:0',
          order: 1,
          plannedSetId: null,
          exerciseId: 2,
          weight: 82.456,
          observations: '  Pegada aberta ',
        }),
      ],
    });

    expect(payload).toEqual<CreateWorkoutSessionRequest>({
      clientId: CLIENT_ID,
      workoutId: 7,
      startedAt,
      finishedAt: finishedAt.toISOString(),
      observations: 'Bom treino',
      sets: [
        {
          exerciseId: 2,
          plannedSetId: null,
          setType: 'Working',
          weight: 82.46,
          weightType: 'Kg',
          reps: 8,
          completedAt: '2026-12-05T19:10:00.000Z',
          observations: 'Pegada aberta',
        },
        {
          exerciseId: 1,
          plannedSetId: 100,
          setType: 'Working',
          weight: 80,
          weightType: 'Kg',
          reps: 8,
          completedAt: '2026-12-05T19:12:00.000Z',
          observations: null,
        },
      ],
    });
    expect(validateWorkoutSessionPayload(payload, finishedAt)).toEqual([]);
  });

  it('observação vazia vai como null', () => {
    const payload = buildWorkoutSessionPayload({
      clientId: CLIENT_ID,
      workoutId: 7,
      startedAt,
      finishedAt,
      observations: '   ',
      sets: [set()],
    });

    expect(payload.observations).toBeNull();
  });

  it('finalizar no mesmo segundo do início ainda gera fim depois do início', () => {
    const payload = buildWorkoutSessionPayload({
      clientId: CLIENT_ID,
      workoutId: 7,
      startedAt,
      finishedAt: new Date(startedAt),
      sets: [set({ completedAt: startedAt })],
    });

    expect(Date.parse(payload.finishedAt)).toBeGreaterThan(Date.parse(payload.startedAt));
    expect(validateWorkoutSessionPayload(payload, finishedAt)).toEqual([]);
  });

  it('série com horário fora do treino (relógio mudou) fica dentro do intervalo', () => {
    const payload = buildWorkoutSessionPayload({
      clientId: CLIENT_ID,
      workoutId: 7,
      startedAt,
      finishedAt,
      sets: [
        set({ completedAt: '2026-12-05T18:00:00.000Z' }),
        set({ rowKey: '10:1', order: 2, completedAt: '2026-12-05T21:00:00.000Z' }),
      ],
    });

    expect(payload.sets.map((item) => item.completedAt)).toEqual([
      startedAt,
      finishedAt.toISOString(),
    ]);
    expect(validateWorkoutSessionPayload(payload, finishedAt)).toEqual([]);
  });
});

describe('validateWorkoutSessionPayload', () => {
  const valid = (): CreateWorkoutSessionRequest =>
    buildWorkoutSessionPayload({
      clientId: CLIENT_ID,
      workoutId: 7,
      startedAt,
      finishedAt,
      sets: [set()],
    });

  it('exige ao menos uma série', () => {
    expect(validateWorkoutSessionPayload({ ...valid(), sets: [] }, finishedAt)).toContain(
      'Conclua ao menos uma série para finalizar o treino.',
    );
  });

  it('recusa clientId vazio e ficha inválida', () => {
    const errors = validateWorkoutSessionPayload(
      { ...valid(), clientId: '00000000-0000-0000-0000-000000000000', workoutId: 0 },
      finishedAt,
    );

    expect(errors).toEqual(
      expect.arrayContaining(['Identificador do treino inválido.', 'Ficha do treino inválida.']),
    );
  });

  it('recusa datas no futuro além da tolerância de 5 minutos', () => {
    const now = new Date('2026-12-05T19:50:00.000Z');

    expect(validateWorkoutSessionPayload(valid(), now)).toEqual([
      'O fim do treino está no futuro. Confira a data e a hora do aparelho.',
    ]);
    expect(validateWorkoutSessionPayload(valid(), new Date('2026-12-05T19:56:00.000Z'))).toEqual(
      [],
    );
  });

  it('recusa fim antes do início', () => {
    const errors = validateWorkoutSessionPayload(
      { ...valid(), finishedAt: '2026-12-05T18:00:00.000Z' },
      finishedAt,
    );

    expect(errors).toContain('O fim do treino precisa ser depois do início.');
  });

  it('confere cada série como o SessionSetRequestValidator', () => {
    const base = valid().sets[0]!;
    const errors = validateWorkoutSessionPayload(
      {
        ...valid(),
        observations: 'x'.repeat(501),
        sets: [
          { ...base, exerciseId: 0 },
          { ...base, plannedSetId: 0 },
          { ...base, reps: 0 },
          { ...base, weight: -1 },
          { ...base, completedAt: '2026-12-05T18:00:00.000Z' },
          { ...base, observations: 'x'.repeat(501) },
        ],
      },
      finishedAt,
    );

    expect(errors).toEqual([
      'As observações aceitam até 500 caracteres.',
      'Série 1: exercício inválido.',
      'Série 2: série planejada inválida.',
      'Série 3: repetições precisam ser maiores que zero.',
      'Série 4: carga inválida.',
      'Série 5: concluída fora do horário do treino.',
      'Série 6: a observação aceita até 500 caracteres.',
    ]);
  });
});

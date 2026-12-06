import { buildCardioPayload, validateCardioPayload } from './payload';

const CLIENT_ID = '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b';
const startedAt = '2026-12-05T20:00:00.000Z';
const finishedAt = new Date('2026-12-05T20:45:00.000Z');

describe('buildCardioPayload', () => {
  it('monta o request da API', () => {
    expect(buildCardioPayload({ clientId: CLIENT_ID, startedAt, finishedAt })).toEqual({
      clientId: CLIENT_ID,
      startedAt,
      finishedAt: '2026-12-05T20:45:00.000Z',
    });
  });

  it('fim antes do início (relógio ajustado) vira o próprio início', () => {
    const payload = buildCardioPayload({
      clientId: CLIENT_ID,
      startedAt,
      finishedAt: new Date('2026-12-05T19:00:00.000Z'),
    });

    expect(payload.finishedAt).toBe(startedAt);
    expect(validateCardioPayload(payload, finishedAt)).toEqual([]);
  });
});

describe('validateCardioPayload', () => {
  const valid = () => buildCardioPayload({ clientId: CLIENT_ID, startedAt, finishedAt });

  it('payload certo passa', () => {
    expect(validateCardioPayload(valid(), finishedAt)).toEqual([]);
  });

  it('recusa clientId vazio', () => {
    expect(
      validateCardioPayload(
        { ...valid(), clientId: '00000000-0000-0000-0000-000000000000' },
        finishedAt,
      ),
    ).toEqual(['Identificador do cardio inválido.']);
  });

  it('sem tolerância de relógio: fim depois de agora é recusado', () => {
    expect(validateCardioPayload(valid(), new Date('2026-12-05T20:44:59.000Z'))).toEqual([
      'O fim do cardio está no futuro. Confira a data e a hora do aparelho.',
    ]);
  });

  it('recusa fim antes do início', () => {
    expect(
      validateCardioPayload({ ...valid(), finishedAt: '2026-12-05T19:00:00.000Z' }, finishedAt),
    ).toEqual(['O fim do cardio precisa ser depois do início.']);
  });
});

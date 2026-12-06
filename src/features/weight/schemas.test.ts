import { createWeightEntrySchema } from '@/features/weight/schemas';

const schema = createWeightEntrySchema(() => '2026-12-05');

function messagesOf(input: { entryDate: string; weight: string }) {
  const result = schema.safeParse(input);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );
}

describe('weightEntrySchema', () => {
  it('converte data DD/MM/AAAA e peso com vírgula para o contrato', () => {
    const result = schema.safeParse({ entryDate: '05/12/2026', weight: '82,5' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ entryDate: '2026-12-05', weight: 82.5 });
  });

  it.each([
    ['82.5', 82.5],
    [' 80 ', 80],
    ['79,25', 79.25],
    ['500', 500],
  ])('aceita o peso "%s"', (weight, expected) => {
    expect(schema.safeParse({ entryDate: '1/12/2026', weight }).data?.weight).toBe(expected);
  });

  it('exige data e peso', () => {
    expect(messagesOf({ entryDate: '', weight: '' })).toEqual({
      entryDate: 'Informe a data.',
      weight: 'Informe o peso.',
    });
  });

  it.each(['0', '0,0', '500,01', '-80', 'abc', '80,5,1', '1.250,5'])(
    'recusa o peso "%s"',
    (weight) => {
      expect(messagesOf({ entryDate: '05/12/2026', weight }).weight).toBe(
        'Informe um peso maior que 0 e até 500 kg.',
      );
    },
  );

  it('recusa mais de 2 casas decimais', () => {
    expect(messagesOf({ entryDate: '05/12/2026', weight: '80,125' })).toEqual({
      weight: 'Use no máximo 2 casas decimais.',
    });
  });

  it.each(['2026-12-05', '31/02/2026', '5/12/26', '05-12-2026'])('recusa a data "%s"', (date) => {
    expect(messagesOf({ entryDate: date, weight: '80' })).toEqual({
      entryDate: 'Informe a data no formato DD/MM/AAAA.',
    });
  });

  it('recusa data no futuro', () => {
    expect(messagesOf({ entryDate: '06/12/2026', weight: '80' })).toEqual({
      entryDate: 'A data não pode ser no futuro.',
    });
  });
});

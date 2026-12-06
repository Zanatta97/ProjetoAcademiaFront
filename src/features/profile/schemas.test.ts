import { toProfileFormInput } from '@/features/profile/logic/profileDefaults';
import { profileSchema, type ProfileFormInput } from '@/features/profile/schemas';

const valid: ProfileFormInput = {
  heightCm: '180',
  defaultRestTimeSeconds: '90',
  weeklyCardioGoalMinutes: '150',
  timeZone: 'America/Sao_Paulo',
};

function messagesOf(input: ProfileFormInput) {
  const result = profileSchema.safeParse(input);
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );
}

describe('profileSchema', () => {
  it('converte o texto do formulário para o contrato da API', () => {
    expect(profileSchema.parse(valid)).toEqual({
      heightCm: 180,
      defaultRestTimeSeconds: 90,
      weeklyCardioGoalMinutes: 150,
      timeZone: 'America/Sao_Paulo',
    });
  });

  it('altura vazia vai como null e o fuso perde os espaços', () => {
    expect(profileSchema.parse({ ...valid, heightCm: ' ', timeZone: ' Europe/Lisbon ' })).toEqual(
      expect.objectContaining({ heightCm: null, timeZone: 'Europe/Lisbon' }),
    );
  });

  it('aceita meta de cardio zero', () => {
    expect(profileSchema.parse({ ...valid, weeklyCardioGoalMinutes: '0' })).toEqual(
      expect.objectContaining({ weeklyCardioGoalMinutes: 0 }),
    );
  });

  it.each(['49', '301', '1,75', 'abc'])('recusa a altura "%s"', (heightCm) => {
    expect(messagesOf({ ...valid, heightCm })).toEqual({
      heightCm: 'Informe a altura em cm, entre 50 e 300.',
    });
  });

  it('exige descanso, meta e fuso', () => {
    expect(
      messagesOf({
        heightCm: '',
        defaultRestTimeSeconds: '',
        weeklyCardioGoalMinutes: '',
        timeZone: '',
      }),
    ).toEqual({
      defaultRestTimeSeconds: 'Informe o descanso padrão.',
      weeklyCardioGoalMinutes: 'Informe a meta semanal (0 para nenhuma).',
      timeZone: 'Informe o fuso horário.',
    });
  });

  it.each(['0', '3601', '90.5'])('recusa o descanso "%s"', (defaultRestTimeSeconds) => {
    expect(messagesOf({ ...valid, defaultRestTimeSeconds })).toEqual({
      defaultRestTimeSeconds: 'Informe o descanso em segundos, de 1 a 3600.',
    });
  });

  it('recusa meta negativa ou acima de uma semana', () => {
    expect(messagesOf({ ...valid, weeklyCardioGoalMinutes: '-10' })).toHaveProperty(
      'weeklyCardioGoalMinutes',
    );
    expect(messagesOf({ ...valid, weeklyCardioGoalMinutes: '10081' })).toHaveProperty(
      'weeklyCardioGoalMinutes',
    );
  });

  it('recusa fuso que não existe', () => {
    expect(messagesOf({ ...valid, timeZone: 'Brasil/Gaucho' })).toEqual({
      timeZone: 'Fuso inválido. Use o formato Região/Cidade, ex.: America/Sao_Paulo.',
    });
  });
});

describe('toProfileFormInput', () => {
  it('perfil padrão da API (nunca salvo): altura vazia e os padrões do domínio', () => {
    expect(
      toProfileFormInput({
        userId: 'u1',
        heightCm: null,
        defaultRestTimeSeconds: 90,
        weeklyCardioGoalMinutes: 0,
        timeZone: 'America/Sao_Paulo',
      }),
    ).toEqual({
      heightCm: '',
      defaultRestTimeSeconds: '90',
      weeklyCardioGoalMinutes: '0',
      timeZone: 'America/Sao_Paulo',
    });
  });

  it('fuso vazio cai no do aparelho', () => {
    const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    expect(
      toProfileFormInput({
        userId: 'u1',
        heightCm: 180,
        defaultRestTimeSeconds: 90,
        weeklyCardioGoalMinutes: 0,
        timeZone: '',
      }).timeZone,
    ).toBe(deviceTimeZone);
  });

  it('com perfil, usa os valores dele', () => {
    expect(
      toProfileFormInput({
        userId: 'u1',
        heightCm: null,
        defaultRestTimeSeconds: 120,
        weeklyCardioGoalMinutes: 150,
        timeZone: 'Europe/Lisbon',
      }),
    ).toEqual({
      heightCm: '',
      defaultRestTimeSeconds: '120',
      weeklyCardioGoalMinutes: '150',
      timeZone: 'Europe/Lisbon',
    });
  });
});

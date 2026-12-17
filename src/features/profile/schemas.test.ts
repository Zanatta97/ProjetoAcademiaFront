import { toProfileFormInput } from '@/features/profile/logic/profileDefaults';
import { NAME_MAX_LENGTH, profileSchema, type ProfileFormInput } from '@/features/profile/schemas';
import type { UserProfileResponse } from '@/features/profile/types';

const valid: ProfileFormInput = {
  name: 'Ana Souza',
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
      name: 'Ana Souza',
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

  it('nome perde os espaços das pontas; vazio ou só espaços vai como null', () => {
    expect(profileSchema.parse({ ...valid, name: '  Ana Souza ' })).toEqual(
      expect.objectContaining({ name: 'Ana Souza' }),
    );
    expect(profileSchema.parse({ ...valid, name: '' })).toEqual(
      expect.objectContaining({ name: null }),
    );
    expect(profileSchema.parse({ ...valid, name: '   ' })).toEqual(
      expect.objectContaining({ name: null }),
    );
  });

  it('nome aceita até 100 caracteres', () => {
    expect(profileSchema.safeParse({ ...valid, name: 'a'.repeat(NAME_MAX_LENGTH) }).success).toBe(
      true,
    );
    expect(messagesOf({ ...valid, name: 'a'.repeat(NAME_MAX_LENGTH + 1) })).toEqual({
      name: 'O nome pode ter no máximo 100 caracteres.',
    });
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
        name: '',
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
        name: null,
        heightCm: null,
        defaultRestTimeSeconds: 90,
        weeklyCardioGoalMinutes: 0,
        timeZone: 'America/Sao_Paulo',
      }),
    ).toEqual({
      name: '',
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
        name: null,
        heightCm: 180,
        defaultRestTimeSeconds: 90,
        weeklyCardioGoalMinutes: 0,
        timeZone: '',
      }).timeZone,
    ).toBe(deviceTimeZone);
  });

  it('API que ainda não devolve o nome: campo vazio', () => {
    // Resposta anterior ao campo `name`, como chega em tempo de execução.
    const legacy = {
      userId: 'u1',
      heightCm: null,
      defaultRestTimeSeconds: 90,
      weeklyCardioGoalMinutes: 0,
      timeZone: 'America/Sao_Paulo',
    } as unknown as UserProfileResponse;

    expect(toProfileFormInput(legacy).name).toBe('');
  });

  it('com perfil, usa os valores dele', () => {
    expect(
      toProfileFormInput({
        userId: 'u1',
        name: 'Ana Souza',
        heightCm: null,
        defaultRestTimeSeconds: 120,
        weeklyCardioGoalMinutes: 150,
        timeZone: 'Europe/Lisbon',
      }),
    ).toEqual({
      name: 'Ana Souza',
      heightCm: '',
      defaultRestTimeSeconds: '120',
      weeklyCardioGoalMinutes: '150',
      timeZone: 'Europe/Lisbon',
    });
  });
});

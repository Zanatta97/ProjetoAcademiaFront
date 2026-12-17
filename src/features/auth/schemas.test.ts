import { loginSchema, registerSchema } from '@/features/auth/schemas';
import { NAME_MAX_LENGTH } from '@/features/profile/schemas';

function messagesOf(result: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  );
}

describe('loginSchema', () => {
  it('aceita e-mail válido e tira os espaços das pontas', () => {
    const result = loginSchema.safeParse({ email: '  ana@exemplo.com ', password: 'x' });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ email: 'ana@exemplo.com', password: 'x' });
  });

  it('exige e-mail e senha', () => {
    const result = loginSchema.safeParse({ email: '', password: '' });

    expect(messagesOf(result)).toEqual({
      email: 'Informe o e-mail.',
      password: 'Informe a senha.',
    });
  });

  it('recusa e-mail inválido', () => {
    const result = loginSchema.safeParse({ email: 'ana@', password: 'segredo123' });

    expect(messagesOf(result)).toEqual({ email: 'Informe um e-mail válido.' });
  });
});

describe('registerSchema', () => {
  const valid = {
    name: 'Ana Souza',
    email: 'ana@exemplo.com',
    password: 'segredo123',
    confirmPassword: 'segredo123',
  };

  it('aceita cadastro válido', () => {
    expect(registerSchema.safeParse(valid).success).toBe(true);
  });

  it('tira os espaços das pontas do nome', () => {
    expect(registerSchema.parse({ ...valid, name: '  Ana Souza ' }).name).toBe('Ana Souza');
  });

  it.each(['', '   '])('exige o nome (%p)', (name) => {
    expect(messagesOf(registerSchema.safeParse({ ...valid, name }))).toEqual({
      name: 'Informe o nome.',
    });
  });

  it('nome aceita até 100 caracteres', () => {
    expect(registerSchema.safeParse({ ...valid, name: 'a'.repeat(NAME_MAX_LENGTH) }).success).toBe(
      true,
    );
    expect(
      messagesOf(registerSchema.safeParse({ ...valid, name: 'a'.repeat(NAME_MAX_LENGTH + 1) })),
    ).toEqual({ name: 'O nome pode ter no máximo 100 caracteres.' });
  });

  it('exige senha de pelo menos 8 caracteres', () => {
    const result = registerSchema.safeParse({
      ...valid,
      password: '1234567',
      confirmPassword: '1234567',
    });

    expect(messagesOf(result)).toEqual({
      password: 'A senha precisa ter pelo menos 8 caracteres.',
    });
  });

  it('aceita exatamente 8 caracteres', () => {
    expect(
      registerSchema.safeParse({ ...valid, password: '12345678', confirmPassword: '12345678' })
        .success,
    ).toBe(true);
  });

  it('exige confirmação igual à senha', () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: 'segredo124' });

    expect(messagesOf(result)).toEqual({ confirmPassword: 'As senhas não coincidem.' });
  });

  it('exige a confirmação preenchida', () => {
    const result = registerSchema.safeParse({ ...valid, confirmPassword: '' });

    expect(messagesOf(result).confirmPassword).toBe('Confirme a senha.');
  });
});

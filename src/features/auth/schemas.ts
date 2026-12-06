import { z } from 'zod';

/** Mesma regra do Identity na API (senha mínima de 8, sem exigência de complexidade). */
export const PASSWORD_MIN_LENGTH = 8;

const emailField = z
  .string()
  .trim()
  .min(1, 'Informe o e-mail.')
  .pipe(z.email('Informe um e-mail válido.'));

export const loginSchema = z.object({
  email: emailField,
  // No login só se exige a senha preenchida: a regra de tamanho é do cadastro.
  password: z.string().min(1, 'Informe a senha.'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    email: emailField,
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`,
      ),
    confirmPassword: z.string().min(1, 'Confirme a senha.'),
  })
  // Confirmação vazia já tem a própria mensagem ("Confirme a senha."); aqui só a divergência.
  .refine((values) => !values.confirmPassword || values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'As senhas não coincidem.',
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

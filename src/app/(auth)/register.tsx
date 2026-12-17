import { useState } from 'react';
import { router } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { Banner, Button, Input } from '@/components/ui';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { AuthSwitchLink } from '@/features/auth/components/AuthSwitchLink';
import { useRegisterMutation } from '@/features/auth/queries';
import {
  PASSWORD_MIN_LENGTH,
  registerSchema,
  type RegisterFormValues,
} from '@/features/auth/schemas';
import { NAME_MAX_LENGTH } from '@/features/profile/schemas';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { applyFieldErrors } from '@/utils/formErrors';

const FIELDS = ['email', 'password'] as const;

export default function RegisterScreen() {
  const registerMutation = useRegisterMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const { control, handleSubmit, setError, setFocus } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  });

  const submitting = registerMutation.isPending;

  const onSubmit = handleSubmit(async ({ name, email, password }) => {
    setFormError(null);
    try {
      // Cadastra, já entra e salva o nome no perfil; a guarda do _layout leva às abas.
      await registerMutation.mutateAsync({ name, email, password });
    } catch (error) {
      if (!applyFieldErrors(error, FIELDS, setError)) {
        setFormError(getErrorMessage(error, 'register'));
      }
    }
  });

  return (
    <AuthLayout
      title="Criar conta"
      subtitle="Cadastre-se para montar suas fichas e registrar os treinos."
      footer={
        <AuthSwitchLink
          question="Já tem conta?"
          actionLabel="Entrar"
          disabled={submitting}
          onPress={() => router.replace('/login')}
        />
      }
    >
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Nome"
            placeholder="Como quer ser chamado"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            maxLength={NAME_MAX_LENGTH}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('email')}
          />
        )}
      />
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="E-mail"
            placeholder="voce@exemplo.com"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('password')}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Senha"
            hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('confirmPassword')}
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Confirmar senha"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            onSubmitEditing={() => void onSubmit()}
          />
        )}
      />

      {formError && <Banner message={formError} />}

      <Button label="Criar conta" onPress={() => void onSubmit()} loading={submitting} fullWidth />
    </AuthLayout>
  );
}

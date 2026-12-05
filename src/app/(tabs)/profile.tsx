import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut } from 'lucide-react-native';

import {
  Banner,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  Screen,
  Text,
} from '@/components/ui';
import { BodyStatsCard } from '@/features/profile/components/BodyStatsCard';
import { toProfileFormInput } from '@/features/profile/logic/profileDefaults';
import { useBmiQuery, useProfileQuery, useUpdateProfileMutation } from '@/features/profile/queries';
import {
  profileSchema,
  type ProfileFormInput,
  type ProfileFormValues,
} from '@/features/profile/schemas';
import { calculateBmi } from '@/features/weight/logic/bmi';
import { useWeightEntriesQuery } from '@/features/weight/queries';
import { useAuthStore } from '@/lib/auth/authStore';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { getOfflineNotice } from '@/lib/query/cachedQuery';
import { colors, spacing } from '@/theme';
import { getDeviceTimeZone } from '@/utils/dates';
import { formatDuration } from '@/utils/format';
import { applyFieldErrors } from '@/utils/formErrors';
import { parseInteger } from '@/utils/number';

const FIELDS = [
  'heightCm',
  'defaultRestTimeSeconds',
  'weeklyCardioGoalMinutes',
  'timeZone',
] as const;

export default function ProfileScreen() {
  const email = useAuthStore((state) => state.email);
  const [saved, setSaved] = useState(false);

  const profileQuery = useProfileQuery();
  const profile = profileQuery.data?.data ?? null;
  const heightCm = profile?.heightCm ?? null;

  // Sem altura a API não calcula o IMC (responde erro): nem consulta.
  const bmiQuery = useBmiQuery({ enabled: profileQuery.isSuccess && heightCm !== null });
  const weightQuery = useWeightEntriesQuery();

  const latestEntry = weightQuery.data?.pages[0]?.data.items[0] ?? null;
  const bmiData = heightCm !== null ? (bmiQuery.data?.data ?? null) : null;
  const weightKg = bmiData?.lastWeightKg ?? latestEntry?.weight ?? null;
  const weightDate = bmiData?.lastWeightDate ?? latestEntry?.entryDate ?? null;
  // O valor da API vale; o cálculo local cobre a falta dele (ex.: sem rede e sem cache do IMC).
  const bmi = bmiData?.bmi ?? calculateBmi(weightKg, heightCm);
  const statsLoading = weightQuery.isPending || (heightCm !== null && bmiQuery.isPending);

  const offlineNotice =
    getOfflineNotice(profileQuery.data) ??
    getOfflineNotice(bmiQuery.data) ??
    getOfflineNotice(weightQuery.data?.pages.find((page) => page.fromCache));

  const initialValues = useMemo(() => toProfileFormInput(profile), [profile]);

  const refreshing = profileQuery.isRefetching || bmiQuery.isRefetching || weightQuery.isRefetching;
  const refresh = () => {
    void profileQuery.refetch();
    void weightQuery.refetch();
    if (heightCm !== null) {
      void bmiQuery.refetch();
    }
  };

  const header = (
    <View style={styles.header}>
      <Text variant="title" accessibilityRole="header">
        Perfil
      </Text>
      {email && <Text color="textMuted">{email}</Text>}
    </View>
  );

  if (profileQuery.isPending) {
    return (
      <Screen>
        {header}
        <LoadingState message="Carregando o perfil" />
      </Screen>
    );
  }

  if (profileQuery.isError) {
    return (
      <Screen>
        {header}
        <ErrorState
          title="Não foi possível carregar o perfil"
          message={getErrorMessage(profileQuery.error)}
          onRetry={() => void profileQuery.refetch()}
          retrying={profileQuery.isFetching}
        />
        <SignOutButton />
      </Screen>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen
        scrollable
        contentStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
            progressBackgroundColor={colors.card}
          />
        }
      >
        {header}

        {offlineNotice && <Banner tone="offline" message={offlineNotice} />}

        <BodyStatsCard
          weightKg={weightKg}
          weightDate={weightDate}
          bmi={bmi}
          heightMissing={heightCm === null}
          loading={statsLoading}
          onOpenHistory={() => router.push('/weight')}
        />

        <ProfileEditor
          // Dado novo do servidor (ex.: depois de salvar) remonta o formulário com os valores salvos.
          key={profileQuery.dataUpdatedAt}
          initialValues={initialValues}
          isNewProfile={profile === null}
          saved={saved}
          onSaved={() => setSaved(true)}
        />

        <SignOutButton />
      </Screen>
    </KeyboardAvoidingView>
  );
}

interface ProfileEditorProps {
  initialValues: ProfileFormInput;
  /** Perfil ainda não salvo na API: o botão fica liberado mesmo sem alteração (salva os padrões). */
  isNewProfile: boolean;
  /** Último salvamento deu certo: mostra a confirmação enquanto o formulário não muda. */
  saved: boolean;
  onSaved: () => void;
}

function ProfileEditor({ initialValues, isNewProfile, saved, onSaved }: ProfileEditorProps) {
  const updateMutation = useUpdateProfileMutation();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError,
    setFocus,
    reset,
    formState: { isDirty },
  } = useForm<ProfileFormInput, unknown, ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: initialValues,
  });

  const submitting = updateMutation.isPending;
  const restSeconds = parseInteger(useWatch({ control, name: 'defaultRestTimeSeconds' }));
  const deviceTimeZone = getDeviceTimeZone();

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const savedProfile = await updateMutation.mutateAsync(values);
      // Os valores salvos passam a ser a base do formulário (sem alteração pendente).
      reset(toProfileFormInput(savedProfile));
      onSaved();
    } catch (error) {
      if (!applyFieldErrors(error, FIELDS, setError)) {
        setFormError(getErrorMessage(error));
      }
    }
  });

  return (
    <Card style={styles.form}>
      <Text variant="heading">Preferências</Text>

      <Controller
        control={control}
        name="heightCm"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Altura (cm)"
            placeholder="Ex.: 175"
            hint="Opcional. Usada no cálculo do IMC."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            keyboardType="number-pad"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('defaultRestTimeSeconds')}
          />
        )}
      />
      <Controller
        control={control}
        name="defaultRestTimeSeconds"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Descanso padrão (segundos)"
            hint={
              restSeconds !== null && restSeconds > 0
                ? `Equivale a ${formatDuration(restSeconds)} (mm:ss).`
                : 'Tempo entre séries quando a ficha não define outro.'
            }
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            keyboardType="number-pad"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('weeklyCardioGoalMinutes')}
          />
        )}
      />
      <Controller
        control={control}
        name="weeklyCardioGoalMinutes"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Meta semanal de cardio (min)"
            hint="0 para não acompanhar meta."
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            keyboardType="number-pad"
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => setFocus('timeZone')}
          />
        )}
      />
      <Controller
        control={control}
        name="timeZone"
        render={({ field, fieldState }) => (
          <Input
            ref={field.ref}
            label="Fuso horário"
            placeholder="America/Sao_Paulo"
            hint={`Define a semana do painel. Fuso do aparelho: ${deviceTimeZone}.`}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={fieldState.error?.message}
            disabled={submitting}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={() => void onSubmit()}
          />
        )}
      />

      {formError && <Banner message={formError} />}
      {saved && !isDirty && !formError && (
        <Text variant="caption" color="textMuted" accessibilityLiveRegion="polite">
          Alterações salvas.
        </Text>
      )}

      <Button
        label="Salvar"
        onPress={() => void onSubmit()}
        loading={submitting}
        disabled={!isDirty && !isNewProfile}
        fullWidth
      />
    </Card>
  );
}

function SignOutButton() {
  const signOut = useAuthStore((state) => state.signOut);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      // Ao terminar, a guarda do _layout leva ao login; esta tela é desmontada.
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <View style={styles.footer}>
      <Button
        label="Sair"
        variant="secondary"
        icon={<LogOut size={18} color={colors.textMain} />}
        onPress={() => void handleSignOut()}
        loading={signingOut}
        fullWidth
        accessibilityHint="Encerra a sessão neste aparelho"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  form: {
    gap: spacing.lg,
  },
  footer: {
    marginTop: 'auto',
    paddingTop: spacing.sm,
  },
});

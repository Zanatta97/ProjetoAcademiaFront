import { KeyboardAvoidingView, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { Screen, ScreenHeader } from '@/components/ui';
import { ExerciseForm } from '@/features/exercises/components/ExerciseForm';
import { useCreateExerciseMutation } from '@/features/exercises/queries';

export default function NewExerciseScreen() {
  const createMutation = useCreateExerciseMutation();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen scrollable edges={['top', 'bottom']}>
        <ScreenHeader title="Novo exercício" onBack={() => router.back()} />
        <ExerciseForm
          submitLabel="Criar exercício"
          onSubmit={async (values) => {
            await createMutation.mutateAsync(values);
            // Volta ao catálogo (ou ao seletor), que já recarregou com o exercício novo.
            router.back();
          }}
        />
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});

import { KeyboardAvoidingView, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { Screen, ScreenHeader } from '@/components/ui';
import { WorkoutForm } from '@/features/workouts/components/WorkoutForm';
import { openExercisePicker } from '@/features/workouts/exercisePicker';
import { useCreateWorkoutMutation } from '@/features/workouts/queries';

export default function NewWorkoutScreen() {
  const createMutation = useCreateWorkoutMutation();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.flex}>
      <Screen scrollable edges={['top', 'bottom']}>
        <ScreenHeader title="Nova ficha" onBack={() => router.back()} />
        <WorkoutForm
          submitLabel="Criar ficha"
          onPickExercise={openExercisePicker}
          onSubmit={async (values) => {
            const workout = await createMutation.mutateAsync(values);
            // A ficha nova abre no detalhe; voltar dali leva à lista, não ao formulário.
            router.replace({ pathname: '/workouts/[id]', params: { id: String(workout.id) } });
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

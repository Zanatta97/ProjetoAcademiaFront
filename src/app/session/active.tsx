import { router, useLocalSearchParams } from 'expo-router';
import { Dumbbell } from 'lucide-react-native';

import { EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { colors } from '@/theme';

/**
 * Treino ativo (tela cheia, sem a barra de abas). Provisória: recebe `workoutId` e a próxima
 * entrega implementa o registro série a série, o timer de descanso e a gravação local.
 */
export default function ActiveSessionScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Treino ativo" onBack={() => router.back()} />
      <EmptyState
        icon={<Dumbbell size={32} color={colors.textMuted} strokeWidth={1.75} />}
        title="Treino ativo — próxima etapa"
        message={
          workoutId
            ? 'O registro série a série desta ficha chega na próxima entrega.'
            : 'Escolha uma ficha na aba Treinos para iniciar.'
        }
        actionLabel="Voltar"
        onAction={() => router.back()}
      />
    </Screen>
  );
}

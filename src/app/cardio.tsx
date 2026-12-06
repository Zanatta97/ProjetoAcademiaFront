import { router } from 'expo-router';
import { HeartPulse } from 'lucide-react-native';

import { EmptyState, Screen, ScreenHeader } from '@/components/ui';
import { colors } from '@/theme';

/** Cardio (tela cheia). Provisória: o cronômetro de cardio chega na próxima entrega. */
export default function CardioScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title="Cardio" onBack={() => router.back()} />
      <EmptyState
        icon={<HeartPulse size={32} color={colors.textMuted} strokeWidth={1.75} />}
        title="Cardio — próxima etapa"
        message="O cronômetro de cardio chega na próxima entrega."
        actionLabel="Voltar"
        onAction={() => router.back()}
      />
    </Screen>
  );
}

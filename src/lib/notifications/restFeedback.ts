import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';

// O mesmo bipe do canal de notificação (`rest-timer-media`).
const REST_END_SOUND_ASSET: number = require('../../../assets/sounds/rest_end.wav');

let player: AudioPlayer | null = null;
let audioModeReady: Promise<void> | null = null;

function getPlayer(): AudioPlayer {
  // Criado uma vez e reaproveitado: o bipe toca várias vezes no mesmo treino.
  player ??= createAudioPlayer(REST_END_SOUND_ASSET);
  return player;
}

/**
 * Fim do descanso com o app aberto: bipe e vibração. O bipe mistura com a música do usuário (não
 * pausa o player dele) e toca mesmo no modo silencioso do iOS. Falha de áudio ou de vibração não
 * pode derrubar o treino: é só aviso.
 */
export async function playRestEndFeedback(): Promise<void> {
  try {
    audioModeReady ??= setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'duckOthers',
      shouldPlayInBackground: false,
    }).catch(() => undefined);
    await audioModeReady;

    const audio = getPlayer();
    await audio.seekTo(0);
    audio.play();
  } catch {
    // Sem som: a vibração e o aviso verde da tela continuam.
  }

  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Aparelho sem motor de vibração.
  }
}

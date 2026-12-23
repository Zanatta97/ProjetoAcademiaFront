/**
 * Aviso do fim do descanso por notificação local agendada. É o sistema operacional que dispara no
 * horário, então o aviso chega com o app em segundo plano, fechado ou com a tela bloqueada.
 *
 * Com o app aberto a notificação não aparece: o app toca o bipe e vibra sozinho.
 */
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  AndroidAudioContentType,
  AndroidAudioUsage,
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications';

import { notificationColor } from '@/theme';

import { playRestEndFeedback } from './restFeedback';

export const REST_TIMER_CHANNEL_ID = 'rest-timer-media';
/** Canal das versões anteriores, que tocava no volume de notificação. Só existe aqui para ser apagado. */
const LEGACY_REST_TIMER_CHANNEL_ID = 'rest-timer';
/** Arquivo em `assets/sounds`, copiado para o app pelo plugin do `expo-notifications`. */
export const REST_END_SOUND = 'rest_end.wav';

const REST_END_KIND = 'rest-end';
const VIBRATION_PATTERN = [0, 300, 150, 300];

/**
 * A tela do treino está visível e cuida do aviso (ela observa o timer). Fora dela, com o app
 * aberto, quem toca o bipe é o handler abaixo.
 */
let restAlertHandledByScreen = false;

export function setRestAlertHandledByScreen(handled: boolean): void {
  restAlertHandledByScreen = handled;
}

let channelReady: Promise<void> | null = null;

/**
 * Canal Android do descanso: importância alta (aparece por cima), som próprio e vibração.
 *
 * O som sai como mídia, e não como notificação: no silencioso ou no vibrar o volume de notificação é
 * zero e o Android pula o som. Como mídia, ele segue o volume de mídia e sai no fone, se conectado,
 * ou no alto-falante, também com o app minimizado ou o celular bloqueado.
 *
 * O Android não deixa mudar o som nem o tipo de áudio de um canal já criado, e recriar com o mesmo id
 * traz a configuração antiga de volta: para mudar, use um id novo e apague o canal anterior.
 */
function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return Promise.resolve();
  }
  channelReady ??= Notifications.setNotificationChannelAsync(REST_TIMER_CHANNEL_ID, {
    name: 'Timer de descanso',
    description: 'Avisa quando o descanso entre as séries termina.',
    importance: AndroidImportance.HIGH,
    sound: REST_END_SOUND,
    audioAttributes: {
      usage: AndroidAudioUsage.MEDIA,
      contentType: AndroidAudioContentType.SONIFICATION,
    },
    vibrationPattern: VIBRATION_PATTERN,
    enableVibrate: true,
    lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    lightColor: notificationColor,
  }).then(
    () => {
      // Só depois de o canal novo existir, e sem esperar: se falhar, sobra um canal sem uso.
      void deleteLegacyChannel();
    },
    () => {
      channelReady = null;
    },
  );
  return channelReady;
}

/** Tira o canal antigo das configurações do Android. Apagar um canal que não existe não dá erro. */
async function deleteLegacyChannel(): Promise<void> {
  try {
    await Notifications.deleteNotificationChannelAsync(LEGACY_REST_TIMER_CHANNEL_ID);
  } catch {
    // O canal novo já está pronto; tenta de novo na próxima abertura do app.
  }
}

/** Chamado uma vez na abertura do app: handler de primeiro plano e canal. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const isRestEnd = notification.request.content.data?.kind === REST_END_KIND;
      if (isRestEnd && !restAlertHandledByScreen) {
        void playRestEndFeedback();
      }
      // App aberto: nada de banner nem som do sistema (o app já avisou).
      return {
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
      };
    },
  });
  void ensureChannel();
}

/**
 * Permissão de notificação. Pede só se ainda não foi respondida (o sistema não mostra o pedido de
 * novo depois de uma recusa). Devolve se o aviso vai aparecer.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    // No Android 13+, o pedido só aparece depois que existe um canal.
    await ensureChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) {
      return true;
    }
    if (!current.canAskAgain) {
      return false;
    }
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

/**
 * O Android 12+ só dispara no horário exato com a permissão de alarme exato; sem ela, o aviso pode
 * atrasar com a tela bloqueada. Em outras plataformas, sempre `true`.
 */
export async function canScheduleExactAlarms(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  try {
    const response = await Notifications.getExactAlarmPermissionsAsync();
    return response.granted;
  } catch {
    return true;
  }
}

/** Abre a tela do sistema para liberar alarmes exatos e devolve o estado na volta. */
export async function requestExactAlarms(): Promise<boolean> {
  try {
    const response = await Notifications.requestExactAlarmPermissionsAsync();
    return response.granted;
  } catch {
    return false;
  }
}

/**
 * Agenda o aviso do fim do descanso. Devolve o id para cancelar depois, ou `null` se não conseguiu
 * (o timer da tela continua funcionando).
 */
export async function scheduleRestEnd(at: Date): Promise<string | null> {
  try {
    await ensureChannel();
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Descanso terminado',
        body: 'Hora da próxima série.',
        sound: REST_END_SOUND,
        vibrate: VIBRATION_PATTERN,
        priority: Notifications.AndroidNotificationPriority.HIGH,
        color: notificationColor,
        data: { kind: REST_END_KIND },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: at,
        channelId: REST_TIMER_CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

/** Cancela um aviso agendado (pular, ajustar, finalizar). Id nulo ou já disparado: nada a fazer. */
export async function cancelScheduledNotification(id: string | null): Promise<void> {
  if (!id) {
    return;
  }
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
    // Se já disparou e está na bandeja, tira de lá também.
    await Notifications.dismissNotificationAsync(id);
  } catch {
    // Já não existe.
  }
}

export { playRestEndFeedback } from './restFeedback';

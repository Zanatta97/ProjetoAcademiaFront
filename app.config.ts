import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Perfil do build.
 *
 * - `APP_VARIANT` tem precedência quando definido (`development` ou `production`).
 * - Sem ele, segue o `NODE_ENV` que o Expo CLI define: `expo run:android` (variante debug) e
 *   `expo start` usam `development`; `expo export` e `--variant release` usam `production`.
 *
 * Para gerar o APK de produção localmente, rode o prebuild com `APP_VARIANT=production`, para que a
 * pasta `android/` não herde a liberação de HTTP do build de desenvolvimento.
 */
const appVariant =
  process.env.APP_VARIANT ?? (process.env.NODE_ENV === 'production' ? 'production' : 'development');
const isDevelopment = appVariant === 'development';

// Cor de fundo nativa (splash e ícone adaptativo). Espelha `colors.bg` de `src/theme/colors.ts`.
const BACKGROUND_COLOR = '#0F1016';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Projeto Academia',
  slug: 'projeto-academia',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'projetoacademia',
  userInterfaceStyle: 'dark',
  backgroundColor: BACKGROUND_COLOR,
  android: {
    package: 'com.zanatta97.projetoacademia',
    versionCode: 1,
    adaptiveIcon: {
      backgroundColor: BACKGROUND_COLOR,
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    // Alarme exato: o aviso do fim do descanso chega na hora mesmo com a tela bloqueada. No Android
    // 14+ o usuário precisa liberar em Configurações (o treino ativo oferece o atalho).
    permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-secure-store',
    [
      'expo-notifications',
      {
        // Copiado para res/raw: é o som do canal `rest-timer` (src/lib/notifications).
        sounds: ['./assets/sounds/rest-end.wav'],
        // Ícone pequeno da barra de status: precisa ser monocromático. Cor = `colors.primary`.
        icon: './assets/images/android-icon-monochrome.png',
        color: '#0066FF',
      },
    ],
    [
      'expo-audio',
      {
        // O app só toca o bipe do descanso: sem microfone e sem áudio em segundo plano.
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundPlayback: false,
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: BACKGROUND_COLOR,
        image: './assets/images/splash-icon.png',
        imageWidth: 76,
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          // A API local roda em http na rede; o APK de produção fica só com https.
          usesCleartextTraffic: isDevelopment,
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    appVariant,
    apiUrl: process.env.EXPO_PUBLIC_API_URL,
  },
});

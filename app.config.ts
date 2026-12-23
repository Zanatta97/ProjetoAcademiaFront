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

// Cor de fundo nativa (splash, ícone adaptativo e janela do app). É o preto do fundo do logo.
const BACKGROUND_COLOR = '#000000';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  // Só o nome visível é Fullset. `slug`, `scheme` e `android.package` ficam como estão: trocar o
  // package instalaria outro app ao lado e perderia os dados locais.
  name: 'Fullset',
  slug: 'projeto-academia',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'projetoacademia',
  // Estilo nativo só até o JavaScript carregar: é o padrão do app e combina com a splash preta. Daí em
  // diante quem manda é o modo salvo (`src/theme/useSystemTheme.ts`). Não é `automatic` porque o app
  // não segue o modo do sistema.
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
        // Copiado para res/raw: é o som do canal `rest-timer-media` (src/lib/notifications).
        sounds: ['./assets/sounds/rest_end.wav'],
        // Ícone pequeno da barra de status: precisa ser monocromático. Arquivo próprio porque a
        // margem do ícone adaptativo deixaria o desenho ilegível em 24dp. Cor = `colors.primary`.
        icon: './assets/images/notification-icon.png',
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
        // O Android 12+ recorta a splash num círculo de 192dp; o logo inteiro cabe com folga.
        imageWidth: 180,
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

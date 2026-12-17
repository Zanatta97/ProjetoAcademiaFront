import { useCallback, useEffect, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  type Theme as NavigationTheme,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import type { SQLiteDatabase } from 'expo-sqlite';
import { QueryClientProvider } from '@tanstack/react-query';

import { ErrorState, Screen } from '@/components/ui';
import { useAuthStore } from '@/lib/auth/authStore';
import { getDatabase } from '@/lib/db/database';
import { DatabaseProvider } from '@/lib/db/DatabaseProvider';
import { DialogHost } from '@/lib/dialog/DialogHost';
import { configureNotifications } from '@/lib/notifications';
import { queryClient } from '@/lib/query/queryClient';
import { useSyncTriggers } from '@/lib/sync/useSyncTriggers';
import { useTheme, type Theme } from '@/theme';
import { fontSources } from '@/theme/fonts';
import { useSystemTheme } from '@/theme/useSystemTheme';

// Segura a splash até fontes, banco local e sessão estarem prontos, para a primeira tela não piscar.
void SplashScreen.preventAutoHideAsync();

// Canal do timer de descanso e handler de primeiro plano, antes de qualquer aviso ser agendado.
configureNotifications();

/** Tema do React Navigation a partir da paleta do app. */
function toNavigationTheme({ mode, colors }: Theme): NavigationTheme {
  const navigationBase = mode === 'dark' ? DarkTheme : DefaultTheme;
  return {
    ...navigationBase,
    colors: {
      ...navigationBase.colors,
      primary: colors.primaryText,
      background: colors.bg,
      card: colors.navBar,
      text: colors.textMain,
      border: colors.border,
      notification: colors.primary,
    },
  };
}

type DatabaseState =
  | { status: 'loading' }
  | { status: 'ready'; database: SQLiteDatabase }
  | { status: 'error'; retrying: boolean };

/** Abre o banco local (rodando as migrations) e lê a sessão guardada, em paralelo. */
function useBootstrap() {
  const [databaseState, setDatabaseState] = useState<DatabaseState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getDatabase().then(
      (database) => {
        if (active) setDatabaseState({ status: 'ready', database });
      },
      () => {
        if (active) setDatabaseState({ status: 'error', retrying: false });
      },
    );

    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    void useAuthStore.getState().hydrate();
  }, []);

  const retry = useCallback(() => {
    // Mantém a tela de erro, com o botão em loading, até a nova tentativa terminar.
    setDatabaseState((state) => (state.status === 'error' ? { ...state, retrying: true } : state));
    setAttempt((value) => value + 1);
  }, []);

  return { databaseState, retry };
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontSources);
  const { databaseState, retry } = useBootstrap();
  const authStatus = useAuthStore((state) => state.status);
  const theme = useTheme();
  const navigationTheme = toNavigationTheme(theme);
  // O nome é a cor do conteúdo da barra: ícones claros no escuro, escuros no claro.
  const statusBarStyle = theme.mode === 'dark' ? 'light' : 'dark';

  useSystemTheme();

  // Falha no carregamento da fonte não trava o app: segue com a fonte do sistema.
  const fontsReady = fontsLoaded || fontError !== null;
  const isReady = fontsReady && databaseState.status !== 'loading' && authStatus !== 'loading';

  // Fila de envio: com o banco aberto e alguém logado, ao abrir e ao voltar do segundo plano.
  useSyncTriggers(databaseState.status === 'ready' && authStatus === 'signedIn');

  useEffect(() => {
    if (isReady) {
      void SplashScreen.hideAsync();
    }
  }, [isReady]);

  if (!isReady) {
    return null;
  }

  if (databaseState.status === 'error') {
    return (
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={statusBarStyle} />
        <Screen edges={['top', 'bottom']}>
          <ErrorState
            title="Não foi possível abrir os dados do aparelho"
            message="O banco local não abriu. Tente de novo; se continuar, reinicie o app."
            onRetry={retry}
            retrying={databaseState.retrying}
          />
        </Screen>
      </ThemeProvider>
    );
  }

  const isSignedIn = authStatus === 'signedIn';

  return (
    <QueryClientProvider client={queryClient}>
      <DatabaseProvider database={databaseState.database}>
        <ThemeProvider value={navigationTheme}>
          <StatusBar style={statusBarStyle} />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.colors.bg },
            }}
          >
            <Stack.Protected guard={isSignedIn}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="weight" />
              <Stack.Screen name="exercises/index" />
              <Stack.Screen name="exercises/new" />
              <Stack.Screen name="exercises/[id]" />
              <Stack.Screen name="workouts/new" />
              <Stack.Screen name="workouts/[id]/index" />
              <Stack.Screen name="workouts/[id]/edit" />
              {/* Treino ativo: tela cheia, fora das abas. Sem gesto de voltar por engano. */}
              <Stack.Screen name="session/active" options={{ gestureEnabled: false }} />
              <Stack.Screen name="session/summary" options={{ gestureEnabled: false }} />
              <Stack.Screen name="cardio/index" options={{ gestureEnabled: false }} />
              <Stack.Screen name="cardio/history" />
              <Stack.Screen name="progress/sessions" />
              <Stack.Screen name="progress/exercise/[id]" />
            </Stack.Protected>
            <Stack.Protected guard={!isSignedIn}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
          </Stack>
          <DialogHost />
        </ThemeProvider>
      </DatabaseProvider>
    </QueryClientProvider>
  );
}

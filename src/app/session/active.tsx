import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { AppState, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { BellRing, Dumbbell, Square, Trash2 } from 'lucide-react-native';

import {
  Banner,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  Text,
} from '@/components/ui';
import { RestTimerBar } from '@/features/sessions/components/RestTimerBar';
import {
  SessionExerciseBody,
  SessionExerciseHeader,
} from '@/features/sessions/components/SessionExerciseCard';
import { SessionHeader } from '@/features/sessions/components/SessionHeader';
import { useMissingLastPerformance } from '@/features/sessions/lastPerformance';
import { buildRowHints } from '@/features/sessions/logic/hints';
import { resolveRestSeconds } from '@/features/sessions/logic/restDuration';
import { isFinished, remainingSeconds } from '@/features/sessions/logic/restTimer';
import {
  EMPTY_ROW_VALUES,
  parseObservations,
  parseRowInputs,
  resolveRowInputs,
  type RowInputValues,
} from '@/features/sessions/logic/rowInputs';
import {
  buildExerciseRows,
  orderedExercises,
  type SessionRow,
} from '@/features/sessions/logic/sessionRows';
import { totalVolume } from '@/features/sessions/logic/volume';
import { finishAndSync, useActiveSessionStore } from '@/features/sessions/store';
import type { RowDraft } from '@/features/sessions/types';
import { useWorkoutQuery } from '@/features/workouts/queries';
import { useNow } from '@/hooks/useNow';
import { dialog } from '@/lib/dialog/dialog';
import { getErrorMessage } from '@/lib/http/problemDetails';
import { isNetworkError } from '@/lib/http/ApiError';
import {
  canScheduleExactAlarms,
  playRestEndFeedback,
  requestExactAlarms,
  setRestAlertHandledByScreen,
} from '@/lib/notifications';
import { spacing, useColors } from '@/theme';

/** Só toca o bipe se o fim do descanso acabou de acontecer (não ao reabrir o app bem depois). */
const REST_END_SOUND_WINDOW_MS = 3000;

/**
 * Treino ativo, em tela cheia. Recebe `workoutId`; se já existe um treino em andamento, retoma
 * ele (a sessão fica no SQLite e sobrevive a o app ser morto). Funciona sem rede: a ficha vem do
 * cache e tudo grava no aparelho até finalizar.
 */
export default function ActiveSessionScreen() {
  const colors = useColors();
  useKeepAwake();

  const { workoutId: workoutIdParam } = useLocalSearchParams<{ workoutId?: string }>();
  const requestedId = Number(workoutIdParam);
  const hasRequestedId = Number.isSafeInteger(requestedId) && requestedId > 0;

  const status = useActiveSessionStore((state) => state.status);
  const session = useActiveSessionStore((state) => state.session);
  const sets = useActiveSessionStore((state) => state.sets);
  const profileRestSeconds = useActiveSessionStore((state) => state.profileRestSeconds);

  /** Finalizando ou descartando: a tela não pode começar outro treino enquanto sai. */
  const [closing, setClosing] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [exactAlarmsAllowed, setExactAlarmsAllowed] = useState(true);
  const startRequested = useRef(false);

  const needsWorkout = status === 'ready' && !session && !closing && hasRequestedId;
  const workoutQuery = useWorkoutQuery(needsWorkout ? requestedId : 0);
  const workoutToStart = workoutQuery.data?.data;

  useEffect(() => {
    void useActiveSessionStore.getState().hydrate();
  }, []);

  // Com esta tela aberta, ela cuida do aviso de fim do descanso (bipe e faixa verde).
  useEffect(() => {
    setRestAlertHandledByScreen(true);
    return () => setRestAlertHandledByScreen(false);
  }, []);

  useEffect(() => {
    if (!needsWorkout || !workoutToStart || workoutToStart.exercises.length === 0) {
      return;
    }
    if (startRequested.current) {
      return;
    }
    startRequested.current = true;
    void useActiveSessionStore.getState().start(workoutToStart);
  }, [needsWorkout, workoutToStart]);

  const hasSession = session !== null;
  useEffect(() => {
    if (!hasSession) {
      return;
    }
    let active = true;
    void canScheduleExactAlarms().then((allowed) => {
      if (active) setExactAlarmsAllowed(allowed);
    });
    return () => {
      active = false;
    };
  }, [hasSession]);

  // Treino que começou sem nada gravado no aparelho: as dicas entram quando a rede responder.
  const missingHints = session !== null && session.lastPerformance === null;
  const fetchedLastPerformance = useMissingLastPerformance(missingHints ? session.workoutId : 0);
  useEffect(() => {
    if (missingHints && fetchedLastPerformance) {
      void useActiveSessionStore.getState().fillLastPerformance(fetchedLastPerformance);
    }
  }, [missingHints, fetchedLastPerformance]);

  const now = useNow(1000, hasSession);
  const restEndsAt = session?.restEndsAt ?? null;
  const restRemaining = remainingSeconds(restEndsAt, now);
  const restFinished = isFinished(restEndsAt, now);

  // Fim do descanso com a tela aberta: bipe e vibração (a notificação não aparece com o app aberto).
  const restEndAlerted = useRef<string | null>(null);
  useEffect(() => {
    if (!restFinished || !restEndsAt || restEndAlerted.current === restEndsAt) {
      return;
    }
    restEndAlerted.current = restEndsAt;
    const justEnded = Date.now() - Date.parse(restEndsAt) < REST_END_SOUND_WINDOW_MS;
    if (justEnded && AppState.currentState === 'active') {
      void playRestEndFeedback();
    }
  }, [restFinished, restEndsAt]);

  const exercises = useMemo(() => (session ? orderedExercises(session.workout) : []), [session]);
  const completedByKey = useMemo(() => new Map(sets.map((set) => [set.rowKey, set])), [sets]);
  const completedKeys = useMemo(() => new Set(completedByKey.keys()), [completedByKey]);

  const exerciseRows = useMemo(
    () =>
      exercises.map((exercise) => ({
        exercise,
        rows: buildExerciseRows(exercise, session?.draft.extraRows[String(exercise.id)] ?? 0),
      })),
    [exercises, session?.draft.extraRows],
  );

  const hints = useMemo(
    () =>
      buildRowHints(
        exerciseRows.flatMap((item) => item.rows),
        session?.lastPerformance ?? null,
      ),
    [exerciseRows, session?.lastPerformance],
  );

  const values = useMemo(() => {
    const drafts = session?.draft.inputs ?? {};
    const merged = new Map<string, RowInputValues>();
    for (const { rows } of exerciseRows) {
      for (const [key, value] of resolveRowInputs(rows, completedByKey, drafts, hints)) {
        merged.set(key, value);
      }
    }
    return merged;
  }, [exerciseRows, completedByKey, session?.draft.inputs, hints]);

  // --------------------------------------------------------------------------------------------
  // Estados sem treino na tela
  // --------------------------------------------------------------------------------------------

  if (status === 'idle' || status === 'loading') {
    return (
      <Screen edges={['top', 'bottom']}>
        <LoadingState message="Abrindo o treino" />
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen edges={['top', 'bottom']}>
        <ErrorState
          title="Não foi possível abrir o treino"
          message="Os dados do aparelho não puderam ser lidos. Tente de novo."
          onRetry={() => void useActiveSessionStore.getState().hydrate()}
        />
      </Screen>
    );
  }

  if (!session) {
    if (closing) {
      return (
        <Screen edges={['top', 'bottom']}>
          <LoadingState message="Salvando o treino" />
        </Screen>
      );
    }

    if (!hasRequestedId) {
      return (
        <Screen edges={['top', 'bottom']}>
          <EmptyState
            icon={Dumbbell}
            title="Nenhum treino em andamento"
            message="Escolha uma ficha na aba Treinos para iniciar."
            actionLabel="Ver fichas"
            onAction={() => router.replace('/workouts')}
          />
        </Screen>
      );
    }

    if (workoutQuery.isError) {
      const offline = isNetworkError(workoutQuery.error);
      return (
        <Screen edges={['top', 'bottom']}>
          <ErrorState
            title="Não foi possível carregar a ficha"
            message={
              offline
                ? 'Sem conexão e a ficha não está salva no aparelho. Abra a ficha uma vez com internet para poder treinar offline.'
                : getErrorMessage(workoutQuery.error)
            }
            onRetry={() => void workoutQuery.refetch()}
            retrying={workoutQuery.isFetching}
          />
        </Screen>
      );
    }

    if (workoutToStart && workoutToStart.exercises.length === 0) {
      return (
        <Screen edges={['top', 'bottom']}>
          <EmptyState
            title="Ficha sem exercícios"
            message="Adicione exercícios à ficha antes de iniciar o treino."
            actionLabel="Voltar"
            onAction={() => router.back()}
          />
        </Screen>
      );
    }

    return (
      <Screen edges={['top', 'bottom']}>
        <LoadingState message={workoutToStart ? 'Iniciando o treino' : 'Carregando a ficha'} />
      </Screen>
    );
  }

  // --------------------------------------------------------------------------------------------
  // Treino em andamento
  // --------------------------------------------------------------------------------------------

  const store = useActiveSessionStore.getState();
  const totalRows = exerciseRows.reduce((total, item) => total + item.rows.length, 0);
  const completedCount = exerciseRows.reduce(
    (total, item) => total + item.rows.filter((row) => completedKeys.has(row.key)).length,
    0,
  );
  const elapsedSeconds = Math.floor((now.getTime() - Date.parse(session.startedAt)) / 1000);
  const otherWorkoutRequested = hasRequestedId && requestedId !== session.workoutId;

  const clearRowError = (key: string) =>
    setRowErrors((current) => {
      if (!(key in current)) return current;
      const { [key]: _removed, ...rest } = current;
      return rest;
    });

  const valuesOf = (row: SessionRow) => values.get(row.key) ?? EMPTY_ROW_VALUES;

  /** Carga, tipo de peso ou repetições. */
  const changeValue = (row: SessionRow, change: Omit<RowDraft, 'observations'>) => {
    clearRowError(row.key);
    void store.setRowDraft(row.key, change);

    // Série já concluída: a correção atualiza o registro.
    if (completedKeys.has(row.key)) {
      const parsed = parseRowInputs({ ...valuesOf(row), ...change });
      if (parsed.ok) {
        const { weight, weightType, reps } = parsed;
        void store.updateSet(row.key, { weight, weightType, reps });
      }
    }
  };

  const changeObservations = (row: SessionRow, text: string) => {
    void store.setRowDraft(row.key, { observations: text });
    if (completedKeys.has(row.key)) {
      void store.updateSet(row.key, { observations: parseObservations(text) });
    }
  };

  const toggleComplete = (row: SessionRow) => {
    if (completedKeys.has(row.key)) {
      void store.undoSet(row.key);
      return;
    }
    const parsed = parseRowInputs(valuesOf(row));
    if (!parsed.ok) {
      setRowErrors((current) => ({ ...current, [row.key]: parsed.error }));
      return;
    }
    clearRowError(row.key);
    void store.completeSet(row, parsed);
  };

  const finish = async () => {
    setClosing(true);
    setFinishing(true);
    const outcome = await finishAndSync();
    setFinishing(false);
    if (!outcome.ok) {
      setClosing(false);
      void dialog.alert({
        title: 'Não foi possível finalizar',
        message: outcome.errors.join('\n'),
      });
      return;
    }
    router.replace('/session/summary');
  };

  const confirmFinish = async () => {
    if (completedCount === 0) {
      void dialog.alert({
        title: 'Nenhuma série concluída',
        message: 'Conclua ao menos uma série para finalizar, ou descarte o treino.',
      });
      return;
    }
    const pending = totalRows - completedCount;
    const confirmed = await dialog.confirm({
      title: 'Finalizar treino?',
      message:
        pending > 0
          ? `${pending} ${pending === 1 ? 'série não concluída fica' : 'séries não concluídas ficam'} de fora do registro.`
          : 'Todas as séries foram concluídas.',
      cancelLabel: 'Continuar treinando',
      confirmLabel: 'Finalizar',
      destructive: true,
      icon: Square,
    });
    if (confirmed) {
      await finish();
    }
  };

  const confirmDiscard = async () => {
    const confirmed = await dialog.confirm({
      title: 'Descartar treino?',
      message: 'As séries registradas neste treino serão apagadas e nada será enviado.',
      confirmLabel: 'Descartar',
      destructive: true,
      icon: Trash2,
    });
    if (confirmed) {
      setClosing(true);
      await store.discard();
      router.replace('/');
    }
  };

  const allowExactAlarms = async () => {
    setExactAlarmsAllowed(await requestExactAlarms());
  };

  const showRestBar = restEndsAt !== null;

  // Só filho direto do ScrollView fixa no topo, e por índice: a lista é montada aqui para o índice
  // de cada nome acompanhar os avisos, que nem sempre aparecem.
  const listItems: ReactElement[] = [];
  const stickyHeaderIndices: number[] = [];

  if (otherWorkoutRequested) {
    listItems.push(
      <Banner
        key="other-workout"
        message={`Você já tem um treino em andamento (${session.workout.name}). Finalize ou descarte para iniciar outro.`}
        style={styles.listItem}
      />,
    );
  }

  if (!exactAlarmsAllowed) {
    listItems.push(
      <Card key="exact-alarms" style={[styles.permission, styles.listItem]}>
        <View style={styles.permissionText}>
          <BellRing size={18} color={colors.textMuted} />
          <Text variant="caption" color="textMuted" style={styles.flex}>
            Com a tela bloqueada, o aviso do fim do descanso pode atrasar. Permita alarmes exatos
            para ele tocar na hora.
          </Text>
        </View>
        <Button
          label="Permitir alarmes exatos"
          variant="secondary"
          onPress={() => void allowExactAlarms()}
        />
      </Card>,
    );
  }

  exerciseRows.forEach(({ exercise, rows }, index) => {
    const isCurrent = sets.length > 0 && index === session.currentExerciseIndex;

    stickyHeaderIndices.push(listItems.length);
    listItems.push(
      <SessionExerciseHeader
        key={`header-${exercise.id}`}
        exerciseName={exercise.exerciseName}
        position={index + 1}
        completedCount={rows.filter((row) => completedKeys.has(row.key)).length}
        totalCount={rows.length}
        isCurrent={isCurrent}
      />,
      <SessionExerciseBody
        key={`body-${exercise.id}`}
        exercise={exercise}
        rows={rows}
        values={values}
        completedKeys={completedKeys}
        errors={rowErrors}
        restSeconds={resolveRestSeconds(exercise.restSeconds, profileRestSeconds)}
        isCurrent={isCurrent}
        // O tipo vai junto da carga: dica que chegar depois não muda a unidade do que foi digitado.
        onChangeWeight={(row, text) =>
          changeValue(row, { weight: text, weightType: valuesOf(row).weightType })
        }
        onChangeReps={(row, text) => changeValue(row, { reps: text })}
        onChangeWeightType={(row, weightType) => changeValue(row, { weightType })}
        onChangeObservations={changeObservations}
        onToggleComplete={toggleComplete}
        onAddExtra={() => void store.addExtraRow(exercise.id)}
        onRemoveExtra={() => void store.removeExtraRow(exercise.id)}
        style={styles.listItem}
      />,
    );
  });

  listItems.push(
    <Button
      key="discard"
      label="Descartar treino"
      variant="secondary"
      icon={Trash2}
      onPress={() => void confirmDiscard()}
      fullWidth
    />,
  );

  return (
    <Screen edges={['top', 'bottom']} contentStyle={styles.screen}>
      <SessionHeader
        workoutName={session.workout.name}
        elapsedSeconds={elapsedSeconds}
        volumeKg={totalVolume(sets)}
        completedCount={completedCount}
        totalCount={totalRows}
        onFinish={() => void confirmFinish()}
        finishing={finishing}
      />

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={stickyHeaderIndices}
      >
        {listItems}
      </ScrollView>

      {showRestBar && (
        <RestTimerBar
          remainingSeconds={restRemaining}
          finished={restFinished}
          onAdjust={(delta) => void store.adjustRest(delta)}
          onSkip={() => void store.clearRest()}
          onDismiss={() => void store.clearRest()}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    gap: spacing.md,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingBottom: spacing.xl,
  },
  // Margem no lugar de `gap`: o nome do exercício e as séries dele ficam colados.
  listItem: {
    marginBottom: spacing.lg,
  },
  permission: {
    gap: spacing.md,
  },
  permissionText: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flex: {
    flex: 1,
  },
});

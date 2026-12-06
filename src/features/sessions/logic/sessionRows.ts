import { describeTargetReps } from '@/features/workouts/logic/plannedSets';
import type { SetType } from '@/features/workouts/setTypes';
import type { WorkoutExerciseResponse, WorkoutResponse } from '@/features/workouts/types';

/**
 * Uma linha executável da tela do treino: uma série a registrar (carga, repetições, ✓).
 *
 * A ficha guarda séries com `quantity` (3× trabalho); aqui cada uma vira uma linha. No drop, cada
 * etapa vira uma linha (a API registra uma série por etapa, cada uma com a própria carga).
 */
export interface SessionRow {
  /** `<id do exercício na ficha>:<posição>`. Estável enquanto a ficha do treino não muda. */
  key: string;
  workoutExerciseId: number;
  exerciseId: number;
  /** `null` na série extra. */
  plannedSetId: number | null;
  setType: SetType;
  /** `W` (aquecimento), `P` (preparação), `1`, `2`… (trabalho), `D` (drop). */
  label: string;
  /** `"8 reps"`, `"6–8 reps"`; vazio sem alvo (série extra). */
  target: string;
  /** Repetições sugeridas no campo vazio (o mínimo do alvo). */
  targetReps: number | null;
  isExtra: boolean;
}

export const rowKey = (workoutExerciseId: number, position: number): string =>
  `${workoutExerciseId}:${position}`;

const byOrder = <T extends { order: number }>(items: readonly T[]): T[] =>
  [...items].sort((a, b) => a.order - b.order);

/** Exercícios da ficha na ordem de execução. */
export function orderedExercises(workout: WorkoutResponse): WorkoutExerciseResponse[] {
  return byOrder(workout.exercises);
}

/**
 * Linhas de um exercício: as séries planejadas expandidas, na ordem da ficha, e depois as
 * `extraCount` séries extras (de trabalho, sem série planejada).
 */
export function buildExerciseRows(exercise: WorkoutExerciseResponse, extraCount = 0): SessionRow[] {
  const rows: SessionRow[] = [];
  let workingNumber = 0;

  const push = (row: Omit<SessionRow, 'key' | 'workoutExerciseId' | 'exerciseId'>) => {
    rows.push({
      key: rowKey(exercise.id, rows.length),
      workoutExerciseId: exercise.id,
      exerciseId: exercise.exerciseId,
      ...row,
    });
  };

  for (const planned of byOrder(exercise.plannedSets)) {
    const quantity = Math.max(0, planned.quantity);

    for (let copy = 0; copy < quantity; copy += 1) {
      if (planned.setType === 'Drop') {
        const stages = planned.dropTargetReps?.length
          ? planned.dropTargetReps
          : [planned.targetRepsMin ?? 0];
        for (const reps of stages) {
          push({
            plannedSetId: planned.id,
            setType: 'Drop',
            label: 'D',
            target: reps > 0 ? `${reps} reps` : '',
            targetReps: reps > 0 ? reps : null,
            isExtra: false,
          });
        }
        continue;
      }

      let label: string;
      if (planned.setType === 'WarmUp') {
        label = 'W';
      } else if (planned.setType === 'Feeder') {
        label = 'P';
      } else {
        workingNumber += 1;
        label = String(workingNumber);
      }

      push({
        plannedSetId: planned.id,
        setType: planned.setType,
        label,
        target: describeTargetReps(planned),
        targetReps:
          planned.targetRepsMin !== null && planned.targetRepsMin > 0
            ? planned.targetRepsMin
            : null,
        isExtra: false,
      });
    }
  }

  for (let extra = 0; extra < Math.max(0, extraCount); extra += 1) {
    workingNumber += 1;
    push({
      plannedSetId: null,
      setType: 'Working',
      label: String(workingNumber),
      target: '',
      targetReps: null,
      isExtra: true,
    });
  }

  return rows;
}

/** Total de linhas da ficha (sem extras). */
export function countWorkoutRows(workout: WorkoutResponse): number {
  return orderedExercises(workout).reduce(
    (total, exercise) => total + buildExerciseRows(exercise).length,
    0,
  );
}

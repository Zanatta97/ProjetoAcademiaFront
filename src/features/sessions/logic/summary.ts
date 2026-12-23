import type { CreateWorkoutSessionRequest, WorkoutSessionResponse } from '../types';
import { normalizeSessionSet } from '../normalize';
import type { Load } from '../weightTypes';
import { totalVolume } from './volume';

export interface SessionSummaryRecord extends Load {
  exerciseId: number;
  exerciseName: string;
  reps: number;
}

export interface SessionSummary {
  durationSeconds: number;
  volumeKg: number;
  setCount: number;
  /** Recordes da API; `null` enquanto a sessão não foi sincronizada (o app não sabe ainda). */
  records: SessionSummaryRecord[] | null;
}

/**
 * Números do resumo do treino. Com a resposta da API, valem os dela (duração, volume e os recordes
 * oficiais); sem ela, os do payload, calculados com as mesmas regras.
 */
export function summarizeSession(
  payload: CreateWorkoutSessionRequest,
  response: WorkoutSessionResponse | null,
  exerciseNames: Readonly<Record<number, string>>,
): SessionSummary {
  if (response) {
    return {
      durationSeconds: response.durationSeconds,
      volumeKg: response.totalVolumeKg,
      setCount: response.sets.length,
      records: response.sets
        .filter((set) => set.isPersonalRecord)
        .map(normalizeSessionSet)
        .map((set) => ({
          exerciseId: set.exerciseId,
          exerciseName: exerciseNames[set.exerciseId] ?? 'Exercício',
          weight: set.weight,
          weightType: set.weightType,
          reps: set.reps,
        })),
    };
  }

  return {
    durationSeconds: Math.max(
      0,
      Math.floor((Date.parse(payload.finishedAt) - Date.parse(payload.startedAt)) / 1000),
    ),
    volumeKg: totalVolume(payload.sets),
    setCount: payload.sets.length,
    records: null,
  };
}

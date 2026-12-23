import type { CreateWorkoutSessionRequest, WorkoutSessionResponse } from '../types';
import { summarizeSession } from './summary';

const payload: CreateWorkoutSessionRequest = {
  clientId: '3f2b8c1e-9a4d-4e6f-8b7a-1c2d3e4f5a6b',
  workoutId: 7,
  startedAt: '2026-12-05T19:00:00.000Z',
  finishedAt: '2026-12-05T19:45:30.000Z',
  observations: null,
  sets: [
    {
      exerciseId: 1,
      plannedSetId: 100,
      setType: 'WarmUp',
      weight: 40,
      weightType: 'Kg',
      reps: 15,
      completedAt: '2026-12-05T19:05:00.000Z',
      observations: null,
    },
    {
      exerciseId: 1,
      plannedSetId: 101,
      setType: 'Working',
      weight: 80,
      weightType: 'Kg',
      reps: 8,
      completedAt: '2026-12-05T19:10:00.000Z',
      observations: null,
    },
  ],
};

const names = { 1: 'Supino reto' };

describe('summarizeSession', () => {
  it('sem resposta da API, calcula do payload e não sabe dos recordes', () => {
    expect(summarizeSession(payload, null, names)).toEqual({
      durationSeconds: 45 * 60 + 30,
      volumeKg: 640,
      setCount: 2,
      records: null,
    });
  });

  it('com a resposta, usa os números e os recordes da API', () => {
    const response: WorkoutSessionResponse = {
      ...payload,
      id: 501,
      durationSeconds: 2730,
      totalVolumeKg: 640,
      sets: payload.sets.map((set, index) => ({
        ...set,
        weightKg: set.weight,
        workoutSessionId: 5,
        order: index + 1,
        isPersonalRecord: set.setType === 'Working',
      })),
    };

    expect(summarizeSession(payload, response, names)).toEqual({
      durationSeconds: 2730,
      volumeKg: 640,
      setCount: 2,
      records: [
        { exerciseId: 1, exerciseName: 'Supino reto', weight: 80, weightType: 'Kg', reps: 8 },
      ],
    });
  });
});

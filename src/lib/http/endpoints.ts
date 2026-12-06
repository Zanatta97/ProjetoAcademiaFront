/**
 * Caminhos da API, num lugar só.
 *
 * Os controllers ainda não existem: as rotas seguem o planejamento (prefixo `/api`, recurso no
 * plural em kebab-case) e são ajustadas aqui quando a API for publicada. Autenticação vem do
 * `MapIdentityApi`, montado em `/api/auth`.
 */

const id = (value: string): string => encodeURIComponent(value);

export const endpoints = {
  auth: {
    register: '/api/auth/register',
    login: '/api/auth/login',
    refresh: '/api/auth/refresh',
    manageInfo: '/api/auth/manage/info',
  },
  profile: {
    /** `GET` e `PUT`. */
    root: '/api/profile',
    bmi: '/api/profile/bmi',
  },
  weightEntries: {
    /** `GET` paginado e `POST`. */
    root: '/api/weight-entries',
    /** `DELETE`. */
    byId: (entryId: string) => `/api/weight-entries/${id(entryId)}`,
  },
  exercises: {
    /** `GET` paginado (`search`, `muscleGroup`, `includeArchived`) e `POST`. */
    root: '/api/exercises',
    /** `GET` e `PUT`. */
    byId: (exerciseId: string) => `/api/exercises/${id(exerciseId)}`,
    archive: (exerciseId: string) => `/api/exercises/${id(exerciseId)}/archive`,
    unarchive: (exerciseId: string) => `/api/exercises/${id(exerciseId)}/unarchive`,
    /** `GET` com `startDate` e `endDate`. */
    progress: (exerciseId: string) => `/api/exercises/${id(exerciseId)}/progress`,
  },
  workouts: {
    /** `GET` (`includeArchived`, sem paginação) e `POST`. */
    root: '/api/workouts',
    /** `GET` e `PUT`. */
    byId: (workoutId: string) => `/api/workouts/${id(workoutId)}`,
    archive: (workoutId: string) => `/api/workouts/${id(workoutId)}/archive`,
    unarchive: (workoutId: string) => `/api/workouts/${id(workoutId)}/unarchive`,
  },
  workoutSessions: {
    /** `GET` paginado e `POST`. */
    root: '/api/workout-sessions',
    byId: (sessionId: string) => `/api/workout-sessions/${id(sessionId)}`,
  },
  cardioSessions: {
    /** `GET` paginado e `POST`. */
    root: '/api/cardio-sessions',
  },
  dashboard: {
    /** `GET` com `startDate` opcional (sem ela, a semana atual no fuso do perfil). */
    weekly: '/api/dashboard/weekly',
    /**
     * `GET` com `startDate`, `endDate` e `includeArchivedExercises`: evolução de todos os
     * exercícios. Fica no `DashboardController`, não em `/api/exercises`.
     */
    progress: '/api/dashboard/progress',
  },
} as const;

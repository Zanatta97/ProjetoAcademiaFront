/**
 * Caminhos da API, num lugar só.
 *
 * Espelham os controllers publicados (`ProjetoAcademiaAPI.Api/Controllers`): prefixo `/api`,
 * recurso no plural em kebab-case e ids `long`. Autenticação vem do `MapIdentityApi`, montado em
 * `/api/auth`. Todo `POST` de criação responde **201** com o recurso no corpo (`CreatedAtAction`).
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
    /** `GET` (sem perfil salvo, devolve os padrões) e `PUT` (cria ou atualiza). */
    root: '/api/profile',
    /** `GET`. 404 sem perfil ou sem peso; 400 sem altura no perfil. */
    bmi: '/api/profile/bmi',
  },
  weightEntries: {
    /** `GET` paginado e `POST` (201). */
    root: '/api/weight-entries',
    /** `GET` e `DELETE` (204). */
    byId: (entryId: string) => `/api/weight-entries/${id(entryId)}`,
  },
  exercises: {
    /** `GET` paginado (`search`, `muscleGroup`, `includeArchived`) e `POST` (201). */
    root: '/api/exercises',
    /** `GET` e `PUT`. */
    byId: (exerciseId: string) => `/api/exercises/${id(exerciseId)}`,
    /** `POST` (200 com o exercício). Exercício global responde 400. */
    archive: (exerciseId: string) => `/api/exercises/${id(exerciseId)}/archive`,
    /** `POST` (200 com o exercício). */
    unarchive: (exerciseId: string) => `/api/exercises/${id(exerciseId)}/unarchive`,
    /** `GET` com `startDate` e `endDate`. */
    progress: (exerciseId: string) => `/api/exercises/${id(exerciseId)}/progress`,
  },
  workouts: {
    /** `GET` (`includeArchived`, sem paginação) e `POST` (201). */
    root: '/api/workouts',
    /** `GET` e `PUT`. */
    byId: (workoutId: string) => `/api/workouts/${id(workoutId)}`,
    /** `POST` (200 com a ficha). */
    archive: (workoutId: string) => `/api/workouts/${id(workoutId)}/archive`,
    /** `POST` (200 com a ficha). */
    unarchive: (workoutId: string) => `/api/workouts/${id(workoutId)}/unarchive`,
    /** `GET`. Séries da última execução, por exercício. */
    lastPerformance: (workoutId: string) => `/api/workouts/${id(workoutId)}/last-performance`,
  },
  workoutSessions: {
    /** `GET` paginado e `POST` (201; reenvio do mesmo `clientId` devolve a já gravada). */
    root: '/api/workout-sessions',
    /** `GET`. */
    byId: (sessionId: string) => `/api/workout-sessions/${id(sessionId)}`,
  },
  cardioSessions: {
    /** `GET` paginado e `POST` (201; reenvio do mesmo `clientId` devolve o já gravado). */
    root: '/api/cardio-sessions',
    /** `GET`. */
    byId: (sessionId: string) => `/api/cardio-sessions/${id(sessionId)}`,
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

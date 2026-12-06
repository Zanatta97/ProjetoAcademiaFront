# Planejamento do Frontend — Projeto Academia

> Atualizado em 2026-12-05

Domínio, stack geral, regras de offline, timer, modelo de dados e design estão no
[`Planejamento.md`](https://github.com/Zanatta97/ProjetoAcademia/blob/main/Planejamento.md) do repo
pai. Este documento não repete aquele: registra só as decisões do app.

**O código da API vence o documento** onde os dois divergirem. A seção **Contrato com o backend**
lista o contrato real, tirado dos DTOs da `Application`.

## Decisões

| Assunto | Escolha | Por quê |
|---|---|---|
| SDK | Expo SDK 58, TypeScript estrito, development build | Definido no planejamento geral |
| Rotas | Expo Router, com rotas em `src/app` | Definido no planejamento geral |
| Dados da API | TanStack Query | Resolve loading, erro, retry e invalidação sem código próprio |
| Estado do cliente | Zustand | Leve, com seletores: a tela do treino ativo atualiza a cada segundo sem re-render em cascata |
| HTTP | Wrapper próprio sobre `fetch` (`src/lib/http`) | Um arquivo: injeta token, renova no 401, traduz `ProblemDetails`. Sem axios |
| Tokens | `expo-secure-store` | Criptografado no Keystore do Android. Token nunca fica no SQLite |
| Banco local | `expo-sqlite` direto, SQL à mão, migrations versionadas por `PRAGMA user_version` | Poucas tabelas; SQL explícito deixa a fila de sincronização legível |
| Estilo | `StyleSheet` + tokens em `src/theme` | Sem configuração de build; tokens são os do planejamento geral |
| Formulários | react-hook-form + zod (`@hookform/resolvers`) | A ficha tem validação aninhada (exercícios → séries → faixa de reps) |
| Gráficos | `react-native-gifted-charts` (+ `react-native-svg`, `expo-linear-gradient`) | Barra e linha, que é o que o dashboard e o progresso pedem |
| Fontes | `expo-font` + `@expo-google-fonts/inter` e `@expo-google-fonts/jetbrains-mono` | Inter no texto, JetBrains Mono nos números |
| `ClientId` | `expo-crypto` (`randomUUID`) | GUID gerado no aparelho ao iniciar treino ou cardio |
| Datas | `Intl` do Hermes + funções em `src/utils/dates.ts` | Sem biblioteca de data |
| Tipos da API | Escritos à mão em `features/<feature>/types.ts`, espelhando os DTOs | A API ainda não expõe endpoints, então não há OpenAPI para gerar. Quando houver, `frontend:integrar-api` substitui |
| URL da API | `EXPO_PUBLIC_API_URL` em `.env` (fora do git; `.env.example` versionado) | Em dev, `http://<IP do PC>:5290`; em produção, o App Service |
| HTTP em dev | `usesCleartextTraffic` só no perfil de desenvolvimento (`expo-build-properties`) | A API local roda em http na rede; o APK de produção fica só com https |
| Build | Android Studio local (`npx expo run:android`); EAS opcional | O ambiente Android está sendo atualizado no PC |
| Pacotes | npm | |
| Qualidade | `expo lint` (ESLint flat config) + Prettier (`eslint-config-prettier`) | |
| Testes | Jest (`jest-expo`) + React Native Testing Library | Definido no planejamento geral |
| Idioma | Identificadores em inglês; interface, erros e comentários em português (pt-BR) | Convenção do projeto |

## Navegação

Abas (`(tabs)`), navegação ativa só em azul (`primary`):

| Aba | Conteúdo |
|---|---|
| **Início** | Dashboard semanal (treinos feitos × planejados, volume, cardio × meta), treino do dia, botão **Iniciar cardio**, sessões pendentes de envio |
| **Treinos** | Fichas (lista, criar, editar, arquivar), botão **Iniciar** em cada ficha, acesso ao catálogo de exercícios |
| **Progresso** | Histórico de sessões, progresso de carga por exercício (com PRs), histórico de peso e IMC |
| **Perfil** | Altura, descanso padrão, meta semanal de cardio, fuso, sair |

Fora das abas, em tela cheia (sem barra inferior): **treino ativo**, **resumo do treino**
(volume, duração, PRs) e **cardio**. O cardio é um botão no Início, não uma aba.

Catálogo como seletor: o Expo Router não devolve valor ao voltar de uma tela. Quem precisa de um
exercício registra o callback em `features/exercises/selectionStore.ts`
(`useExerciseSelectionStore.getState().begin(onSelect)`) e abre `/exercises?select=1`; tocar num
item chama o callback e volta. Sair sem escolher cancela a seleção. O catálogo completo para uso
offline vem de `fetchAllExercises()` (`features/exercises/catalog.ts`), gravado em `api_cache` com
a chave `exercises:all` (inclui arquivados; quem usa filtra).

Fichas: o formulário (`features/workouts/components/WorkoutForm.tsx`) recebe o seletor por prop
(`onPickExercise`); as rotas passam `openExercisePicker` (`features/workouts/exercisePicker.ts`),
que embrulha o `selectionStore` e o `router.push`. **Iniciar** abre
`/session/active?workoutId=<id>` (provisória até a entrega do treino ativo). A aba Treinos busca
o detalhe de cada ficha ativa: mostra o tamanho (o resumo da API não traz) e deixa a ficha gravada
no `api_cache` (`workouts:<id>`) para o treino offline.

Fluxo de autenticação: grupo `(auth)` com login e cadastro. O `_layout` raiz usa
`Stack.Protected` com a flag de sessão do `authStore`.

## Estrutura de diretórios

```
ProjetoAcademiaFront/
├── app.config.ts              (config do Expo; lê EXPO_PUBLIC_API_URL)
├── .env.example
├── eslint.config.js
├── .prettierrc
├── jest.config.js
├── tsconfig.json              (strict, alias @/* → src/*)
├── assets/                    (ícone, splash, sons do timer)
└── src/
    ├── app/                   (rotas do Expo Router — só composição de tela)
    │   ├── _layout.tsx        (providers: fontes, SQLite, QueryClient, guarda de auth)
    │   ├── (auth)/
    │   │   ├── _layout.tsx
    │   │   ├── login.tsx
    │   │   └── register.tsx
    │   ├── (tabs)/
    │   │   ├── _layout.tsx
    │   │   ├── index.tsx      (Início)
    │   │   ├── workouts.tsx
    │   │   ├── progress.tsx
    │   │   └── profile.tsx
    │   ├── workouts/
    │   │   ├── new.tsx
    │   │   └── [id]/
    │   │       ├── index.tsx  (detalhe da ficha)
    │   │       └── edit.tsx
    │   ├── exercises/
    │   │   ├── index.tsx      (catálogo; também usado como seletor)
    │   │   ├── new.tsx
    │   │   └── [id].tsx
    │   ├── session/
    │   │   ├── active.tsx     (treino ativo)
    │   │   └── summary.tsx
    │   ├── cardio.tsx
    │   ├── weight.tsx
    │   └── progress/
    │       ├── sessions.tsx
    │       └── exercise/[id].tsx
    ├── features/
    │   └── <feature>/         (auth, profile, weight, exercises, workouts, sessions, cardio, dashboard, progress)
    │       ├── types.ts       (contrato da API daquela feature)
    │       ├── api.ts         (funções HTTP, usando lib/http)
    │       ├── queries.ts     (hooks TanStack Query: useXxxQuery / useXxxMutation)
    │       ├── schemas.ts     (zod dos formulários)
    │       ├── store.ts       (Zustand, só onde houver estado de cliente)
    │       ├── logic/         (funções puras: volume, timer, PR, dias da semana…)
    │       ├── components/    (UI da feature, sem acesso a dados)
    │       └── <enum>.ts      (enum da API com rótulo pt-BR: muscleGroups.ts, setTypes.ts)
    ├── components/
    │   └── ui/                (Button, Card, Text, Mono, Input, Screen, ScreenHeader, Banner,
    │                           Badge, Chip, IconButton, LoadingState, ErrorState, EmptyState,
    │                           ProgressBar)
    ├── hooks/                 (hooks genéricos, sem dado da API: useDebouncedValue)
    ├── lib/
    │   ├── http/              (client.ts, ApiError.ts, problemDetails.ts, endpoints.ts, types.ts)
    │   ├── auth/              (tokenStorage.ts, authStore.ts, refresh single-flight)
    │   ├── db/                (database.ts, DatabaseProvider.tsx, migrations.ts, cache.ts)
    │   ├── sync/              (pendingQueue.ts — envio de treinos e cardios pendentes)
    │   ├── notifications/     (agendar e cancelar o aviso do descanso)
    │   └── query/             (queryClient.ts, cachedQuery.ts)
    ├── theme/                 (colors.ts, typography.ts, spacing.ts, fonts.ts, index.ts)
    └── utils/                 (dates.ts, format.ts, number.ts, uuid.ts, formErrors.ts)
```

Testes ficam ao lado do arquivo testado: `volume.ts` → `volume.test.ts`. Exceção: teste de rota fica
em `src/__tests__/app/` espelhando o caminho, porque o Expo Router trata todo arquivo de `src/app`
como rota.

## Separação de responsabilidades

```
tela (src/app)  →  hook (features/*/queries.ts)  →  api (features/*/api.ts)  →  lib/http/client.ts
                         ↘ cache/fila (lib/db, lib/sync)
```

- **Rotas (`src/app`)** são containers: chamam hooks, decidem o estado (carregando, erro, vazio,
  dados) e passam props para componentes. Não chamam `fetch` nem SQL.
- **Componentes (`components/ui`, `features/*/components`)** são UI pura: recebem props tipadas,
  emitem callbacks. Sem hook de dados dentro.
- **`features/*/api.ts`** é o único lugar que conhece rota e formato da API daquela feature.
- **`lib/http/endpoints.ts`** concentra os caminhos. Como os controllers ainda não existem, as rotas
  seguem o planejamento geral e ajustam-se ali, num lugar só.
- **Lógica de domínio do app** (volume, timer, PR local, dias da semana) é função pura em
  `features/*/logic`, testada sem React.

## Padrão de componentes

- `PascalCase`, um componente por arquivo, `export function`, props em `interface XxxProps`.
- Nada de `any`. Retornos da API tipados por `types.ts`.
- Estilo por `StyleSheet.create` no fim do arquivo, sempre com tokens de `@/theme`. Cor solta no
  componente é proibida.
- Número de carga, repetição e tempo usa o componente `Mono` (JetBrains Mono, `tabular-nums`).
- Cores semânticas (`success`, `warmup`, `failure`, `amber`, `pr`) só em feedback de treino.
- Toque mínimo de 44×44, `accessibilityLabel` em botões só de ícone.

## Design system

Tokens em `src/theme`, importados de `@/theme`. Cores e gradientes são os do planejamento geral.

| Item | Valor |
|---|---|
| Espaçamento | múltiplos de 4: `xxs` 2, `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 24, `xxl` 32, `xxxl` 48 |
| Raio | `sm` 8, `md` 12 (botão, campo), `lg` 16 (card), `pill` 999 (badge) |
| Texto (Inter) | `display` 40, `title` 28, `heading` 18, `body` 15, `bodyStrong` 15, `caption` 13, `label` 11 em caixa alta |
| Números (JetBrains Mono, `tabular-nums`) | `display` 56, `large` 28, `body` 15, `small` 13 |
| Pesos | Inter 400/500/600/700, JetBrains Mono 500/700. No Android o peso vem do `fontFamily`, nunca do `fontWeight` |
| Gradiente | 135° = `start {0,0}` → `end {1,1}` no `LinearGradient` |
| Toque | mínimo 44×44; pressionado com opacidade 0,85; desabilitado 0,45 |
| Botão | `primary` (gradiente azul), `secondary` (fundo `card` com borda), `danger` (`failure`, só ação destrutiva de treino) |

## Estados de carregamento e erro

| Situação | Interface |
|---|---|
| Primeira carga | `LoadingState` (indicador centralizado) |
| Recarga com dado em cache | Mostra o dado; indicador discreto no pull-to-refresh |
| Erro sem dado | `ErrorState` com a mensagem do `ProblemDetails` traduzida e botão **Tentar de novo** |
| Erro com dado em cache (offline) | Mostra o cache com faixa "Sem conexão — exibindo os últimos dados" |
| Lista vazia | `EmptyState` com a ação principal (ex.: "Criar primeira ficha") |
| Mutação | Botão em loading e desabilitado; erro de campo (`ValidationProblemDetails.errors`) vai para o `setError` do react-hook-form; erro geral numa faixa acima do botão |
| 401 | Tenta refresh uma vez (single-flight). Refresh recusado → logout. Sem rede → mantém a sessão local |

## Contrato com o backend

### Formato

- JSON em camelCase (padrão do ASP.NET). Enums como texto.
- Sucesso: DTO direto. Erro: `ProblemDetails` (`type`, `title`, `status`, `detail`, `traceId`,
  e `errors: Record<string, string[]>` na validação).
- Lista paginada: `PagedResponse<T>` = `items`, `page`, `pageSize`, `totalCount`, `totalPages`,
  `hasPreviousPage`, `hasNextPage`. Query `page` e `pageSize` (máx. 100).
- `DateTimeOffset` → string ISO 8601. `DateOnly` → `"YYYY-MM-DD"`. `decimal` → `number`.
- `DaysOfWeek` é `[Flags]` serializado como texto: `"Monday, Wednesday"`; vazio é `"None"`.
  `features/workouts/logic/daysOfWeek.ts` converte de e para `DayOfWeek[]`.
- `SetType`: `WarmUp` | `Feeder` | `Working` | `Drop`. Volume conta só `Working` e `Drop`.
- `MuscleGroup`: `Chest` | `Back` | `Shoulders` | `Biceps` | `Triceps` | `Forearms` | `Quadriceps` |
  `Hamstrings` | `Glutes` | `Calves` | `Abs` | `FullBody`, com rótulo em português no app.

### Autenticação (`MapIdentityApi`, prefixo `/api/auth`)

| Ação | Rota | Corpo / resposta |
|---|---|---|
| Cadastro | `POST /api/auth/register` | `{ email, password }` → 200 vazio; erro em `ValidationProblemDetails` com códigos do Identity (`DuplicateEmail`, `PasswordTooShort`…) traduzidos no app |
| Login | `POST /api/auth/login` | `{ email, password }` → `{ tokenType, accessToken, expiresIn, refreshToken }` |
| Refresh | `POST /api/auth/refresh` | `{ refreshToken }` → mesmo formato do login |
| Quem sou | `GET /api/auth/manage/info` | `{ email, isEmailConfirmed }` |

### Recursos (rotas do planejamento geral; DTOs do código)

| Recurso | Rotas previstas | DTOs |
|---|---|---|
| Perfil | `GET`/`PUT /api/profile`, `GET /api/profile/bmi` | `UserProfileResponse { userId, heightCm?, weeklyCardioGoalMinutes, defaultRestTimeSeconds, timeZone }`; `UpsertUserProfileRequest` igual sem `userId`; `UserProfileBMIResponse { lastWeightDate, lastWeightKg, bmi }` |
| Peso | `GET` (paginado), `POST /api/weight-entries`, `DELETE /api/weight-entries/{id}` | `WeightEntryRequest { entryDate, weight }`; `WeightEntryResponse { userId, entryDate, weight }` |
| Exercícios | `GET` (paginado, `search`, `muscleGroup`, `includeArchived`), `GET /{id}`, `POST`, `PUT /{id}`, `POST /{id}/archive`, `POST /{id}/unarchive` | `ExerciseResponse { id, name, muscleGroup, isArchived, observations?, isGlobal }`; `Create/UpdateExerciseRequest { name, muscleGroup, observations? }` |
| Fichas | `GET /api/workouts?includeArchived`, `GET /{id}`, `POST`, `PUT /{id}`, `POST /{id}/archive`, `POST /{id}/unarchive` | `WorkoutSummaryResponse { id, name, daysOfWeek }`; `WorkoutResponse { id, name, observations?, daysOfWeek, exercises: WorkoutExerciseResponse[] }`; `WorkoutExerciseResponse { id, exerciseId, exerciseName, order, restSeconds?, plannedSets }`; `PlannedSetResponse { id, order, quantity, setType, targetRepsMin?, targetRepsMax?, dropTargetReps? }`; request: `{ name, observations?, daysOfWeek, exercises: [{ exerciseId, restSeconds?, plannedSets: [{ quantity, setType, targetRepsMin, targetRepsMax?, dropTargetReps? }] }] }` |
| Sessões | `POST /api/workout-sessions`, `GET` (paginado), `GET /{id}` | `CreateWorkoutSessionRequest { clientId, workoutId, startedAt, finishedAt, observations?, sets: [{ exerciseId, plannedSetId?, setType, weightKg, reps, completedAt }] }`; `WorkoutSessionResponse { clientId, workoutId, startedAt, finishedAt, durationSeconds, totalVolumeKg, observations?, sets: SessionSetResponse[] }` (`isPersonalRecord` por série) |
| Cardio | `POST /api/cardio-sessions`, `GET` (paginado) | `CreateCardioSessionRequest { clientId, startedAt, finishedAt }`; `CardioSessionResponse { startedAt, finishedAt }` |
| Dashboard | `GET /api/dashboard/weekly?startDate=` | `WeeklyDashboardResponse { weekStart, weekEnd, timeZone, workouts: { planned, completed }, weekTotalVolumeKg, previousWeekTotalVolumeKg, cardioProgress: { minutesCompleted, goalMinutes, sessionCount }, activeWorkoutTimeSeconds, totalActiveTimeSeconds, weeklyWorkouts: WorkoutResponse[], days: [{ date, plannedWorkoutIds, sessions: [{ id, clientId, workoutId, startedAt, durationSeconds, totalVolumeKg, personalRecordCount }], cardioMinutesCompleted }] }` |
| Progresso | `GET /api/exercises/{id}/progress?startDate&endDate`, `GET /api/exercises/progress?startDate&endDate&includeArchivedExercises` | `GetExercisesProgressResponse { exerciseName, progress: [{ recordedDate, reps, weightKg }] }` |

### Fichas: regras espelhadas no app

- Validação do zod (`features/workouts/schemas.ts`) igual aos validators da API: nome 1–100,
  observações até 500, ao menos 1 exercício, descanso opcional > 0, quantidade > 0, repetições > 0,
  faixa com máximo > mínimo, drop com ao menos 2 etapas > 0. Tetos de bom senso do app: 20 séries,
  100 repetições, 3600 s de descanso, 6 etapas.
- Dias são opcionais: a API aceita `"None"` (ficha avulsa, fora do "planejado").
- **Drop**: `dropTargetReps` traz as repetições de **todas as etapas**, incluindo a primeira; o app
  manda a primeira etapa também em `targetRepsMin` (a API exige > 0 em todo tipo) e
  `targetRepsMax: null`.
- Cor do tipo de série: `WarmUp` em `warmup`, `Feeder` neutro (`textMuted`), `Working` em
  `primary`, `Drop` em `failure`.
- Erros aninhados da API (`Exercises[0].PlannedSets[1].TargetRepsMax`) chegam ao campo via
  `applyNestedFieldErrors` (`utils/formErrors.ts`) e `resolveWorkoutFieldPath`
  (`features/workouts/logic/formPaths.ts`).

### Lacunas da API encontradas (reportadas, não corrigidas pelo front)

- **Não há controllers**: nenhum recurso acima está exposto ainda. O front é escrito contra as
  rotas previstas e ajusta `endpoints.ts` quando os controllers existirem.
- `GET /api/profile` responde **404** enquanto o perfil não foi salvo (o planejamento geral previa
  devolver os padrões). O app trata o 404 como "sem perfil" e mostra os padrões (descanso 90 s,
  meta 0, fuso do aparelho); o primeiro `PUT` cria o perfil.
- `GET /api/profile/bmi` responde 404 sem perfil ou sem registro de peso (o app mostra "—") e
  **500** quando o perfil não tem altura (`InvalidOperationException` sem tratamento). O app só
  consulta o IMC com altura informada e, sem o valor da API, calcula localmente
  (`features/weight/logic/bmi.ts`).
- `WeightEntryResponse` não traz `id`, mas o `DELETE` é por id: o app não consegue apagar um
  registro de peso até a resposta incluir o `id`.
- `CardioSessionResponse` não traz `id`, `clientId` nem `durationSeconds`; o app calcula a duração
  a partir das datas.
- `WorkoutSessionResponse` não traz `id`; o app identifica a sessão pelo `clientId`.
- `WorkoutSummaryResponse` e `WorkoutResponse` não trazem `isArchived`: o app considera arquivada
  a ficha que não está na lista de ativas (`GET /api/workouts` sem `includeArchived`).
- `WorkoutSummaryResponse` não traz o número de exercícios nem de séries: a aba Treinos busca o
  detalhe de cada ficha ativa (uma requisição por ficha).
- `WorkoutExerciseRequestValidator` não exige séries planejadas (aceita exercício sem série). O app
  exige ao menos uma.
- Não está documentado se `DropTargetReps` inclui a primeira etapa; o app assume que sim (ver
  "Fichas: regras espelhadas no app").

## Banco local (SQLite)

Migrations em `src/lib/db/migrations.ts`, aplicadas na abertura, versionadas por
`PRAGMA user_version`.

| Tabela | Uso |
|---|---|
| `api_cache` | `key` (PK), `json`, `updated_at` — último resultado de cada leitura cacheada (perfil, fichas, catálogo, dashboard, histórico) |
| `active_session` | No máximo uma linha: `client_id`, `workout_id`, `workout_json` (ficha no início), `started_at`, `rest_ends_at`, `rest_notification_id`, `current_exercise_index` |
| `session_sets` | Séries registradas da sessão ativa: `client_id`, `exercise_id`, `planned_set_id`, `order`, `set_type`, `weight_kg`, `reps`, `completed_at` |
| `active_cardio` | No máximo uma linha: `client_id`, `started_at` |
| `pending_uploads` | Fila de envio: `client_id` (PK), `kind` (`workout` \| `cardio`), `payload_json`, `attempts`, `last_error`, `created_at` |

Regras:

- Treino e cardio gravam só no aparelho. Ao finalizar, o payload vai para `pending_uploads` e o
  envio é tentado na hora; sucesso remove da fila, falha mantém.
- A fila é reprocessada ao abrir o app, ao voltar do segundo plano (`AppState`) e depois de
  qualquer requisição bem-sucedida. Reenvio é seguro: a API deduplica por `(user_id, client_id)`.
- Leituras usam `cachedQuery`: tenta a rede, grava em `api_cache`; sem rede, devolve o cache e
  marca o resultado como vindo do cache.
- Logout apaga tokens e `api_cache`, mas **não** apaga `pending_uploads` nem a sessão ativa.

## Timer e notificações

Segue o planejamento geral (guarda `restEndsAt`, não um contador). Específico do app:

- `features/sessions/logic/restTimer.ts`: funções puras `remainingSeconds(restEndsAt, now)`,
  `addSeconds`, `isFinished`. Testadas com relógio fixo.
- `lib/notifications`: canal Android `rest-timer` com som e prioridade alta; agenda em
  `restEndsAt`; pular/ajustar cancela e reagenda. Permissão pedida na primeira vez que o treino
  começa.
- Com o app aberto no fim do descanso: fundo `success`, som (`expo-audio`) e vibração
  (`expo-haptics`).
- Duração do treino e cronômetro de cardio calculados de `startedAt`.

## Testes

Prioridade, conforme o planejamento geral:

1. Timer de descanso (`restTimer.ts`).
2. Cálculo de volume e detecção local de PR no resumo.
3. Fila de sincronização (`pendingQueue.ts`), com o banco e o `fetch` substituídos por dublês.
4. Conversões de contrato (`daysOfWeek.ts`, `problemDetails.ts`, datas).
5. Componentes de formulário críticos (ficha de treino) com React Native Testing Library.

Pendência herdada: a skill `frontend:criar-testes` assume Vitest; aqui é Jest (`jest-expo`).

## Scripts

| Script | Comando |
|---|---|
| `start` | `expo start --dev-client` |
| `android` | `expo run:android` |
| `lint` | `expo lint` |
| `format` | `prettier --write .` |
| `typecheck` | `tsc --noEmit` |
| `test` | `jest` |

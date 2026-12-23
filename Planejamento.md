# Planejamento do Frontend — Fullset (Projeto Academia)

> Atualizado em 2026-12-06 (alinhamento com os controllers publicados e exclusão de registro de peso)

Domínio, stack geral, regras de offline, timer, modelo de dados e design estão no
[`Planejamento.md`](https://github.com/Zanatta97/ProjetoAcademia/blob/main/Planejamento.md) do repo
pai. Este documento não repete aquele: registra só as decisões do app.

**O código da API vence o documento** onde os dois divergirem. A seção **Contrato com o backend**
lista o contrato real, tirado dos DTOs da `Application`.

## Decisões

| Assunto | Escolha | Por quê |
|---|---|---|
| Nome do produto | **Fullset** (`name` no `app.config.ts` e tela de login) | Repositórios, `slug`, `scheme` e `android.package` continuam como Projeto Academia: trocar o package instalaria outro app ao lado e perderia os dados locais |
| SDK | Expo SDK 58, TypeScript estrito, development build | Definido no planejamento geral |
| Rotas | Expo Router, com rotas em `src/app` | Definido no planejamento geral |
| Dados da API | TanStack Query | Resolve loading, erro, retry e invalidação sem código próprio |
| Estado do cliente | Zustand | Leve, com seletores: a tela do treino ativo atualiza a cada segundo sem re-render em cascata |
| HTTP | Wrapper próprio sobre `fetch` (`src/lib/http`) | Um arquivo: injeta token, renova no 401, traduz `ProblemDetails`. Sem axios |
| Tokens | `expo-secure-store` | Criptografado no Keystore do Android. Token nunca fica no SQLite |
| Banco local | `expo-sqlite` direto, SQL à mão, migrations versionadas por `PRAGMA user_version` | Poucas tabelas; SQL explícito deixa a fila de sincronização legível |
| Estilo | `StyleSheet` + tokens em `src/theme` | Sem configuração de build; tokens são os do planejamento geral |
| Modo claro/escuro | `useThemeStore` (Zustand) + `expo-sqlite/kv-store`, padrão escuro | Leitura síncrona antes do primeiro desenho, sem dependência nova. Ver "Modo claro e escuro" |
| Formulários | react-hook-form + zod (`@hookform/resolvers`) | A ficha tem validação aninhada (exercícios → séries → faixa de reps) |
| Gráficos | `react-native-gifted-charts` (+ `react-native-svg`, `expo-linear-gradient`, que já estavam no projeto) | Barra e linha, que é o que o dashboard e o progresso pedem. Cores em `useTheme().charts` e medidas em `chartLayout` (`theme/charts.ts`); nos testes, o dublê `__mocks__/react-native-gifted-charts.tsx` troca o gráfico por uma `View` com os valores |
| Fontes | `expo-font` + `@expo-google-fonts/inter` e `@expo-google-fonts/jetbrains-mono` | Inter no texto, JetBrains Mono nos números |
| `ClientId` | `expo-crypto` (`randomUUID`) | GUID gerado no aparelho ao iniciar treino ou cardio |
| Datas | `Intl` do Hermes + funções em `src/utils/dates.ts` | Sem biblioteca de data |
| Tipos da API | Escritos à mão em `features/<feature>/types.ts`, espelhando os DTOs | Conferidos com os controllers e DTOs publicados. O OpenAPI só é exposto em desenvolvimento (`MapOpenApi`); `frontend:integrar-api` pode gerar a partir dele no lugar dos tipos à mão |
| URL da API | `EXPO_PUBLIC_API_URL` em `.env` (fora do git; `.env.example` versionado) | Em dev, `http://<IP do PC>:5290`; em produção, o App Service |
| HTTP em dev | `usesCleartextTraffic` só no perfil de desenvolvimento (`expo-build-properties`) | A API local roda em http na rede; o APK de produção fica só com https |
| Build | Android Studio local (`npx expo run:android`); EAS opcional | O ambiente Android está sendo atualizado no PC |
| Pacotes | npm | |
| Qualidade | `expo lint` (ESLint flat config) + Prettier (`eslint-config-prettier`) | |
| Testes | Jest (`jest-expo`) + React Native Testing Library | Definido no planejamento geral |
| Aviso do descanso | `expo-notifications` (notificação local agendada, canal `rest-timer`) | O sistema dispara no horário com o app em segundo plano, fechado ou com a tela bloqueada |
| Som e vibração no app | `expo-audio` (bipe `assets/sounds/rest_end.wav`) + `expo-haptics` | Fim do descanso com o app aberto, sem a notificação do sistema. `expo-asset` é dependência obrigatória do `expo-audio` |
| Tela acesa | `expo-keep-awake` só no treino ativo | O usuário olha o timer entre as séries sem desbloquear |
| Alarme exato | Permissão `SCHEDULE_EXACT_ALARM` declarada; o treino ativo oferece "Permitir alarmes exatos" quando o sistema não libera | Sem ela, o Android 12+ pode atrasar o aviso com a tela bloqueada. Não usamos `USE_EXACT_ALARM` (restrita a apps de despertador na Play Store) |
| Popup | Próprio (`components/ui/Dialog` + `lib/dialog`), sobre o `Modal` do React Native | O `Alert` nativo destoa do design. Ver "Popup" |
| Idioma | Identificadores em inglês; interface, erros e comentários em português (pt-BR) | Convenção do projeto |

## Navegação

Abas (`(tabs)`), navegação ativa só em azul (`primaryText`):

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
`/session/active?workoutId=<id>`. A aba Treinos busca
o detalhe de cada ficha ativa: mostra o tamanho (o resumo da API não traz) e deixa a ficha gravada
no `api_cache` (`workouts:<id>`) para o treino offline, junto com as dicas da última execução
(`workouts:<id>:last-performance`).

Treino ativo (`/session/active`): se já existe sessão no SQLite, retoma ela (o `workoutId` da rota
só vale para começar um treino novo; outro id mostra o aviso "Você já tem um treino em andamento").
Sem sessão, lê a ficha por `useWorkoutQuery` (`cachedQuery`: funciona offline com a ficha já
aberta uma vez) e começa. Finalizar troca a tela pelo resumo (`router.replace('/session/summary')`);
descartar volta ao Início. O botão voltar do Android sai da tela sem encerrar o treino: o Início
mostra "Treino em andamento — Retomar". O resumo lê `finished` do store (só em memória): sem ele
(app reaberto), mostra "Nenhum treino finalizado agora".

Início: saudação; no topo, os cards "Treino em andamento" e "Cardio em andamento" (Retomar), o card
de envios pendentes ("Enviar agora" e "Descartar" nos recusados) e o botão **Iniciar cardio**
(`/cardio`; some com um cardio em andamento). Abaixo, o dashboard da semana (ver "Dashboard e
progresso").

Progresso (aba): atalhos para **Histórico de treinos** (`/progress/sessions`), **Peso e IMC**
(`/weight`, com o gráfico de linha do peso e a exclusão de registro) e **Cardio** (`/cardio/history`), e a lista de
exercícios treinados no período, que abre `/progress/exercise/[id]` (parâmetros `name` e `period`
opcionais).

Peso (`/weight`): formulário de novo registro, gráfico e histórico paginado. Cada registro tem a
lixeira ("Apagar o registro de dd/mm/aaaa"), com confirmação (`dialog.confirm`); a exclusão
(`useDeleteWeightEntryMutation`) trata 404 como já apagado e recarrega o histórico e o perfil com o
IMC (o peso mais recente pode mudar). Erro ao apagar aparece numa faixa acima dos registros.

Cardio (`/cardio`, tela cheia): parado (Iniciar), rodando (cronômetro `h:mm:ss` calculado de
`startedAt`, Finalizar e Descartar com confirmação) e, depois de finalizar, um resumo curto na
própria tela (duração e "Sincronizado" / "Pendente" / recusa) com "Voltar ao início". O resumo vale
só para aquela visita. O histórico (`/cardio/history`, paginado com "Carregar mais" e cada página no
`api_cache`) abre pelo botão **Histórico** do cabeçalho; cardios ainda na fila não aparecem nele.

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
├── __mocks__/                 (dublês de pacotes no Jest: react-native-gifted-charts, expo-sqlite/kv-store)
├── assets/                    (images: ícones, splash e logo; sounds/rest_end.wav)
└── src/
    ├── app/                   (rotas do Expo Router — só composição de tela)
    │   ├── _layout.tsx        (providers: fontes, SQLite, QueryClient, guarda de auth; DialogHost)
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
    │   ├── cardio/
    │   │   ├── index.tsx      (cronômetro de cardio)
    │   │   └── history.tsx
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
    │                           Badge, Chip, Dialog, IconBox, IconButton, LoadingState, ErrorState,
    │                           EmptyState, ProgressBar, TrendChart)
    ├── hooks/                 (hooks genéricos, sem dado da API: useDebouncedValue, useNow, useReducedMotion)
    ├── lib/
    │   ├── http/              (client.ts, ApiError.ts, problemDetails.ts, endpoints.ts, types.ts)
    │   ├── auth/              (tokenStorage.ts, authStore.ts, refresh single-flight)
    │   ├── db/                (database.ts, DatabaseProvider.tsx, migrations.ts, cache.ts)
    │   ├── sync/              (pendingQueue.ts, pendingStore.ts, useSyncTriggers.ts — fila de envio)
    │   ├── dialog/            (dialog.ts: fila e API do popup; DialogHost.tsx: desenha o da vez)
    │   ├── notifications/     (canal, permissão, agendar/cancelar o aviso; bipe e vibração no app)
    │   └── query/             (queryClient.ts, cachedQuery.ts)
    ├── theme/                 (colors.ts, tones.ts, typography.ts, spacing.ts, fonts.ts, charts.ts,
    │                           themeStore.ts, themeStorage.ts, useTheme.ts, useSystemTheme.ts, index.ts)
    ├── testing/               (apoio aos testes: dialog.tsx)
    └── utils/                 (dates.ts, format.ts, number.ts, uuid.ts, formErrors.ts, chart.ts)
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
- **`lib/http/endpoints.ts`** concentra os caminhos, espelhando os controllers publicados (com o
  verbo e o status de cada rota no comentário).
- **Lógica de domínio do app** (volume, timer, PR local, dias da semana) é função pura em
  `features/*/logic`, testada sem React.

## Padrão de componentes

- `PascalCase`, um componente por arquivo, `export function`, props em `interface XxxProps`.
- Nada de `any`. Retornos da API tipados por `types.ts`.
- Estilo por `StyleSheet.create` no fim do arquivo, sempre com tokens de `@/theme`; com cor, dentro de
  `createStyles` e lido por `useThemedStyles`. Cor solta no
  componente é proibida: hex e transparência (`withAlpha`) só existem dentro de `src/theme`.
- Número de carga, repetição e tempo usa o componente `Mono` (JetBrains Mono, `tabular-nums`).
- Cores semânticas (`success`, `warmup`, `failure`, `amber`, `pr`) só em feedback de treino.
- Toque mínimo de 44×44, `accessibilityLabel` em botões só de ícone.
- **Nada de `Alert` nativo** (nem o `alert()` global): confirmação e aviso usam `dialog` (ver "Popup").
  O ESLint barra os dois, inclusive nos testes.

## Design system

Tokens em `src/theme`, importados de `@/theme`. A estrutura visual é a do protótipo (ícones em caixas
de tom suave, selos, bordas finas, campos destacados do card, cor só onde informa). **As cores
divergem do planejamento geral por decisão do usuário:** fundo preto em vez do grafite azulado,
neutros sem azul e botões só com borda e texto. Onde os dois falarem de cor, vale este documento.

### Modo claro e escuro

- Padrão **escuro**; o app não segue o modo do sistema. A troca é no Perfil, seção "Aparência",
  interruptor "Modo claro", e vale na hora em todas as telas, inclusive login e cadastro.
- A escolha é do aparelho, não da conta: fica no `expo-sqlite/kv-store` (chave `theme.mode`), arquivo
  separado do banco do app, então o logout não apaga. A leitura é síncrona, na criação do
  `useThemeStore`, e acontece antes do primeiro desenho. Falha de leitura cai no escuro.
- **Componente nunca importa paleta.** `colors.ts` não é exportado por `@/theme` e o ESLint
  (`no-restricted-imports`) barra `@/theme/colors`. A cor vem de um hook, sem provider:

| Hook | Uso |
|---|---|
| `useThemedStyles(createStyles)` | Estilo com cor. `createStyles = (colors: Palette) => StyleSheet.create({...})` fica no módulo, no fim do arquivo; o resultado é guardado por modo |
| `useColors()` | Cor por prop: ícone, `ActivityIndicator`, `RefreshControl`, `Switch`, cursor |
| `useTheme()` | `mode`, `colors`, `charts` (cores dos gráficos) e `gradients` |
| `useThemeStore` | Ler e trocar o modo (`setMode`) |

- Estilo sem cor continua em `StyleSheet.create` direto no módulo. Constante de módulo guarda **nome
  de token**, nunca a cor (ex.: `tones.ts`).
- `useSystemTheme` (só no `_layout` raiz) leva o modo para o sistema: `Appearance.setColorScheme`
  (diálogos e menus nativos) e fundo da janela (`expo-system-ui`). A `StatusBar` acompanha.
- `userInterfaceStyle` continua `dark` no `app.config.ts`: vale só até o JavaScript carregar, sobre a
  splash, que é preta nos dois modos.

### Cores (`colors.ts`)

Duas paletas com as mesmas chaves (o tipo `Palette` garante). Cada token tem nome de função.

| Token | Escuro | Claro | Uso |
|---|---|---|---|
| `bg` | `#000000` | `#F5F5F5` | Fundo das telas |
| `navBar` | `#0D0D0D` | `#FFFFFF` | Barra de abas |
| `card` | `#121212` | `#FFFFFF` | Cards |
| `inset` | `#0A0A0A` | `#FAFAFA` | Faixa rebaixada no card (cabeçalho das séries, rodapé, detalhe expandido) |
| `elevated` | `#1F1F1F` | `#FFFFFF` | O que flutua: timer de descanso, indicador de recarga, popup |
| `scrim` | preto a 70% | preto a 50% | Véu atrás do popup |
| `field` | `#0A0A0A` | `#FFFFFF` | Campo de texto |
| `control` | `#1C1C1C` | `#F0F0F0` | Fundo de botão, chip e caixa neutra |
| `controlPressed` | `#2B2B2B` | `#E0E0E0` | O mesmo, pressionado |
| `controlBorder` | `#3A3A3A` | `#C9C9C9` | Borda de controle |
| `track` | `#2E2E2E` | `#C8C8C8` | Trilho da barra de progresso e do interruptor |
| `switchThumb` | `#F5F5F5` | `#FFFFFF` | Botão do interruptor |
| `chartBarMuted` | `#6B6B6B` | `#8A8A8A` | Barras do gráfico que não são a de hoje |
| `border` | `#262626` | `#E2E2E2` | Borda de card e divisória |
| `textMain` | `#F5F5F5` | `#171717` | Texto principal |
| `textMuted` | `#A3A3A3` | `#595959` | Texto secundário |
| `onAccent` | `#0A0A0A` | `#0A0A0A` | Texto e ícone sobre `success` cheio e sobre o gradiente de recorde |
| `primary` / `primaryText` | `#0066FF` / `#4D94FF` | `#0066FF` / `#0050C8` | Ação e navegação |
| `amber` / `amberText` | `#F59E0B` / `#F59E0B` | `#CC6D00` / `#9C4A00` | Descanso rodando e recorde |
| `success` / `successText` | `#22C55E` / `#22C55E` | `#159A46` / `#13682F` | Série concluída, dia feito, descanso terminado, volume que subiu |
| `warmup` / `warmupText` | `#EAB308` / `#EAB308` | `#A17C00` / `#6B5200` | Aquecimento |
| `failure` / `failureText` | `#EF4444` / `#F87171` | `#DC2626` / `#B01C1C` | Drop e ação destrutiva |
| `pr`, `biset` | `#3B82F6`, `#8B5CF6` | `#2563EB`, `#7C3AED` | Reservados, sem uso hoje |

- `x` é borda, preenchimento e gráfico; `xText` é texto e ícone. `Text` e `Mono` só aceitam token de
  texto (`TextColorToken`): `amber` e `success` puros não têm contraste de texto no claro.
- O gradiente de recorde (`#F59E0B` → `#D97706`) e a cor da notificação (`notificationColor`, que é o
  sistema quem desenha) são iguais nos dois modos.
- `primarySoft`/`primaryBorder` (e os pares de `amber`, `success`, `warmup`, `failure`) são a
  cor com transparência: fundo e borda de selos, caixas de ícone e estados.
- `tones.ts` junta fundo, borda e conteúdo de cada tom (`neutral`, `muted`, `primary`, `amber`,
  `success`, `warmup`, `failure`) e é a prop `tone` de `Badge` e `IconBox`.
- Texto com contraste ≥ 4,5:1 em toda superfície e sobre os fundos suaves; borda que comunica estado e
  gráfico, ≥ 3:1. `colors.test.ts` confere as duas paletas.
- Estados: **selecionado** tem borda `primary`, fundo `primarySoft` e texto `primaryText`;
  **concluído** tem fundo `successSoft` na linha e `success` cheio no ✓ e no dia; **hoje** tem fundo
  `primarySoft` com borda.

### Medidas e componentes

Imagens da marca em `assets/images`: `icon.png`, `android-icon-*.png` (adaptativo, com o desenho
dentro do círculo seguro de 66/108), `splash-icon.png`, `notification-icon.png` (silhueta branca sem
margem, legível em 24dp) e `logo.png` (transparente, para usar dentro do app; funciona sobre o
fundo preto e o claro). O fundo nativo (splash e janela antes do JavaScript) é preto (`#000000`).

| Item | Valor |
|---|---|
| Espaçamento | múltiplos de 4: `xxs` 2, `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 24, `xxl` 32, `xxxl` 48 |
| Raio | `xs` 6 (selo), `sm` 8, `md` 12 (botão, campo), `lg` 16 (card), `pill` 999 (chip) |
| Texto (Inter) | `display` 40, `title` 28, `heading` 18, `body` 15, `bodyStrong` 15, `caption` 13, `label` 11 em caixa alta |
| Números (JetBrains Mono, `tabular-nums`) | `display` 56, `large` 28, `body` 15, `small` 13 |
| Pesos | Inter 400/500/600/700, JetBrains Mono 500/700. No Android o peso vem do `fontFamily`, nunca do `fontWeight` |
| Gradiente | Só no card de recorde (`useTheme().gradients.record`), a 135° = `start {0,0}` → `end {1,1}` |
| Toque | mínimo 44×44; pressionado em `controlPressed` (botão, chip, controle) ou com opacidade 0,7 (linha e link); desabilitado com opacidade 0,45 |
| Botão | Sempre fundo `control` com borda fina; a variante muda borda e conteúdo: `primary` (azul), `secondary` (neutro), `danger` (vermelho, só ação destrutiva de treino) |
| Ícone em `Button`, `IconButton`, `IconBox`, `Badge` e `EmptyState` | Passe o componente (`icon={Play}`), não o elemento: tamanho e cor são do componente de UI |
| `IconBox` | Caixa de tom suave com ícone ou número curto: posição do exercício, rótulo da série, atalhos, topo de tela |

### Popup

`dialog` (`@/lib/dialog/dialog`) substitui o `Alert`. É imperativo: funciona em callback, depois de um
`await` e fora de componente. A tela não usa o componente `Dialog` direto.

```ts
const confirmed = await dialog.confirm({
  title: 'Apagar registro?',
  message: 'O registro será apagado.',
  confirmLabel: 'Apagar', // verbo da ação; `cancelLabel` é 'Cancelar' por padrão
  destructive: true,
  icon: Trash2,
});

await dialog.alert({ title: 'Não foi possível finalizar', message: 'Motivo.' });
```

| | Confirmação | Aviso |
|---|---|---|
| Botões | cancelar `secondary` + ação `primary`, ou `danger` com `destructive` | um, `primary` ("OK") |
| `IconBox` | `primary`, ou `failure` com `destructive` | `muted` |
| Voltar do Android | cancela (`false`) | fecha |
| Toque fora | cancela (`false`) | não fecha, para o motivo não se perder |

- Um só `DialogHost`, no `_layout` raiz e fora do `Stack`: vale logado ou não, e navegar logo depois
  da resposta não deixa o popup preso.
- Chamadas seguidas entram em fila e toda promise é respondida. Por 350 ms depois de uma resposta, o
  popup seguinte ignora toque: é o resto de um toque duplo no anterior.
- Card `elevated` com borda `controlBorder` e raio `lg`. Só o texto rola; os botões ficam lado a lado
  quando os rótulos cabem e empilham quando não.
- O leitor de tela vai para o título ao abrir. A entrada (160 ms) não acontece com "reduzir movimento".
- Erro de mutação com lugar na tela continua na faixa (`Banner`); popup é para decisão e para o erro
  que impede a ação que a pessoa acabou de confirmar.
- Nos testes: `renderWithDialog`, `pressDialogButton` e `resetDialogs`, de `@/testing/dialog`.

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

- JSON em camelCase (padrão do ASP.NET). Enums como texto (`JsonStringEnumConverter`). Ids `long`
  viram `number`.
- Sucesso: DTO direto. Criação (`POST` de peso, exercício, ficha, sessão e cardio) responde **201**
  com o recurso no corpo (`CreatedAtAction`); o `client.ts` lê o corpo de qualquer 2xx e devolve
  `undefined` no 204 ou corpo vazio. Exclusão responde **204**.
- Erro: `ProblemDetails` montado pelo `GlobalExceptionHandler`, sempre com `type`, `title`, `status`
  e `traceId` (`AddProblemDetails` + `CustomizeProblemDetails`):

  | Exceção | Status | Corpo |
  |---|---|---|
  | `ValidationException` (FluentValidation) | 400 | `title: "Dados inválidos"`, `errors` com a chave no **PascalCase** da propriedade (`Weight`, `Exercises[0].PlannedSets[1].TargetRepsMax`) e mensagens em português |
  | `DomainException` | 400 | `title: "Regra de Negócio Violada"`, **sem `detail`** |
  | `NotFoundException` | 404 | `title: "Não encontrado"`, sem `detail` |
  | `ConflictException` | 409 | `title: "Conflito de dados"`, sem `detail` |
  | `UnauthorizedAccessException` | 401 | `title: "Não autorizado"` |
  | Rate limit do `/api/auth` | 429 | `title: "Muitas tentativas."`, cabeçalho `Retry-After` |
  | Outras | 500 | `title: "Erro inesperado"` |

  `problemDetails.ts` converte as chaves de `errors` para camelCase (`toFieldName`) e, sem `detail`,
  usa a mensagem do app para o status.
- Lista paginada: `PagedResponse<T>` = `items`, `page`, `pageSize`, `totalCount`, `totalPages`,
  `hasPreviousPage`, `hasNextPage`. Query `page` e `pageSize` (máx. 100).
- `DateTimeOffset` → string ISO 8601. `DateOnly` → `"YYYY-MM-DD"`. `decimal` → `number`.
- `DaysOfWeek` é `[Flags]` serializado como texto: `"Monday, Wednesday"`; vazio é `"None"`.
  `features/workouts/logic/daysOfWeek.ts` converte de e para `DayOfWeek[]`.
- `SetType`: `WarmUp` | `Feeder` | `Working` | `Drop`. Volume conta só `Working` e `Drop`.
- `MuscleGroup`: `Chest` | `Back` | `Shoulders` | `Biceps` | `Triceps` | `Forearms` | `Quadriceps` |
  `Hamstrings` | `Glutes` | `Calves` | `Abs` | `FullBody` | `Trapezius` | `Adductors`, com rótulo em
  português no app.

### Autenticação (`MapIdentityApi`, prefixo `/api/auth`)

| Ação | Rota | Corpo / resposta |
|---|---|---|
| Cadastro | `POST /api/auth/register` | `{ email, password }` → 200 vazio; erro em `ValidationProblemDetails` com códigos do Identity (`DuplicateEmail`, `PasswordTooShort`…) traduzidos no app |
| Login | `POST /api/auth/login` | `{ email, password }` → `{ tokenType, accessToken, expiresIn, refreshToken }` |
| Refresh | `POST /api/auth/refresh` | `{ refreshToken }` → mesmo formato do login |
| Quem sou | `GET /api/auth/manage/info` | `{ email, isEmailConfirmed }` |

### Recursos (rotas dos controllers; todas exigem o bearer token)

| Recurso | Rotas | DTOs |
|---|---|---|
| Perfil | `GET /api/profile` (sem perfil salvo, 200 com os padrões: `heightCm: null`, meta 0, descanso 90, `America/Sao_Paulo`), `PUT /api/profile` (200; cria ou atualiza), `GET /api/profile/bmi` (404 sem perfil ou sem peso; 400 sem altura) | `UserProfileResponse { userId, heightCm?, weeklyCardioGoalMinutes, defaultRestTimeSeconds, timeZone }`; `UpsertUserProfileRequest` igual sem `userId`; `UserProfileBMIResponse { lastWeightDate, lastWeightKg, bmi }` |
| Peso | `GET /api/weight-entries` (paginado), `GET /{id}`, `POST` (201), `DELETE /{id}` (204; 404 se não existe) | `WeightEntryRequest { entryDate, weight }`; `WeightEntryResponse { id, userId, entryDate, weight }` |
| Exercícios | `GET /api/exercises` (paginado, `search`, `muscleGroup`, `includeArchived`), `GET /{id}`, `POST` (201), `PUT /{id}`, `POST /{id}/archive` e `POST /{id}/unarchive` (200 com o exercício; global → 400) | `ExerciseResponse { id, name, muscleGroup, isArchived, observations?, isGlobal }`; `Create/UpdateExerciseRequest { name, muscleGroup, observations? }` |
| Fichas | `GET /api/workouts?includeArchived` (sem paginação), `GET /{id}`, `POST` (201; exercício inexistente → 404), `PUT /{id}`, `POST /{id}/archive` e `POST /{id}/unarchive` (200 com a ficha), `GET /{id}/last-performance` (404 sem a ficha; lista vazia sem histórico) | `WorkoutSummaryResponse { id, name, daysOfWeek }`; `WorkoutResponse { id, name, observations?, daysOfWeek, exercises: WorkoutExerciseResponse[] }`; `WorkoutExerciseResponse { id, exerciseId, exerciseName, order, restSeconds?, observations?, plannedSets }`; `PlannedSetResponse { id, order, quantity, setType, targetRepsMin?, targetRepsMax?, dropTargetReps? }`; request: `{ name, observations?, daysOfWeek, exercises: [{ exerciseId, restSeconds?, observations?, plannedSets: [{ quantity, setType, targetRepsMin, targetRepsMax?, dropTargetReps? }] }] }`; `LastPerformanceResponse { exerciseId, sets: [{ setType, setNumber, weight, weightType, reps, observations? }] }` (`setNumber`: posição dentro do tipo, a partir de 1, por exercício) |
| Sessões | `POST /api/workout-sessions` (201; reenvio do mesmo `clientId` devolve a já gravada), `GET` (paginado), `GET /{id}` | `CreateWorkoutSessionRequest { clientId, workoutId, startedAt, finishedAt, observations?, sets: [{ exerciseId, plannedSetId?, setType, weight, weightType, reps, completedAt, observations? }] }`; `WorkoutSessionResponse { id, clientId, workoutId, startedAt, finishedAt, durationSeconds, totalVolumeKg, observations?, sets: SessionSetResponse[] }` (por série: `weight`, `weightType` (`Kg` \| `Lb` \| `Plate`), `weightKg` (`null` em `Plate`), `observations?` e `isPersonalRecord`) |
| Cardio | `POST /api/cardio-sessions` (201; reenvio do mesmo `clientId` devolve o já gravado), `GET` (paginado), `GET /{id}` | `CreateCardioSessionRequest { clientId, startedAt, finishedAt }`; `CardioSessionResponse { id, startedAt, finishedAt }` |
| Dashboard | `GET /api/dashboard/weekly?startDate=` (opcional; a API recua até a segunda) | `WeeklyDashboardResponse { weekStart, weekEnd, timeZone, workouts: { planned, completed }, weekTotalVolumeKg, previousWeekTotalVolumeKg, cardioProgress: { minutesCompleted, goalMinutes, sessionCount }, activeWorkoutTimeSeconds, totalActiveTimeSeconds, weeklyWorkouts: WorkoutResponse[], days: [{ date, plannedWorkoutIds, sessions: [{ id, clientId, workoutId, startedAt, durationSeconds, totalVolumeKg, personalRecordCount }], cardioMinutesCompleted }] }` |
| Progresso | `GET /api/exercises/{id}/progress?startDate&endDate` (`ExercisesController`); `GET /api/dashboard/progress?startDate&endDate&includeArchivedExercises` (`DashboardController`, devolve a lista) | `GetExercisesProgressResponse { exerciseName, progress: [{ recordedDate, reps, weight, weightType, weightKg? }] }`: um ponto por dia e grupo de carga, kg/lb ou placas (melhor série de `Working`/`Drop`: maior carga, depois mais repetições), em ordem cronológica |

### Fichas: regras espelhadas no app

- Validação do zod (`features/workouts/schemas.ts`) igual aos validators da API: nome 1–100,
  observações (da ficha e de cada exercício) até 500, ao menos 1 exercício, descanso opcional > 0, quantidade > 0, repetições > 0,
  faixa com máximo > mínimo, drop com ao menos 2 etapas > 0. Tetos de bom senso do app: 20 séries,
  100 repetições, 3600 s de descanso, 6 etapas.
- Dias são opcionais: a API aceita `"None"` (ficha avulsa, fora do "planejado").
- **Drop**: `dropTargetReps` traz as repetições de **todas as etapas**, incluindo a primeira; o app
  manda a primeira etapa também em `targetRepsMin` (a API exige > 0 em todo tipo) e
  `targetRepsMax: null`.
- Tom do tipo de série (`setTypeTones`): `WarmUp` em `warmup`, `Feeder` apagado (`muted`), `Working`
  neutro (`neutral`), `Drop` em `failure`.
- Erros aninhados da API (`Exercises[0].PlannedSets[1].TargetRepsMax`) chegam ao campo via
  `applyNestedFieldErrors` (`utils/formErrors.ts`) e `resolveWorkoutFieldPath`
  (`features/workouts/logic/formPaths.ts`).

### Lacunas da API que continuam (reportadas, não corrigidas pelo front)

- `GetExercisesProgressResponse` não traz o `id` do exercício: a lista da aba Progresso liga o nome
  ao id pelo catálogo (`exercises:all`, sem acento e sem caixa). Nome repetido no catálogo (um
  global e um do usuário) fica sem link para o detalhe.
- `GetAllExerciseProgressRequestValidator` usa `NotEmpty()` em `IncludeArchivedExercises` (`bool`):
  `false` é recusado com 400. O app manda sempre `true` e marca os arquivados pelo catálogo.
- O progresso devolve só a melhor série de cada dia: não há volume do exercício por dia nem séries
  para os PRs oficiais no período. O gráfico marca PRs aproximados (ver "Dashboard e progresso").
- `CreateCardioSessionRequestValidator` compara `StartedAt` e `FinishedAt` com `DateTimeOffset.Now`
  **sem tolerância de relógio** (o de treino tem 5 min). Um aparelho com o relógio adiantado em
  relação ao servidor recebe 400 e o cardio fica parado na fila como recusado. Sugestão para a
  API: a mesma tolerância do treino.
- `CardioSessionResponse` não traz `clientId` nem `durationSeconds`; o app calcula a duração a
  partir das datas.
- `WorkoutSummaryResponse` e `WorkoutResponse` não trazem `isArchived`: o app considera arquivada
  a ficha que não está na lista de ativas (`GET /api/workouts` sem `includeArchived`).
- `WorkoutSummaryResponse` não traz o número de exercícios nem de séries: a aba Treinos busca o
  detalhe de cada ficha ativa (uma requisição por ficha).
- `WorkoutExerciseRequestValidator` não exige séries planejadas (aceita exercício sem série). O app
  exige ao menos uma.
- Não está documentado se `DropTargetReps` inclui a primeira etapa; o app assume que sim (ver
  "Fichas: regras espelhadas no app").
- `SessionSetResponse` não traz o nome do exercício: o resumo usa o nome da ficha gravada no
  início do treino (`workout_json`).
- `POST /api/workout-sessions` com exercício inexistente responde 404 (`NotFoundException`): a
  fila trata como recusa definitiva, igual ao 400.
- A API não limita a carga; o banco é `decimal(6,2)`. O app recusa acima de 9.999,99 (na unidade digitada) para não
  receber 500.
- O `GlobalExceptionHandler` não repassa a mensagem da exceção: `DomainException`,
  `NotFoundException` e `ConflictException` chegam **sem `detail`**. O app mostra a mensagem
  genérica do status (ex.: arquivar um exercício global mostra "Os dados enviados são inválidos.").
- `GET /api/profile` devolve os padrões quando o perfil não foi salvo, mas `GET /api/profile/bmi`
  continua respondendo 404 sem perfil salvo. O app só consulta o IMC com altura informada (o que
  exige perfil salvo) e trata 404 e 400 como "sem IMC"; sem o valor da API, calcula localmente
  (`features/weight/logic/bmi.ts`).
- O fuso padrão do perfil não salvo é `America/Sao_Paulo`, não o do aparelho: o usuário em outro
  fuso precisa trocar no Perfil.

## Banco local (SQLite)

Migrations em `src/lib/db/migrations.ts`, aplicadas na abertura, versionadas por
`PRAGMA user_version`.

| Tabela | Uso |
|---|---|
| `api_cache` | `key` (PK), `json`, `updated_at` — último resultado de cada leitura cacheada (perfil, fichas, catálogo, dashboard, histórico) |
| `active_session` | No máximo uma linha: `client_id`, `workout_id`, `workout_json` (ficha no início), `started_at`, `rest_ends_at`, `rest_notification_id`, `current_exercise_index`, `draft_json` (v2), `last_performance_json` (v3) |
| `session_sets` | Séries **concluídas** da sessão ativa: `client_id`, `row_key` (v2), `exercise_id`, `planned_set_id`, `order` (sequência de conclusão), `set_type`, `weight` (era `weight_kg` até a v3), `weight_type` (v3), `reps`, `completed_at`, `observations` (v3). Único por `(client_id, row_key)` |
| `active_cardio` | No máximo uma linha: `client_id`, `started_at` |
| `pending_uploads` | Fila de envio: `client_id` (PK), `kind` (`workout` \| `cardio`), `payload_json`, `attempts`, `last_error`, `created_at` |

Regras:

- Migration v2: `draft_json` guarda o que foi digitado nas linhas não concluídas e o número de
  séries extras por exercício; `row_key` (`<id do exercício na ficha>:<posição>`) liga a série à
  linha da tela, porque o mesmo exercício pode aparecer duas vezes na ficha.
- Migration v3: `weight_kg` virou `weight`, na unidade de `weight_type` (as séries que já existiam
  ficam em `Kg`); `last_performance_json` guarda as dicas copiadas ao iniciar o treino.
- Treino e cardio gravam só no aparelho. Ao finalizar, o payload vai para `pending_uploads` e a
  sessão ativa sai **na mesma transação** (`features/sessions/repository.ts`); depois o envio é
  tentado na hora.
- Fila (`lib/sync/pendingQueue.ts`, SQL em `pendingStore.ts`): envia em ordem de `created_at`, uma
  rodada por vez. Sucesso remove e devolve a resposta. Sem rede: `attempts + 1` e a rodada para.
  5xx, 408 e 429: `attempts + 1` e segue para a próxima. Outro 4xx (validação, 404): grava
  `last_error` e a entrada não é tentada de novo até o usuário tocar em "Enviar agora" (que limpa os
  erros) ou descartá-la. 401/403: para sem marcar (é a sessão, não o treino). Sem ninguém logado,
  não roda.
- Gatilhos: ao abrir o app (banco aberto e sessão lida), ao voltar do segundo plano (`AppState`),
  ao finalizar e no "Enviar agora". Com algum envio concluído, invalida as consultas
  `['dashboard']`, `['workoutSessions']`, `['cardioSessions']`, `['exerciseProgress']` e
  `['lastPerformance']` e busca de novo as dicas da ficha enviada. Reenvio é seguro: a API deduplica
  por `(user_id, client_id)`.
- Treino que entrou na fila no formato antigo (só `weightKg`) é convertido para `weight` em `Kg` na
  hora do envio (`logic/upgradePayload.ts`).
- O payload é validado no app antes de entrar na fila, com as regras dos validators da API
  (`logic/payload.ts`): o que a API recusaria para sempre não vai para a fila.
- Leituras usam `cachedQuery`: tenta a rede, grava em `api_cache`; sem rede, devolve o cache e
  marca o resultado como vindo do cache.
- Logout apaga tokens e `api_cache`, mas **não** apaga `pending_uploads` nem a sessão ativa.

## Timer e notificações

Segue o planejamento geral (guarda `restEndsAt`, não um contador). Específico do app:

- `features/sessions/logic/restTimer.ts`: funções puras `remainingSeconds(restEndsAt, now)`,
  `adjust(restEndsAt, delta, now)` (somar a um descanso terminado conta de agora; subtrair nunca vai
  para antes de agora), `isFinished`. Testadas com relógio fixo.
- Descanso de cada série: `restSeconds` do exercício → `defaultRestTimeSeconds` do perfil em
  `api_cache` → 90 s (`logic/restDuration.ts`).
- `lib/notifications`: canal Android `rest-timer` (importância alta, som `rest_end.wav` copiado
  pelo plugin, vibração). Agenda em `restEndsAt` e grava o id em `rest_notification_id`; concluir
  outra série, ajustar, pular, finalizar e descartar cancelam o aviso anterior. Permissão pedida ao
  começar o primeiro treino. O Android não deixa trocar o som de um canal já criado: som novo exige
  canal novo.
- Com o app aberto, o handler de primeiro plano **não mostra** a notificação. Na tela do treino, a
  própria tela toca o bipe (`expo-audio`, mistura com a música do usuário) e vibra
  (`expo-haptics`) e mostra a faixa `success` "Descanso terminado"; em outra tela do app, quem toca
  é o handler. O bipe só toca se o fim aconteceu há menos de 3 s (reabrir o app bem depois não
  apita).
- Tique de 1 s só na tela (`hooks/useNow.ts`); nada de contador gravado. Duração do treino e
  cronômetro de cardio calculados de `startedAt`.

## Treino ativo

- Estado da tela em `features/sessions/store.ts` (Zustand), espelho do SQLite: toda ação grava
  primeiro no banco e só então atualiza o estado; `hydrate()` relê ao abrir a tela e o Início.
- Linhas (`logic/sessionRows.ts`): cada série planejada vira `quantity` linhas; o drop vira uma
  linha **por etapa** (a API registra uma série por etapa). Rótulos: `W` aquecimento, `P`
  preparação, `1`, `2`… trabalho, `D` drop. Série extra é de trabalho, sem `plannedSetId`, e só a
  última extra não concluída pode ser removida.
- Campos: a linha mostra o que foi digitado; sem isso, a série concluída; sem isso, a dica da última
  execução (só como placeholder); sem dica, a linha anterior do mesmo exercício (pré-preenchimento).
  Vírgula decimal, até 2 casas, até 9.999,99; carga vazia usa a carga da dica e, sem dica, conta como
  0 (peso do corpo); repetições obrigatórias, até 999.
- Tipo de peso (`weightTypes.ts`): kg, lb ou placas por série, na mesma precedência dos campos e, sem
  nada, kg. Trocar o tipo não converte o número e descarta a carga da dica. Volume: lb × 0,45359237
  em 2 casas e placa estimada em 5 kg, como na API. A carga aparece sempre na unidade registrada.
- Dicas (`lastPerformance.ts`, `logic/hints.ts`): copiadas para a sessão ao iniciar, para uma recarga
  não mudar o treino no meio; sem nada gravado no aparelho, entram quando a rede responder. Casam por
  exercício, tipo de série e posição. A observação da dica nunca é gravada sozinha.
- ✓ conclui (linha em `successSoft`, ✓ em `success` cheio) e dispara o descanso; tocar de novo desfaz. Editar uma série
  concluída atualiza o registro, mantendo o horário de conclusão.
- Finalizar exige ao menos uma série concluída e avisa quantas ficam de fora. O payload
  (`logic/payload.ts`) põe as séries em ordem de conclusão, garante `finishedAt > startedAt` e
  traz cada `completedAt` para dentro do treino (relógio do aparelho pode ter mudado).
- Resumo: com a resposta da API, duração, volume e recordes oficiais (`isPersonalRecord`, card no
  gradiente de recorde); pendente: "Treino salvo no aparelho. Os recordes aparecem quando ele for
  sincronizado."; recusado: o motivo e onde ver (Início).

## Cardio

- `features/cardio`: `types.ts`, `api.ts` (`POST` e `GET` paginado), `queries.ts`
  (`useCardioSessionsQuery`, chave `['cardioSessions']`, invalidada pela fila), `repository.ts`
  (`active_cardio`; finalizar enfileira e apaga na mesma transação), `store.ts` (Zustand +
  `finishCardioAndSync`) e `logic/` (`elapsed.ts`: tempo decorrido de `startedAt`, `h:mm:ss`;
  `payload.ts`: monta e valida com as regras da API).
- A fila envia `kind = 'cardio'` por `createCardioSession`, com as mesmas regras do treino.
- O fim nunca fica antes do início (relógio ajustado durante o cardio). Sem tolerância de relógio na
  API, o app recusa localmente início ou fim no futuro.
- A tela de cardio não mantém a tela acesa (cardio é longo; o cronômetro se recalcula ao voltar).

## Dashboard e progresso

- `features/dashboard`: `types.ts` (`WeeklyDashboardResponse`), `api.ts`, `queries.ts`
  (`useWeeklyDashboardQuery(weekStart)`, chave `['dashboard', 'weekly', <segunda> | 'current']`,
  `api_cache` `dashboard:weekly:<segunda>|current`), `logic/` e `components/` (`WeekNavigator`,
  `WeekSummaryCard`, `WeekDaysStrip`, `DailyVolumeChart`).
- Semana: `null` pede a semana atual e a API decide qual é pelo fuso do perfil. ‹ recua 7 dias a
  partir da segunda mostrada; › avança e, ao chegar na semana atual, volta a `null` (não passa dela).
  A consulta da semana atual fica sempre montada para o app saber o limite.
- `logic/week.ts`: datas `YYYY-MM-DD` com conta em UTC (horário de verão não muda o dia), "hoje" no
  fuso da resposta (`todayInTimeZone`, com o dia do aparelho como reserva), período (`1–7 dez`,
  `30 nov – 6 dez`), legenda (`Esta semana`, `Semana passada`, `Há 3 semanas`) e a saudação.
- `logic/summary.ts`: variação % do volume (semana anterior 0: sem porcentagem, "Sem volume na
  semana anterior"), treinos feitos × planejados e cardio × meta (meta 0 é "sem meta"; passar da
  meta enche a barra e a porcentagem continua).
- `logic/days.ts`: estado de cada dia (`done` com treino, mesmo fora do planejado; `planned`;
  `rest`), hoje, futuro, volume do dia (soma de `totalVolumeKg`) e as fichas de hoje
  (`plannedWorkoutIds` do dia × `weeklyWorkouts`).
- Cores: feito em `success` (feedback de treino), planejado com borda `primary`, planejado que já
  passou com a borda apagada, descanso neutro, hoje com fundo e borda azuis suaves. Na semana
  atual, a barra de hoje em `primary` e as outras neutras (`chartBarMuted`); em semana passada, todas
  em `primary`.
- "Treino de hoje" só aparece na semana atual e reusa o `WorkoutCard` da aba Treinos (Iniciar abre
  o treino ativo).
- `features/progress`: `api.ts` (progresso de um exercício e de todos), `queries.ts`
  (`useExercisesProgressQuery(period)`, `useExerciseProgressQuery(id, period)`, chave
  `['exerciseProgress', …]`; `useWorkoutSessionsQuery`, chave `['workoutSessions', 'list']`, cada
  página em `workout-sessions:page:<n>`). O `api_cache` do progresso é por período
  (`exercise-progress:<id>:<período>`), não por data, para não criar uma linha por dia.
- Períodos (`logic/periods.ts`): 4 semanas (28 dias contando hoje), 3 meses, 6 meses e 1 ano,
  terminando hoje no calendário do aparelho. Padrão: 3 meses.
- PR no gráfico (`logic/personalRecords.ts`): mesma regra da API (maior carga que a melhor
  anterior; com a mesma carga, mais repetições; a primeira vez não conta), aplicada aos pontos do
  período. Kg/lb (comparados em kg) e placas têm gráfico, melhor série e recordes separados; com os
  dois no período, a tela mostra um seletor. **É aproximação visual**: o primeiro ponto do período nunca é marcado e só se vê a melhor
  série do dia. O recorde oficial é o `isPersonalRecord` de cada série, mostrado no histórico de
  treinos.
- Histórico de treinos: nome da ficha pela lista com arquivadas (`workouts:list:all`) e nome do
  exercício pelo catálogo (`exercises:all`); as séries expandidas são agrupadas por exercício na
  ordem em que apareceram no treino, com os PRs em `amber`.
- Gráfico de peso: os registros já carregados no histórico, um por dia, em ordem cronológica; com
  menos de dois dias, o card explica em vez de desenhar.
- Gráficos medem a largura com `onLayout` e só desenham depois disso. A linha começa o eixo Y um
  pouco abaixo do menor valor (`utils/chart.ts`) e mostra no máximo ~6 rótulos no eixo X; com muitos
  pontos, rola e abre no mais recente.

## Testes

Prioridade, conforme o planejamento geral:

1. Timer de descanso (`restTimer.ts`).
2. Cálculo de volume e detecção local de PR no resumo.
3. Fila de sincronização (`pendingQueue.ts`), com o banco e o `fetch` substituídos por dublês.
4. Conversões de contrato (`daysOfWeek.ts`, `problemDetails.ts`, datas).
5. Componentes de formulário críticos (ficha de treino) com React Native Testing Library.

Pendência herdada: a skill `frontend:criar-testes` assume Vitest; aqui é Jest (`jest-expo`).

Os módulos nativos novos (`expo-notifications`, `expo-audio`, `expo-keep-awake`) são substituídos
por dublês nos testes de tela (`jest.mock` de `@/lib/notifications` e `expo-keep-awake`).

## Scripts

| Script | Comando |
|---|---|
| `start` | `expo start --dev-client` |
| `android` | `expo run:android` |
| `lint` | `expo lint` |
| `format` | `prettier --write .` |
| `typecheck` | `tsc --noEmit` |
| `test` | `jest` |

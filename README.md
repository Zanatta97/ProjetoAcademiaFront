# Fullset — App

App mobile de treino: o usuário cadastra fichas, registra série a série com timer de descanso e
acompanha o progresso por treino, exercício, semana e cardio.

**Fullset** é o nome do produto. Os repositórios e os identificadores técnicos (`slug`, `scheme` e
`android.package`) continuam como Projeto Academia.

Domínio, stack e convenções estão no
[`Planejamento.md`](https://github.com/Zanatta97/ProjetoAcademia/blob/main/Planejamento.md) do repo
pai.

## Stack

- React Native + Expo (TypeScript), development build (não Expo Go)
- Expo Router
- `expo-sqlite` como banco local
- `expo-notifications`, `expo-audio` e `expo-haptics` para o timer de descanso
- `lucide-react-native`
- Jest (`jest-expo`) + React Native Testing Library

## Distribuição

Build interno (APK) instalado manualmente no aparelho. Toda versão nova precisa da mesma chave de
assinatura e de um `versionCode` maior.

## Como rodar

### Pré-requisitos

- Node 24 (com npm)
- Android Studio atualizado, com Android SDK e um emulador ou aparelho com depuração USB
- JDK 17 ou superior (o que vem com o Android Studio serve)
- Variáveis de ambiente: `ANDROID_HOME` apontando para o Android SDK e `JAVA_HOME` para o JDK

### Primeira vez

```bash
npm install
cp .env.example .env        # no Windows: copy .env.example .env
```

Em `.env`, troque o IP de `EXPO_PUBLIC_API_URL` pelo IP do PC na rede local (o celular não enxerga
`localhost`). A API local roda em `http://<IP do PC>:5290`.

Gere e instale o development build (o app não roda no Expo Go):

```bash
npm run android
```

### Dia a dia

Com o development build instalado, basta subir o Metro:

```bash
npm start
```

Rode `npm run android` de novo só quando entrar uma biblioteca com código nativo ou mudar o
`app.config.ts`.

Se a pasta `android/` já existe, `npm run android` não refaz o prebuild. Depois de mudar o
`app.config.ts` ou trocar o som do aviso (`assets/sounds/rest_end.wav`), rode antes
`npx expo prebuild --platform android`.

### Scripts

| Script | O que faz |
|---|---|
| `npm start` | Sobe o Metro para o development build |
| `npm run android` | Gera e instala o development build (`expo run:android`) |
| `npm run lint` | ESLint (`expo lint`) |
| `npm run format` | Prettier em todo o projeto |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Jest |

### HTTP em desenvolvimento

O build de desenvolvimento libera tráfego `http` (`usesCleartextTraffic`) para falar com a API
local. O perfil é decidido no `app.config.ts`: `APP_VARIANT` quando definido; senão, o `NODE_ENV`
do Expo CLI (`npm run android` gera o perfil de desenvolvimento). Para o APK de produção, gere a
pasta nativa com `APP_VARIANT=production` (`npx expo prebuild --clean`), para não herdar a
liberação de `http`.

# TranscripIt

Expo / React Native app for reading YouTube captions. Paste a video link and get
a searchable transcript synced to playback, which you can copy, export, translate,
or listen to in the background.

It reads captions that **already exist** on YouTube — it does not record or
transcribe your own audio. All caption fetching goes through the sibling
[`transcript-api`](../transcript-api) service.

## Prerequisites

- **Node.js >= 18**
- The **`transcript-api` service running** — the app is non-functional without it.
  Start it first and note its address.
- For native builds: an **Expo account** (the EAS project is already linked).

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Then open the app in Expo Go, a development build, or a simulator.

### Pointing at the API

`EXPO_PUBLIC_API_URL` selects the API. If unset in development it defaults to
`http://10.0.2.2:3000/api/v1`, the Android emulator's loopback to your host.

| Target | Value |
|---|---|
| Android emulator | `http://10.0.2.2:3000/api/v1` |
| iOS simulator | `http://localhost:3000/api/v1` |
| Physical device | `http://<your-machine-LAN-IP>:3000/api/v1` |
| Production | `https://<your-api-host>/api/v1` |

A **release build with this unset throws at startup**, naming the variable. That
is deliberate: it previously pointed at a placeholder domain, so release builds
failed silently on every request.

`EXPO_PUBLIC_*` values are inlined into the JS bundle at build time and are
readable by anyone who inspects the app — never put secrets there.

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Build and run a local native build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm run build:web` | Static web export |

CI runs `typecheck` and `lint` on every push and pull request.

## Builds

EAS is configured in [`eas.json`](eas.json) with three profiles. Log in once:

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile preview --platform all
npx eas-cli@latest build --profile production --platform all
```

`development` and `preview` produce internally-distributable Android APKs and an
iOS simulator build, with the API URL preset to the emulator loopback — override
per build with `--env` or by editing the profile.

The `production` profile deliberately does **not** hardcode an API URL. Set
`EXPO_PUBLIC_API_URL` as an EAS environment variable for the production
environment before building, or the resulting build will fail fast at launch.

iOS builds additionally require an Apple Developer account.

## Project layout

The directory convention is inconsistent for historical reasons and worth knowing
up front:

- `app/` — Expo Router routes. Most are thin re-export shims into `src/screens/`.
  There are four routes: the two tabs, `/transcript`, and `+not-found`.
- `src/screens/` — the real screen implementations.
- `src/` and the top-level `components/`, `hooks/`, `stores/`, `utils/`,
  `constants/`, `types/` are **both live**, reachable via two tsconfig aliases:
  `@/*` maps to the repo root and `@src/*` to `src/`. Individual files import
  through both, sometimes in the same file.
- `src/context/AudioContext.tsx` — background playback state.
- `src/theme/` — the live design tokens. `tailwind.config.js` also defines a
  colour palette, but NativeWind is a half-finished migration and its content
  globs do not even cover `src/`, so treat `src/theme/tokens.ts` as the source
  of truth.

## State

Three coexisting mechanisms, split along historical rather than principled lines:
Zustand stores (`stores/useHistoryStore`, `stores/useSettingsStore`, each
persisting to AsyncStorage by hand), React context (`ThemeContext`,
`AudioContext`), and local `useState` in `useTranscript` / `useTranslation`.

Transcript text is **not** cached client-side, so navigating away from a
transcript and back refetches it.

## Known gaps

- No authentication or accounts; history is device-local and unencrypted.
- Connectivity is detected and surfaced, but there is no offline *support*:
  transcripts are not cached, so nothing is readable without a network.
- No transcript editing — the view is read-only.
- No share-extension or intent filter, so a link cannot be shared into the app
  from YouTube.
- No unit tests, no error reporting, and no analytics.
- The icon and splash art are generated placeholders, not final design.

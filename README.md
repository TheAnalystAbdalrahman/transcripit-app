<h1 align="center">TranscripIt</h1>

<p align="center">
  <b>Read any YouTube video at your own pace.</b><br>
  Paste a link, get a searchable transcript synced to the video, translate it, and take it with you.
</p>

<p align="center">
  <img src="https://github.com/TheAnalystAbdalrahman/transcripit-app/actions/workflows/ci.yml/badge.svg" alt="CI">
  <img src="https://img.shields.io/badge/version-1.0.0-informational" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/platform-Android%20%7C%20iOS%20%7C%20Web-blue" alt="Platforms: Android, iOS, Web">
  <img src="https://img.shields.io/badge/Expo%20SDK-54-000020?logo=expo" alt="Expo SDK 54">
  <img src="https://img.shields.io/badge/React%20Native-0.81-61DAFB?logo=react&logoColor=black" alt="React Native 0.81">
</p>

---

## What it does

TranscripIt turns a YouTube video into text you can actually work with. It reads the captions that
**already exist** on YouTube; it does not record or transcribe your own audio.

| | Feature |
| :-- | :-- |
| ▶️ | **Synced reading:** the transcript scrolls with the embedded player and highlights the current line. Tap any line to jump the video there. |
| 🔎 | **Search:** find any word in the transcript instantly. |
| 🌍 | **Translate:** translate the whole transcript into another language, with right-to-left layout for Arabic, Hebrew and similar scripts. |
| 🗣️ | **Caption language:** pick from the caption languages the video actually has. |
| 📤 | **Export and share:** copy the text, or export it as **TXT**, **SRT** subtitles or a formatted **PDF**. |
| 🕘 | **Recent videos:** your last 10 videos are kept on the device for quick return. |
| 👤 | **Optional accounts:** email sign-up, sign-in and password reset. Without an account, everything above still works anonymously. |
| 🌓 | **Light and dark themes**, haptic feedback and an offline banner when the connection drops. |

## How it works

```text
┌──────────────┐   HTTPS    ┌──────────────────┐        ┌──────────────────────┐
│ TranscripIt  │ ─────────▶ │  transcripit-api │ ─────▶ │ YouTube captions     │
│ (this app)   │            │                  │ ─────▶ │ LibreTranslate       │
└──────┬───────┘            └──────────────────┘        └──────────────────────┘
       │ optional
       ▼
┌──────────────┐
│ Supabase Auth│
└──────────────┘
```

All caption fetching and translation go through the companion **transcripit-api** service. The app
is not functional without it. Supabase is optional and only used for accounts.

## Tech stack

| Layer | Tools |
| :-- | :-- |
| App | Expo SDK 54 · React Native 0.81 (New Architecture) · React 19 · TypeScript |
| Navigation | Expo Router |
| State | Zustand · React context |
| UI | Reanimated 4 · FlashList 2 · Lucide icons · Inter, Space Grotesk and JetBrains Mono |
| Video | react-native-youtube-iframe |
| Export | expo-print (PDF) · expo-sharing · expo-file-system |
| Accounts | Supabase Auth · expo-secure-store for the session |
| Quality | ESLint · `tsc` · GitHub Actions CI |

## Getting started

### Prerequisites

- **Node.js 20** (the version CI uses)
- The **transcripit-api service running**. Start it first and note its address.
- For native builds: an **Expo account**. iOS builds also need an Apple Developer account.

### Run it

```bash
npm install
cp .env.example .env
npm run dev
```

Then open the app in a development build, a simulator or Expo Go.

### Configuration

| Variable | Required | Purpose |
| :-- | :-- | :-- |
| `EXPO_PUBLIC_API_URL` | Yes, for release builds | Base URL of transcripit-api, including `/api/v1`. |
| `EXPO_PUBLIC_SUPABASE_URL` | No | Enables accounts. Leave unset to hide them. |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | No | Supabase anon key. Never the service-role key. |

If `EXPO_PUBLIC_API_URL` is unset in development, the app uses `http://10.0.2.2:3000/api/v1`, the
Android emulator's loopback to your machine.

| Target | `EXPO_PUBLIC_API_URL` |
| :-- | :-- |
| Android emulator | `http://10.0.2.2:3000/api/v1` |
| iOS simulator | `http://localhost:3000/api/v1` |
| Physical device | `http://<your-machine-LAN-IP>:3000/api/v1` |
| Production | `https://<your-api-host>/api/v1` |

A **release build with the API URL unset fails at startup** and names the missing variable, rather
than silently sending requests nowhere.

> `EXPO_PUBLIC_*` values are baked into the app bundle and readable by anyone who inspects it.
> Never put secrets in them.

## Scripts

| Script | Purpose |
| :-- | :-- |
| `npm run dev` | Start the Metro dev server (Expo telemetry off) |
| `npm run android` / `npm run ios` | Build and run a local native build |
| `npm run build:web` | Static web export |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `expo lint` |
| `npm test` | Jest unit tests (`jest-expo`) for the pure logic: time formatting, URL parsing, export, error copy, secure storage |
| `npm run verify:auth` | Check the Supabase auth setup |

CI checks Expo package versions and runs `typecheck`, `lint`, `test` and the web export on every push to `main` and on every pull request.

## Builds

EAS is configured in [`eas.json`](eas.json) with three profiles:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
npx eas-cli@latest build --profile preview --platform all
npx eas-cli@latest build --profile production --platform all
```

- `development` and `preview` produce internally distributable Android APKs and an iOS simulator
  build, with the API URL preset to the emulator loopback.
- `production` deliberately sets **no** API URL. Set `EXPO_PUBLIC_API_URL` as an EAS environment
  variable for production first, or the build fails fast at launch.

## Project layout

```text
app/            Expo Router routes: two tabs, /transcript, auth screens, +not-found
src/screens/    The real screen implementations (routes re-export these)
src/components/ Player, search bar, language pickers, skeletons; ui/ holds the shared UI kit
src/hooks/      Transcript, translation, playback sync, history, clipboard, network status
src/stores/     Zustand stores for history and settings
src/services/   API base URL, Supabase client, secure storage
src/theme/      Design tokens and theming (single styling source of truth)
src/utils/      Export (TXT, SRT, PDF), YouTube URL parsing, time formatting
src/constants/  Build-time config and language lists
src/types/      Shared TypeScript types
docs/           Product, architecture, security and design briefs
```

All app code lives under `src/` and is imported through one alias, `@/*` → `src/*`. Unit tests sit
in `__tests__/` folders next to the code they cover.

## Roadmap

Known gaps, roughly in priority order:

- **Saved library:** transcripts are not cached or saved yet, so leaving a transcript and coming
  back fetches it again, and nothing is readable offline.
- **Share from YouTube:** there is no share target yet, so links have to be pasted.
- **History sync:** recent videos stay on the device only, even when signed in.
- **Tests and monitoring:** unit tests cover pure logic only; there are no component tests, error reporting or analytics yet.
- **Final artwork:** the icon and splash are placeholders.

Product, business and design thinking behind these lives in [`docs/`](docs/README.md).

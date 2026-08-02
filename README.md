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

## Patched dependencies

`patches/react-native-track-player+4.1.2.patch`, applied automatically by
`patch-package` via the `postinstall` script (so it also runs on EAS).

track-player 4.1.2 calls `Arguments.fromBundle(track.originalItem)` in two places
in `MusicModule.kt`. `originalItem` is `Bundle?` while `fromBundle` takes a
non-null `Bundle`, so Kotlin rejects it and the Android build fails at
`:react-native-track-player:compileReleaseKotlin`. The patch makes both call
sites null-safe, resolving `null` for a track with no original item — which is
what the surrounding branches already do for a missing track.

Note this is **not** a New Architecture problem, despite the
`Unsupported on New Architecture` warning that `expo-doctor` reports for this
package. The same two errors occur with the old architecture; it is purely a
Kotlin nullability mismatch against React Native 0.81's `Arguments` signature.

## React Native architecture: pinned to the old one

`app.json` sets `newArchEnabled: false`, and several dependencies are
deliberately held below the versions Expo SDK 54 would otherwise install. **Do
not "upgrade" these without reading this section** — they are a single coupled
set, not independent drift.

The root cause is `react-native-track-player@4.1.2`, which powers background
audio. Stable track-player does not support the New Architecture (only
`5.0.0-alpha0` does), and under it the Android build fails compiling
`MusicModule.kt`. Disabling the New Architecture fixes that, but three other
packages are New-Architecture-only, so each had to come down with it:

| Package | Pinned to | SDK 54 default | Why |
|---|---|---|---|
| `react-native-reanimated` | `~3.19.5` | `~4.1.1` | 4.x is New-Architecture-only. All 13 APIs this app uses exist in 3.x, so no code changed. |
| `@shopify/flash-list` | `^1.8.3` | `2.0.2` | v2 "will not run on old architecture". v1 needs `estimatedItemSize` and has no `FlashListRef` type. |
| `react-native-worklets` | removed | `0.5.1` | Reanimated 4 only; 3.x bundles its own. |
| `nativewind` / `tailwindcss` | removed | — | `react-native-css-interop` unconditionally injects `react-native-worklets/plugin`, so it hard-requires Reanimated 4. |

NativeWind was already a half-finished migration — only three files still used
`className`, and `tailwind.config.js` did not even scan `src/`. Those three were
converted to `StyleSheet` with theme tokens, so `src/theme/tokens.ts` is now the
single styling source of truth.

`babel.config.js` therefore uses `react-native-reanimated/plugin`, not
`react-native-worklets/plugin`. `babel-preset-expo` is an explicit devDependency
because the config names it directly and npm does not always hoist it.

`package.json` records the intentional pins so `expo-doctor` stays green and
useful: `expo.install.exclude` for the two downgrades, and
`expo.doctor.reactNativeDirectoryCheck.exclude` for track-player's
New-Architecture warning, which is moot here.

**To adopt the New Architecture later**, replace `react-native-track-player`
first (with `expo-audio`, or track-player 5.x once stable), then reverse the
table above.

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

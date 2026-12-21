# Project context: EarGuard

Last updated: 2026-12-20

## Business context

- Solo student project for the Mobile Applications course at UCLL (2026–2027), lecturer Niels Jacobs. Use case 7 from the course list: an app to prevent hearing damage at festivals.
- Target users: festival and concert goers (mostly 16–35) who don't know how loud it is or how long they can stay near the stage without earplugs.
- The student is graded on the code and on a theoretical exam, so every change must be small enough to understand and explain.

### Stages and deadlines

| Date | Deliverable | Status |
|---|---|---|
| 10.11.26 | PWA: GitHub repo link | Done, live on Vercel (`pwa` branch) |
| 31.12.26 | Native app: GitHub URL + Android `.apk` | Built; `.apk` in GitHub Release `v1.0.0`; link to submit: the `native` branch |
| 06.01.27 | Theoretical exam | |

The course asks for iOS and Android; the lecturer confirmed one platform is enough. **Android only**, delivered as an installable `.apk`.

## Functional context

What the app does today (PWA, see `README.md`):

- Login and sign-up (email + password, no email verification), session remembered across restarts.
- Live sound meter from the microphone, updated about 4× per second, with a demo mode (fixed festival spots) as fallback when the microphone is unavailable.
- Sound level classification with plain-language advice and the safe listening time for the current level.
- Exposure tracking: a live measurement becomes a session (start, duration, average dB, peak dB, % of daily dose), saved to the user's account when measuring stops. Sessions under 10 s are not saved. Without a connection the session waits on the phone and uploads later (`offline-sessions`, ADR007).
- History tab: the user's sessions, newest first, with delete (after confirmation).
- Learn tab: static hearing-protection tips, bundled in the app.
- Daily dose: the Meter tab shows the total of the last 24 hours (earlier sessions + running measurement); the break reminder uses it (`daily-dose`).
- Profile & settings tab: change the display name (saved on the account), warning switches for phone notifications and vibration (saved on the device, Android only), log out.

Scope for the native stage (due 31.12.26), decided by the student:

Must have:
- Microphone measuring on Android.
- Measuring in the background (screen off).
- Notifications: put earplugs in at dangerous levels, take a break when the daily dose is used up.

Nice to have, if time allows:
- Saving sessions offline and syncing later.
- Total dose per day across sessions.

Also required by the final assignment: a settings screen to change settings and profile (`settings-profile`).

Out of scope for now: earplug mode (attenuation), per-device calibration, grouping sessions per festival, haptic warnings.

### Domain terms

| Term | Meaning |
|---|---|
| Sound level | `quiet` < 70 dB, `moderate` < 85, `loud` < 100, `dangerous` ≥ 100 |
| Safe listening time | NIOSH guideline: 85 dB is safe for 8 h, every +3 dB halves it; no limit below 85 dB |
| Daily dose | Share of the daily safe exposure used up; 100% = the full day's allowance |
| Measurement session | One live measurement from start to stop, stored as a summary (not individual readings) |
| Average dB | Energy average (Leq) over the session, not an arithmetic mean |
| Demo reading | A fixed example level (chill zone 68, bar 88, mid crowd 97, front stage 106) |

dB values are estimates: phone microphones aren't calibrated. The UI says so.

## Technical context

### Stack

- Expo SDK 58, React 19, React Native 0.88 (new architecture), React Native Web 0.21, TypeScript 6 (strict). Upgraded from SDK 52 in `android-baseline` (ADR001).
- Expo Router (file-based routes, typed routes; each tab screen must be declared in its layout), Zustand 5 for state.
- Supabase (`@supabase/supabase-js` 2): Postgres, Auth, Row Level Security. Session stored with AsyncStorage.
- Inter font (3 weights) via `@expo-google-fonts/inter`, icons via `@expo/vector-icons` (Ionicons).
- Cypress 16 (E2E, web), Storybook 10 (primitives).
- Hosting: Vercel (web). CI: GitHub Actions. EAS config present (`eas.json`), not used yet.

Expo packages must be installed with `npx expo install <pkg>` so versions match the installed SDK; mismatched versions broke the production web build once.

### Structure and layering

```
app/              routes only: login, register, (app)/ tabs: index (Meter), history, learn, profile
src/components/   components; primitives/ = boilerplate base components
src/state/        Zustand stores: auth, meter, sessions, tips
src/services/     all I/O: supabase client, auth, sessions, microphone, demo data, tips
src/types/        shared types (incl. hand-written Supabase Database type)
src/utils/        pure logic: exposure/dose maths, formatting
src/theme/        design tokens: colours, spacing, radius, typography
supabase/         SQL migrations
cypress/e2e/      E2E tests (web)
tests/            Jest tests (rules, Android code)
```

Data flow: page → store → service → Supabase / device. Components only receive props.

- Platform-specific services use file suffixes: `microphoneService.web.ts` (Web Audio API) and `microphoneService.ts` (Android, `expo-audio`, also measures in the background, see ADR003). Both export the same functions and types (`StartListeningResult`).
- Exposure maths are pure functions in `src/utils/exposure.ts` (`startTally`, `addReading`, `summariseTally`).
- The meter store keeps the running tally; on stop it hands the summary to the sessions store, which saves it through `sessionService`.

### Codebase rules (lecturer)

- Keep the boilerplate folder structure; add folders, don't rename or remove.
- Pages are built from components; no raw markup blocks in `app/`. Pages only do layout (flex); spacing via Stack/Row props.
- Styling with `StyleSheet.create()` inside components; looks chosen via props/variants. One font family, colours from theme tokens. No float, grid or `position: fixed`.
- TypeScript strict; no `null` (use `undefined`), no `as` without an explanatory comment, no `never`.
- All state in `src/state/`; page-local `useState` only for purely local UI. Cache fetched data in stores.
- No API or device calls in components or pages; everything through `src/services/`. Services handle errors and offline behaviour. No browser-only APIs (`localStorage`, `window.location`, `alert`) in shared code.
- Every interactive or asserted element has a `testID`; tests select only by test id.
- UX: tab bar at the bottom (thumb zone), touch targets ≥ 48, never colour as the only signal, design loading/empty/error states, confirm destructive actions.

### Data and security

- Supabase project in Europe. Table `measurement_sessions` (see `supabase/migrations/`), RLS: authenticated users can select/insert/delete only their own rows; `anon` has no access.
- Auth: email/password, "Confirm email" off. Public demo account `demo@earguard.app` / `festival123` (must keep working: README, login screen, tests and keep-alive job use it).
- Config via `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` (publishable key, public by design). Local `.env` (git-ignored, template in `.env.example`); also set in Vercel and as GitHub Actions variables.
- Never commit the Supabase secret key or database password.

### Build, run, test

| Command | Purpose |
|---|---|
| `npm run web` | Dev server (also regenerates typed routes in `.expo/types`) |
| `npm run tunnel` | Dev server reachable from a phone (Eduroam blocks LAN) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Jest: rules and Android code |
| `npm run build:web` / `npm run serve:web` | Production web build / serve on 127.0.0.1:8081 |
| `npm run cypress:run` | E2E tests against the served app |

- CI (`.github/workflows/ci.yml`): typecheck, Jest, web build, Cypress on every push.
- `keep-supabase-awake.yml`: scheduled login + query every 3 days (free Supabase projects pause after a week).
- 33 Cypress tests cover all tabs, login, sign-up, live meter (simulated microphone), saving sessions, history and profile & settings (Supabase requests that change data are answered by the tests). They run on the web build only. Jest (`npm test`, `tests/`) covers the rules and the Android services, with the device itself replaced (ADR005).
- Development machine: Windows. Real-device validation on an Android phone.

### Known gaps for the native stage

- `exposure-notifications` and the warning switches of `settings-profile` are built and tested automatically, but not yet seen on a phone.
- Live values stay below 100 dB, so the gauge never really reaches "Dangerous" and the dose is too low at very high levels (R-003).
- No automated test runs on a real Android device.

## Decisions

- Requirement intake: no Jira or Confluence; requirements come from the course material and the student, written into `.adf/work-items/{id}/`.
- `.apk` build: EAS cloud build (`eas build -p android --profile preview` with `buildType: apk`). No local Android SDK or Gradle setup needed on the Windows machine. Development builds (`--profile development`) are used for testing native modules on the phone, because Expo Go can't run background audio.
- Scope for 31.12.26: see Functional context (3 must-haves, 2 nice-to-haves).
- Expo SDK: upgrade from 52 to the current SDK before native work (ADR001, `.adf/architecture/`).
- Work item order: `android-baseline` (app runs on Android from an `.apk`), then `native-microphone`, `background-measuring`, `exposure-notifications`, `settings-profile`, then the nice-to-haves. README update (native feature and how to test it) after all work items.
- The web PWA keeps working alongside the native app (same codebase, still deployed from `pwa`). Native-only features need a web fallback or a graceful "not available in the browser" state.

## Open questions

- None at the moment.

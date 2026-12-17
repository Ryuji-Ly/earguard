# Development summary: android-baseline

## Story_001: The PWA keeps working on the current Expo SDK

Date: 2026-12-07. Status: done. Verified locally, then by the student after the push: CI green, Vercel preview of `native` works (all tabs, live mic on the phone).

### What changed and why

| File | Change | Why |
|---|---|---|
| `package.json`, `package-lock.json` | Expo 52 → 58.1 and all Expo packages aligned (`npx expo install expo@~58 --fix`): React 19.3, React Native 0.88, React Native Web 0.21, Expo Router 58, AsyncStorage 2.2. `@types/react` 19.3, TypeScript 6.0 (dev). Cypress 13 → 16. `@babel/preset-flow` and `@babel/preset-react` added as dev dependencies. | ADR001. TypeScript 6 is the version SDK 58 expects. Cypress 13 can't load its config with TypeScript 6. The two Babel presets are used directly by `.storybook/main.ts` and used to be installed indirectly by SDK 52. Lock file regenerated from scratch (the old one blocked the React 19 peer versions). |
| `app.json` | Removed `newArchEnabled`. | No longer a valid option: the new architecture is always on (expo-doctor schema check). |
| `app/+html.tsx` | Places `headNodes` / `bodyNodes` from `useServerDocumentContext()`. | Expo Router no longer injects the app's scripts into a custom HTML document; without this the web page never became interactive. |
| `app/(app)/_layout.tsx` | Declares the tab screens (`index`, `history`, `learn`, `profile`, `details/[id]`). | Expo Router now only shows declared screens; undeclared ones rendered an empty page after login. |
| `.storybook/main.ts` | `.web.*` file extensions first, `__DEV__` define, alias for `node:async_hooks`. | Newer Expo packages need the web variants of their files, read `__DEV__`, and import a Node-only module on a server-only code path. |
| `.storybook/stubs/asyncHooks.ts` | New: no-op `AsyncLocalStorage`. | Lets Vite bundle expo-font's server-only import; never called in the browser. |
| `README.md`, `.adf/project-context.md` | SDK and tool versions. | Docs match the code. |

No app behaviour changed. No source code in `src/` changed.

### Verification (local, Windows)

| Check | Result |
|---|---|
| `npx expo install --check` | Dependencies up to date |
| `npx expo-doctor` | 19/20; the remaining warning is the `storybook` script name (see debt) |
| `npm run typecheck` | Pass |
| `npm run build:web` | Pass, 14 static routes |
| `npm run cypress:run` (production build) | 22/22 pass |
| `npm run build-storybook` | Pass; all 52 stories render without errors (checked in the browser) |
| Dev server (`npx expo start --web`) | Login, redirect and Meter screen work; no warnings in the console |

Still to do by the student (acceptance criteria that need a push):
1. Push the `native` branch: CI green.
2. Open the Vercel preview URL of the branch: log in with the demo account, check Meter, History, Learn, Profile.
3. On the phone, in the preview: "Measure live" still works with the real microphone (Cypress fakes the mic).

### Assumptions (technical, low risk)

- `details/[id]` (boilerplate example route) stays declared so it stays reachable as before; it has no tab.

### Known debt

- expo-doctor flags the `storybook` npm script because it has the same name as the Storybook binary. It comes from the lecturer's boilerplate and `npm run storybook` is the documented command, so it stays. Harmless: npm runs the script.
- `npm audit` reports vulnerabilities in dev/transitive dependencies (as before the upgrade). Not addressed in this story.

## Story_002: Use EarGuard on an Android phone

Date: 2026-12-07. Status: done. Checked by the student on their Android phone in Expo Go (dev server with `npx expo start --tunnel --go`).

### What changed and why

| File | Change | Why |
|---|---|---|
| `src/components/primitives/Screen.tsx` | Scrollable screens wrapped in a `KeyboardAvoidingView` (`behavior="padding"`); `keyboardShouldPersistTaps="handled"` on the scroll view. | On sign-up the keyboard covered the password field: since SDK 58 Android apps draw edge-to-edge and the window no longer shrinks for the keyboard. Fixed in the primitive so every screen with inputs gets it. The tap setting makes a button press work on the first tap while the keyboard is open. |

No other code changes were needed: everything else worked on Android as it was.

### Verification

Manual checklist on the phone (acceptance criteria of Story_002):

| Check | Result |
|---|---|
| Login screen on fresh start, consistent font | Pass |
| Demo login → Meter, tab bar reaches all four tabs | Pass |
| Fully closing and reopening keeps the login | Pass (Expo Go reopens from recent apps; the installed `.apk` will open normally) |
| Sign up with a new email logs in directly | Pass |
| Delete a session after confirming; stays gone after pull-to-refresh | Pass |
| Flight mode: History shows "Couldn't load your history" after the retries | Pass (same as the PWA) |
| "Measure live" shows "not supported", stays in demo mode | Pass |
| Logout returns to login | Pass |
| Keyboard doesn't cover fields (login, sign-up) | Fail → fixed in `Screen` → Pass |
| Larger OS font size | Pass for a few steps above default |

Web: typecheck, web build and the 22 Cypress tests pass after the change.

Offline login was not tested on the phone separately; it uses the same error mapping as on the web.

### Known limits

- At Android's largest font size the layout gets cramped. Not addressed: a few steps above default work fine, which is what the story asks for.

## Story_003: Install EarGuard from an `.apk`

Date: 2026-12-17. Status: done. Checked by the student on their Android phone with the installed `.apk`, no laptop or dev server.

### What changed and why

| File / place | Change | Why |
|---|---|---|
| `app.json` | `android.package: com.ryujily.earguard`; `extra.eas.projectId` and `owner` added by `eas init`. | BR-APP-001. The package name identifies the app on the phone and can't change later without it becoming a different app. The project ID links the repo to the EAS project. |
| `eas.json` | `preview` profile: `android.buildType: apk`, `environment: preview`; iOS simulator option removed; `cli.appVersionSource: local`. | INT-APP-001. EAS builds an `.aab` (Play Store format) by default; an `.apk` can be installed directly. iOS is out of scope. The version stays in `app.json` (1.0.0). |
| EAS project `@ryujily/earguard` | Environment variables `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` (plain text) for `preview` and `development`. | `.env` is git-ignored, so the cloud build can't read it. Both values are public (publishable key, protected by RLS); no secret was uploaded. |
| EAS credentials | Android keystore generated and stored by Expo. | Android only installs signed apps; updates must be signed with the same key. |
| `README.md` | Section on building and installing the `.apk`. | Story deliverable. |

`eas init` also rewrote `app.json` with LF line endings and a generated `extra.router` block. Both were undone so the diff only contains the additions above.

No app code changed.

### Verification

- EAS build `0a144e90-6d1e-42e9-aefc-e51cfb5fa618`: profile `preview`, version 1.0.0, version code 1, status finished, `.apk` artifact.
- Installed on the phone from the build link. Login, History and the rest of the Story_002 checklist work without the laptop.
- App info on the phone shows version 1.0.0. The phone's App info screen doesn't show package names, so the package was checked in the build metadata (`eas build:view`): `appIdentifier: com.ryujily.earguard`.
- Uninstall and reinstall: login is required again.
- Web: typecheck and web build pass (only config files changed).

### Notes

- The `.apk` from this build was built from the working tree, before these changes were committed. The next build will match a commit.
- Handing the `.apk` to the lecturer (GitHub release) and release notes come with the final delivery (out of scope here).

# Development summary: android-baseline

## Story_001: The PWA keeps working on the current Expo SDK

Date: 2026-12-07. Status: implemented and verified locally; CI, Vercel preview and the manual phone check are pending (need a push).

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

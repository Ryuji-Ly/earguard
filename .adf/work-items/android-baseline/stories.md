# Stories: android-baseline

Delivery context: MVP of the native stage (deliverable 31.12.26). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 3, [ADR001](../../architecture/ADR001-upgrade-expo-sdk.md).

## Epic: EarGuard on Android

**Purpose:** the existing EarGuard app runs on an Android phone, installed from an `.apk`, with the same behaviour as the PWA.

**Scope:** SDK upgrade (ADR001), existing features working on Android, Android app identity and `.apk` build. No new features; the live meter stays the existing "not supported" fallback on Android (DEC-002).

**Source requirements:** CAP-APP-001, BR-APP-001..003, AF-APP-001/002, INT-APP-001, NFR-COMP-001/002, NFR-PERF-003.

---

### Story_001: The PWA keeps working on the current Expo SDK

- **Epic:** EarGuard on Android
- **Delivery context:** MVP
- **Layer tags:** Integration (dependencies), Front-End
- **Dependencies:** None

**Description**
As a festival visitor using the PWA,
I want EarGuard to keep working exactly as before after the codebase moves to the current Expo SDK,
so that the native work doesn't break the version that's already live.

**Deliverables**
- The app runs on the current Expo SDK (58) with matching package versions (ADR001).
- Code changed only where the upgrade requires it; no behaviour changes.
- Storybook and the Cypress setup still run.
- Docs that name the SDK version (`README.md`, `.adf/project-context.md`) updated.

**Business rules**
- No behaviour changes (NFR-COMP-001).
- Expo packages installed with `npx expo install` (project context).

**Acceptance criteria**
- Given the upgraded codebase, when typecheck and the web build run, then both succeed without errors.
- Given the web build, when the 22 Cypress tests run, then all pass.
- Given a push, when CI runs, then it is green, and the Vercel preview deploy works.
- Given the deployed preview, when the demo user logs in, then Meter (including the live meter in the browser), History, Learn and Profile work as before.

**Test scenarios**
- Happy: full Cypress suite on the production web build.
- Manual: live microphone in the browser on the phone (not covered by Cypress, which fakes the mic).
- Manual: Storybook starts and shows the primitives.

**Regression suite:** existing suite; no new tests.
**Traceability:** ADR001, NFR-COMP-001, DEC-003.
**Demo scope:** the web app after the upgrade, unchanged; CI green.
**Business value:** a safe base for all native work, without risking the graded PWA.
**Out of scope:** any Android-specific change (Story_002, Story_003).

---

### Story_002: Use EarGuard on an Android phone

- **Epic:** EarGuard on Android
- **Delivery context:** MVP
- **Layer tags:** Front-End, Security (session storage)
- **Dependencies:** Story_001

**Description**
As a festival visitor with an Android phone,
I want to log in and use all existing EarGuard screens on my phone,
so that I can check sound levels, my history and tips in the app instead of the browser.

**Deliverables**
- All existing screens work on Android in development (Expo Go): login, sign-up, Meter in demo mode, History (list, delete with confirmation), Learn, Profile, logout.
- Anything that only worked on the web (fonts, storage, layout, safe areas, keyboard) fixed in services or components, not with platform checks in pages.
- The live meter on Android shows the existing "not supported" message and stays in demo mode (AF-APP-002).

**Business rules**
- BR-APP-003: the login is remembered across app restarts.
- Same validation, messages and states (loading, empty, error, offline) as the PWA.

**Acceptance criteria**
- Given a fresh start, when the app opens, then the login screen is shown in the Inter font, readable, within 3 seconds (NFR-PERF-003).
- Given the demo account, when the user logs in, then the Meter tab is shown, and the tab bar reaches Meter, History, Learn and Profile.
- Given a logged-in user, when the app is closed fully and reopened, then the user is still logged in.
- Given a new email, when the user signs up, then they are logged in directly (no verification).
- Given saved sessions, when the user opens History and deletes one after confirming, then it disappears and stays gone after pull-to-refresh.
- Given flight mode, when the user logs in or opens History, then the same offline messages as the PWA are shown (AF-APP-001).
- Given the user presses start on the live meter, then the "not supported" message is shown and demo mode stays active (AF-APP-002).
- Given the user logs out, then the login screen is shown and reopening the app stays on login.
- The web build and Cypress suite stay green.

**Test scenarios**
- Manual on the phone (written as a checklist in the test report): every criterion above, including the keyboard not covering input fields and large OS font size still being readable.
- Regression: Cypress suite on web.

**Regression suite:** yes, as a manual Android checklist reused in later work items (Cypress can't run native).
**Traceability:** CAP-APP-001 (flow steps 3–6), BR-APP-003, AF-APP-001, AF-APP-002, NFR-PERF-003.
**Demo scope:** the app on the phone through Expo Go: login, all tabs, restart keeps the login.
**Business value:** first proof that the one codebase really works as a native app.
**Out of scope:** installing without a laptop, app name/icon/package (Story_003); live microphone (`native-microphone`).

---

### Story_003: Install EarGuard from an `.apk`

- **Epic:** EarGuard on Android
- **Delivery context:** MVP
- **Layer tags:** Integration (EAS build)
- **Dependencies:** Story_002

**Description**
As a festival visitor (and as the lecturer grading the app),
I want to install EarGuard from an `.apk` file and use it without a laptop or development server,
so that it works like any other app on my phone.

**Deliverables**
- Android identity: package `com.ryujily.earguard` (BR-APP-001), name "EarGuard" and the existing icon (BR-APP-002), version `1.0.0`.
- EAS `preview` profile that produces an `.apk` (INT-APP-001); iOS options removed from `eas.json`.
- One `.apk` built with EAS and installed on the student's phone.
- `README.md`: short section on how to build and install the `.apk`.

**Business rules**
- BR-APP-001: package name `com.ryujily.earguard`, fixed from now on.
- BR-APP-002: name "EarGuard", existing icon.
- Only the public Supabase URL and publishable key end up in the `.apk` (analysis section 5).

**Acceptance criteria**
- Given the codebase, when the EAS `preview` build runs, then it produces a downloadable `.apk`.
- Given the `.apk`, when it is installed on the phone, then "EarGuard" with the EarGuard icon appears in the app drawer.
- Given the installed app with the laptop off, when the user opens it, then everything from Story_002's acceptance criteria works.
- Given Android's app info screen, then the package is `com.ryujily.earguard` and the version is `1.0.0`.
- The web build and Cypress suite stay green.

**Test scenarios**
- Manual on the phone: install, Story_002 checklist without laptop, uninstall/reinstall (login required again).
- Negative: installing over the Expo Go version isn't relevant (different app); no test.

**Regression suite:** yes, the install step joins the manual Android checklist.
**Traceability:** CAP-APP-001 (steps 1–2), BR-APP-001, BR-APP-002, INT-APP-001, NFR-COMP-002, OQ-001.
**Demo scope:** the `.apk` installed on the phone, opened from the app drawer, used without laptop.
**Business value:** a hand-in-ready deliverable exists from now on.
**Out of scope:** handing the `.apk` to the lecturer (GitHub release etc.), versioning and release notes (with the final delivery), development build profile (`native-microphone`).

---

## Execution order

Story_001 → Story_002 → Story_003. Each depends on the previous one; no parallel work.

## Open questions

None.

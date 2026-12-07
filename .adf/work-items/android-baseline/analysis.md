# Analysis: android-baseline

Status: complete, all open questions resolved. Created 2026-12-07, split off from `native-microphone` (DEC-003 there).

## 1. Purpose & Scope

Naming conventions: as in `.adf/templates/analysis_template_v1.0.md`. Area code: `APP` (the app on Android). Identifiers CAP-APP-001, BR-APP-001..003 and INT-APP-001 come from `native-microphone` and keep their ids.

### 1.1 Purpose

EarGuard only exists as a PWA. This work item turns the same codebase into an Android app that is built as an `.apk`, installs on a phone and offers everything the PWA offers today. No new features: the goal is the app up and running on Android first; native features (microphone, background, notifications) come in later work items.

### 1.2 Business Objective

The course deliverable is an Android `.apk`. Having a working, installable app early means every later feature can be tested on the real phone, and there is always something to hand in.

### 1.3 In Scope

- The app builds as an `.apk` and installs on the student's Android phone.
- All existing screens work on Android: login, sign-up, Meter (demo mode), History, Learn, Profile.
- Login is remembered across app restarts.
- App name, icon and package name for Android.
- The technical upgrade of the codebase to the current Expo SDK (ADR001), because all later native work depends on it.
- The web PWA keeps working after these changes.

### 1.4 Out of Scope

- Live microphone measuring on Android (`native-microphone`). On Android the Meter keeps its existing fallback: the live meter reports that it isn't available and demo mode is used.
- Background measuring, notifications, offline sync, daily dose.
- iOS, Google Play Store.
- How the final `.apk` is handed to the lecturer (later, with the final delivery).
- Design changes.

### 1.5 Actors & Stakeholders

| Actor / Stakeholder | Description |
| --- | --- |
| `USER` | Festival visitor using EarGuard on an Android phone. |
| Student (developer) | Builds, installs and checks the app on a real Android phone. |
| Lecturer | Will install the final `.apk` and log in with the demo account. |

### 1.6 Assumptions

- The PWA behaviour (`README.md`, `.adf/project-context.md`) is the reference behaviour on Android.
- A free Expo account is enough for the EAS builds this work item needs.

### 1.7 Constraints

- Android only; deliverable is an `.apk` built with EAS (project context, Decisions).
- Upgrade to the current Expo SDK (ADR001, accepted).
- Same codebase; the web build and its 22 Cypress tests stay green (project context, Decisions).
- Boilerplate folder structure stays; lecturer codebase rules apply.
- Expo packages installed with `npx expo install`.

### 1.8 Dependencies

- Expo account (created, `native-microphone` OQ-005); `eas-cli` login on the laptop.
- An Android phone for checking (the student's own).
- Supabase project active (keep-alive job in place).
- `native-microphone` follows this work item.

### 1.9 Source Material

- `.adf/project-context.md`, `README.md`
- `.adf/work-items/native-microphone/analysis.md` (origin of CAP-APP-001)
- `.adf/architecture/ADR001-upgrade-expo-sdk.md`
- `app.json`, `eas.json`, `package.json`

## 2. Domain Model

No changes. Existing `User` and `MeasurementSession` are used as on the web.

## 3. Functional Capabilities

### 3.1 `InstallAppOnAndroid` (CAP-APP-001)

#### Objective

The student and the lecturer can install EarGuard on an Android phone from an `.apk` file and use all existing features.

#### Capability Trigger

Someone installs the `.apk` and opens the app.

#### Actors

`USER`, student, lecturer.

#### Authorization

| Role / Actor | Allowed | Conditions |
| --- | ---: | --- |
| Anyone with the `.apk` | Yes | Installing apps from outside the Play Store must be allowed on the phone. |

#### Preconditions

- An `.apk` built from the codebase.

#### Functional Flow

1. The user installs the `.apk` (outside the Play Store).
2. The app appears as "EarGuard" with the EarGuard icon.
3. On first open the login screen is shown; the demo account and sign-up work.
4. After login: Meter (demo mode), History, Learn and Profile work as in the PWA, including saving and deleting sessions where the PWA allows it.
5. After closing and reopening the app, the user is still logged in.
6. Logging out returns to the login screen.

#### Alternative Flows

```text
AF-APP-001 — No internet
Login, sign-up and History show the same offline messages as the PWA.

AF-APP-002 — Live meter pressed on Android
The meter stays in demo mode and shows the existing "not supported" message.
Real measuring comes with native-microphone.
```

#### Business Rules

```text
BR-APP-001
The app has a fixed Android application id (package name): `com.ryujily.earguard`.
It can't change after the app is installed on devices without being treated as a different app.

BR-APP-002
The app is shown as "EarGuard" with the existing app icon.

BR-APP-003
The login session is remembered across app restarts (as on the web).
```

#### Postconditions

- The app is installed and usable without a computer or development server.

## 4. Validation & Error Behaviour

Unchanged from the PWA. Every screen shows its existing loading, empty and error states on Android too.

## 5. Security & Data Protection

- Unchanged: Supabase Auth, RLS. The login session is stored on the device (as on the web).
- The `.apk` contains only the public Supabase URL and publishable key; never the secret key.

## 6. Integrations & External Dependencies

### 6.1 EAS Build (INT-APP-001)

- Purpose: build the `.apk` (project context decision).
- Failure behaviour: a failed build is not a user-facing concern; it blocks delivery.

### 6.2 Supabase (existing)

Login, sign-up and sessions work from the Android app as on the web.

## 7. Business Events

None new.

## 8. Non-Functional Requirements

```text
NFR-COMP-001
The web build behaves as before; typecheck, web build and the 22 Cypress tests stay green.

NFR-COMP-002
The .apk installs and runs on the student's Android phone. Minimum Android version: the
default of the Expo SDK in use.

NFR-PERF-003
The app shows its first screen within 3 seconds after opening on the student's phone.
```

Accessibility: unchanged rules; the OS font size setting is respected (as already required by the project).

## 9. Open Questions & Decisions

| ID | Question / Decision | Status | Decision / Answer | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | App version number for this first Android build. Recommendation: keep `1.0.0` for now; the course asks for semantic versioning and release notes, which start with the first version handed to the lecturer. | RESOLVED | Keep `1.0.0` (student, 2026-12-07). | Student |
| DEC-001 | Package name `com.ryujily.earguard`. | RESOLVED | From `native-microphone` OQ-001. | Student |
| DEC-002 | Live meter on Android stays the existing "not supported" fallback in this work item. | RESOLVED | Student, 2026-12-07: running app first, microphone after. | Student |
| DEC-003 | Upgrade to the current Expo SDK as part of this work item. | RESOLVED | ADR001 accepted. | Student |

## 10. Traceability

| Analysis ID | Source Requirement | Related Architecture | Related Epic / Story | Related Test |
| --- | --- | --- | --- | --- |
| CAP-APP-001 | Course: deliverable `.apk` | ADR001 | — | Manual check on phone |
| BR-APP-001 | `native-microphone` OQ-001 | — | — | — |
| NFR-COMP-001 | Project context: keep PWA working | ADR001 | — | Existing Cypress suite |

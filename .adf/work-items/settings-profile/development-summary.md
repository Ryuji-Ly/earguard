# Development summary: settings-profile

Date: 2026-12-20. Status: built and covered by automated tests. The switches only exist in the Android app, so they haven't been seen on a phone yet.

## Story_001: Change my display name

| File | Change | Why |
|---|---|---|
| `src/utils/displayName.ts` (new) | `checkDisplayName(text)`: trims, 1–40 characters, gives the name or the error text. | BR-SET-001, AF-SET-001. Pure, so tested without Supabase. |
| `src/services/authService.ts` | `updateDisplayName(name)`: Supabase `auth.updateUser` with `data.name`; "can't reach the server" or "could not save" on errors. | INT-SET-001, AF-SET-002. Same place sign-up stores the name. |
| `src/state/useAuthStore.ts` | `updateName(name)`: sets `user` only after the account has the new name. | The profile card never shows a name that wasn't saved. |
| `src/components/profile/DisplayNameForm.tsx` (new) | Name field, "Save name" (off while unchanged), "Saved" or the error. The text being typed is local UI state. | AF-SET-001..003. |
| `app/(app)/profile.tsx` | Title "Profile & settings"; profile card, name form, warnings card, Log out. | OQ-002: one screen. Page only composes components. |

## Story_002: Choose how I'm warned

| File | Change | Why |
|---|---|---|
| `src/types/WarningSettings.ts` (new) | `WarningSettings`, `NotificationStyle` (`off`, `vibrate`, `noVibration`). | Shared types. |
| `src/utils/warningSettings.ts` (new) | Defaults (both on); `readWarningSettings(unknown)` (damaged → defaults per field); `getNotificationStyle(settings)`. | BR-SET-003/004, AF-SET-006. |
| `src/services/settingsService.ts` (new) | `loadWarningSettings` / `saveWarningSettings` with AsyncStorage; never throw. | BR-SET-002, ADR006. Only file that knows the storage key. |
| `src/services/exposureNotificationService.ts` | Takes the style; `off` shows nothing; second channel `hearing-warnings-no-vibration`; `hasPhoneNotifications()`. The existing vibrating channel is unchanged. | ADR006: Android keeps a channel's vibration once created. |
| `src/services/exposureNotificationService.web.ts` | Same signature; `hasPhoneNotifications()` is false. | AF-SET-005. |
| `src/state/useSettingsStore.ts` (new) | Settings in memory (defaults until loaded), `load`, `setNotifications`, `setVibration`: apply at once, then save. | R-010: a warning before loading still goes out. |
| `src/state/useMeterStore.ts` | Asks `getNotificationStyle` for the current settings when a warning fires. The card always shows. | AF-SET-004. |
| `app/_layout.tsx` | Loads the warning settings once at start, before login too. | BR-SET-002: they belong to the device. |
| `src/components/profile/SettingSwitch.tsx`, `WarningSettingsCard.tsx` (new) | Switch rows (label, explanation, ≥ 48 high, screen-reader label); vibration greyed out when notifications are off; a line of text on the web instead. | BR-SET-004, AF-SET-005, NFR-A11Y-001. |

## Tests

- `tests/setup.ts` and `jest.config.js`: Jest uses AsyncStorage's own in-memory stand-in.
- New: `tests/utils/displayName.test.ts`, `tests/utils/warningSettings.test.ts`, `tests/services/settingsService.test.ts`, `tests/services/authService.test.ts`, `tests/state/settingsStore.test.ts`.
- Extended: `tests/services/exposureNotificationService.test.ts` (channels, off), `tests/state/measuringAlerts.test.ts` (sound in → notification on the right channel, or none).
- New Cypress spec `cypress/e2e/profile.cy.ts`; the Supabase request is answered by the test (NFR-TEST-002).

## Separate fix

`cypress/e2e/meter.cy.ts`, the earplug-card test from `exposure-notifications`, failed when the machine was busy: the clock was fast-forwarded before the fake tone reached the analyser, so 15 s counted as silence. It now waits one real second first. The app itself was fine; this is a test fix only.

## Known limits

- The phone's own notification settings win: if the user turns a channel off in Android, the app's switch can't turn it back on.
- "No vibration" still makes the normal notification sound.
- No new native code, but the hand-in `.apk` must be rebuilt to contain this.

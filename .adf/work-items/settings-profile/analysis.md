# Analysis: settings-profile

Status: complete. Scope chosen by the student (2026-12-20): change the display name, warning switches for notifications and vibration, log out. Open questions resolved with the recommended option.

## 1. Purpose & Scope

Area code for identifiers: `SET` (settings).

### 1.1 Purpose

The final assignment asks for a "settings screen to change settings and profile". Today the Profile tab only shows the name and email and has a Log out button: nothing can be changed. This work item turns it into a profile and settings screen.

### 1.2 In Scope

- Change the display name of the account.
- Turn the phone notifications for hearing warnings on or off.
- Turn the vibration of those notifications on or off.
- Log out (already exists, stays on this screen).

### 1.3 Out of Scope

- Changing the email address or password, deleting the account.
- Dark mode, language, text size (Android's own font scaling already works).
- Settings for the warning threshold or repeats (fixed in `exposure-notifications`, BR-NTF-001/003).
- Turning off the warning card on the Meter tab: it stays the safety net.
- iOS.

### 1.4 Actors

| Actor | Description |
| --- | --- |
| `USER` | Logged-in festival visitor. |
| Supabase Auth | Stores the display name on the account. |
| Android OS | Shows or hides notifications; the phone's own notification settings still apply on top. |

### 1.5 Constraints

- The demo account must keep working. Automated tests must not change its real name in Supabase.
- The PWA keeps working. It has no phone notifications, so the warning switches don't apply there.
- Measuring in the background runs without JavaScript timers (ADR003): a setting must be read at the moment a warning fires, not on a schedule.

### 1.6 Source Material

- Final assignment, requirement 6: "Settings screen to change settings and profile."
- `.adf/work-items/exposure-notifications/analysis.md`
- `src/services/authService.ts` (the name is already stored as `user_metadata.name` at sign-up)

## 2. Functional Capabilities

### 2.1 `ChangeDisplayName` (CAP-SET-001)

1. The user opens the Profile tab. The name field shows the current name.
2. The user edits the name and presses Save.
3. The name is saved on the account. The profile card shows the new name and a short "Saved" message appears.

### 2.2 `ChooseWarningNotifications` (CAP-SET-002)

1. The user opens the Profile tab. Under "Warnings" there are two switches: "Phone notifications" and "Vibration". Both are on by default.
2. The user turns a switch off or on. The change applies straight away; there is no Save button.
3. The next warning follows the new choice. The choice is still there after closing and reopening the app.

### Alternative Flows

```text
AF-SET-001 — Invalid name
Empty (after trimming spaces) or longer than 40 characters: an error under the field,
nothing is sent, the old name stays.

AF-SET-002 — Name can't be saved
No connection or a server error: an error message, the old name stays on screen and on the account.

AF-SET-003 — Name unchanged
Save is disabled while the field equals the current name (after trimming).

AF-SET-004 — Notifications off
Warnings still appear as a card on the Meter tab; Android shows nothing.
The vibration switch is disabled, because vibration belongs to the notification.

AF-SET-005 — Web (PWA)
The warning switches aren't shown. A line explains that phone notifications are only in the Android app.

AF-SET-006 — Settings can't be read or are damaged
The defaults are used (both on). Better a warning too many than one missing.
```

### Business Rules

```text
BR-SET-001
A display name is 1 to 40 characters after trimming spaces at the start and end.

BR-SET-002
Warning settings belong to the device, not the account: notifications are a property of the phone.
They survive an app restart and a log-out.

BR-SET-003
Defaults: phone notifications on, vibration on.

BR-SET-004
Vibration only applies when phone notifications are on.
```

## 3. Security & Data Protection

- The name is stored where it already is (Supabase `user_metadata`), only the logged-in user can change their own.
- Warning settings hold no personal data and stay on the device.

## 4. Integrations

- INT-SET-001: Supabase Auth, update of the current user's metadata.
- INT-SET-002: device key-value storage (AsyncStorage, already used for the login session).
- INT-SET-003: Android notification channels (`exposure-notifications` INT-NTF-001).

## 5. Non-Functional Requirements

```text
NFR-TEST-001 (unchanged)
Rules, stores and Android services are covered by automated tests in CI.

NFR-TEST-002
Cypress tests for this screen don't change the demo account in Supabase.

NFR-COMP-001 (unchanged)
Web build and Cypress suite stay green.

NFR-A11Y-001
Switches and the name field have labels for screen readers and touch targets of at least 48.
```

## 6. Open Questions & Decisions

| ID | Question | Status | Decision | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | What can be changed? | RESOLVED | Display name, notifications, vibration; log out stays. | Student |
| OQ-002 | Separate settings screen or the Profile tab? | RESOLVED | The Profile tab becomes "Profile & settings": one place, no extra step. | Recommended option |
| OQ-003 | Settings per device or per account? | RESOLVED | Per device (BR-SET-002). | Recommended option |
| OQ-004 | Maximum name length? | RESOLVED | 40 characters (BR-SET-001), fits on the profile card. | Recommended option |

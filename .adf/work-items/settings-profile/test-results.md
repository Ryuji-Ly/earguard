# Test results: settings-profile

Date: 2026-12-20. All automated checks pass.

| Check | Result |
|---|---|
| Typecheck | Pass |
| Jest (`npm test`) | 72/72 pass (29 before) |
| Cypress | 28/28 pass (23 before, 5 new), run twice in two parallel groups |
| Web build | Pass |
| Android JavaScript bundle | Pass |
| Look at the screen (web, phone size) | Title, profile card, name form, warnings card with the web note, Log out |

## What the tests prove

| Acceptance criterion | Test |
|---|---|
| Names: trimmed, empty refused, 40 accepted, 41 refused | `tests/utils/displayName.test.ts` |
| Name saved in `user_metadata.name`; error texts for no connection and server errors | `tests/services/authService.test.ts` |
| The card shows the new name only after it's saved; the old one stays on failure | same |
| Current name in the field, Save off while unchanged, save, "Saved", empty name not sent, server error keeps the old name | `cypress/e2e/profile.cy.ts` (Supabase answered by the test) |
| Defaults both on; damaged or missing data → defaults | `tests/utils/warningSettings.test.ts`, `tests/services/settingsService.test.ts` |
| Off → no notification; vibration off → channel without vibration | `tests/utils/warningSettings.test.ts`, `tests/services/exposureNotificationService.test.ts` |
| A switch applies at once, the other setting stays, choices survive a restart | `tests/state/settingsStore.test.ts` |
| Sound in → notification on the right channel or none, card always; a change during a measurement applies to the next warning | `tests/state/measuringAlerts.test.ts` |
| Web shows the note instead of switches | `cypress/e2e/profile.cy.ts` |

To check the tests themselves, 13 mistakes were put in the code one by one (vibration channels swapped, notifications-off ignored, no trimming, 40 characters refused, settings saved under another key, the name shown before it's saved, and so on). Every one made the tests fail.

## Not proven

| # | Check | Result |
|---|---|---|
| 1 | The switches on the phone look and work right | Needs the new build |
| 2 | With vibration off, Android shows the notification without vibrating | Needs the new build |

# Test results: exposure-notifications

Date: 2026-12-20. All automated checks pass.

| Check | Result |
|---|---|
| Typecheck | Pass |
| Jest (`npm test`) | 29/29 pass |
| Cypress | 23/23 pass (22 existing, 1 new) |
| Web build | Pass |
| Android JavaScript bundle | Pass |
| Android config: permissions, notification icon | Present in the resolved config |

## What the tests prove

| Acceptance criterion | Test |
|---|---|
| Warning at 94 dB after 30 s, not at 93 dB, not for a short peak | `tests/utils/exposureAlerts.test.ts` |
| Repeats: hourly while loud, not when quiet | same |
| Break reminder at 100% dose, not before, not when the dose stops rising | same |
| One at a time, break first | same |
| Sound in → notification out, with no timer running (as with the screen off) | `tests/state/measuringAlerts.test.ts` |
| Measuring goes on and the card shows when the notification fails | same |
| New measurement can warn again; "Stop" in the notification ends the warnings | same |
| What Android receives: text, channel, high importance, vibration, show right away | `tests/services/exposureNotificationService.test.ts` |
| Card appears and can be dismissed in the PWA | `cypress/e2e/meter.cy.ts` |

To check the tests themselves, 13 mistakes were put in the code one by one (other threshold, shorter repeat, no notification call, and so on). Every one made the tests fail.

## Not proven

The tests replace Android itself. Still needs a phone with a new build:

| # | Check | Result |
|---|---|---|
| 1 | The app starts and measures with the new build | Not checked |
| 2 | Loud sound close to the microphone for a minute: notification and vibration, also with the screen off | Not checked |
| 3 | Real festival levels | Not possible before the hand-in |

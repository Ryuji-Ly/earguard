# Test results: daily-dose

Date: 2026-12-21. All automated checks pass.

| Check | Result |
|---|---|
| Typecheck | Pass |
| Jest (`npm test`) | 125/125 pass (106 before) |
| Cypress | 33/33 pass (3 new), in two parallel groups |
| Web build, Android JavaScript bundle | Pass |
| Screen (web, phone size) | Card "Daily dose, last 24 hours" below "Measure live" |

## What the tests prove

| Acceptance criterion | Test |
|---|---|
| Sum of the last 24 hours, across midnight; older and future sessions left out; doubles once; 0 without sessions | `tests/utils/dailyDose.test.ts` |
| Advice limits 50% and 100% | same |
| Total on the Meter tab, the offline line | `cypress/e2e/meter.cy.ts` |
| Break reminder when earlier + this measurement reach 100%, not before, at once when already over, not when quiet | `tests/utils/exposureAlerts.test.ts` |
| Sound in → break notification with earlier sessions, waiting sessions, sessions loaded later; not with a session from 25 h ago | `tests/state/measuringAlerts.test.ts` |

To check the tests themselves, 10 mistakes were put in the code one by one (48-hour window, maximum instead of sum, earlier sessions ignored by the reminder, waiting sessions not counted, and so on). Every one made the tests fail.

## Not proven

The running measurement's part of the card on a phone, and the break reminder after an earlier session, need the new build.

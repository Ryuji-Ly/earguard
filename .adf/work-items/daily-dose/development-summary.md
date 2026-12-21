# Development summary: daily-dose

Date: 2026-12-21. Status: built and covered by automated tests. No new native code or dependency.

## Story_001: See my dose of the last 24 hours

| File | Change | Why |
|---|---|---|
| `src/utils/dailyDose.ts` (new) | `doseInLast24Hours(sessions, now)`: sum of the sessions that started in the 24 hours before `now`, each id once; `getDoseAdvice(total)`. | BR-DAY-001..004. `now` is passed in, so the tests set the time. |
| `src/components/meter/DailyDoseCard.tsx` (new) | "Daily dose, last 24 hours": total with icon and words, a bar, the offline line. | CAP-DAY-001, AF-DAY-002. Never colour alone. |
| `app/(app)/index.tsx` | Shows the card (earlier sessions + running measurement); loads the history once (cached). | The card needs the earlier sessions. |

## Story_002: Break reminder on the total

| File | Change | Why |
|---|---|---|
| `src/utils/exposureAlerts.ts` | `checkForAlert(tracker, tally, earlierDosePercent)`: the break condition is earlier + this measurement ≥ 100%, while this measurement still adds dose. | BR-NTF-002 changed, AF-DAY-003. |
| `src/state/useMeterStore.ts` | On each reading: earlier dose of the last 24 hours from the sessions store (uploaded + waiting). | R-013: sessions that load later still count. |

## Tests

- New: `tests/utils/dailyDose.test.ts`.
- Extended: `tests/utils/exposureAlerts.test.ts` (4 tests with earlier dose), `tests/state/measuringAlerts.test.ts` (4 tests: sound in → break notification with earlier sessions, older than 24 h, waiting, loaded later).
- Cypress: 3 new tests for the card in `meter.cy.ts`. Because the Meter tab now loads the history, `meter.cy.ts` answers it with an empty one and `history.cy.ts` sets its answers before logging in.

## Known limits

- Only the newest 50 sessions are loaded; at 24 hours that's far more than enough.
- The total doesn't count recovery during quiet time (no agreed model).
- A session counts fully if it started within 24 hours, even if part of it was earlier.

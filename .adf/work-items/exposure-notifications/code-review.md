# Code review: exposure-notifications

Date: 2026-12-20. Done by the same AI agent that wrote the code, so not an independent review. Recommendation: **pass with notes**.

| # | Finding | Type | Outcome |
|---|---|---|---|
| 1 | The scope said "dangerous levels", but the meter can't reach 100 dB, so the warning would almost never fire. | Blocking | Solved: own threshold of 94 dB (BR-NTF-001). |
| 2 | `jest` was installed as a normal dependency. | Non-blocking | Solved: moved to `devDependencies`. |
| 3 | Above about 95 dB the estimate, and so the dose, is too low. | Non-blocking, existed before | Open: OQ-004, R-003. |
| 4 | `exposureNotificationService.ts` catches all errors without reporting them. | Non-blocking | Accepted: the card is the fallback, and there is nothing the user can do. |

Checked: rules are pure and in `src/utils`, device access only in services, pages only layout, testIDs on the card, no `null`, `as` or `never`, no existing package changed version.

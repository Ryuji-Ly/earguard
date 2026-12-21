# Code review: daily-dose

Date: 2026-12-21. Done by the same AI agent that wrote the code, so not an independent review. Recommendation: **pass with notes**.

| # | Finding | Type | Outcome |
|---|---|---|---|
| 1 | The Meter tab now loads the demo account's real history, which could make Cypress meter tests depend on real data (a break reminder instead of the earplug warning). | Non-blocking (test) | Solved: `meter.cy.ts` answers the history with an empty list. |
| 2 | History tests set their answers after login, too late now that the Meter tab loads first. | Non-blocking (test) | Solved: answers set before login. |
| 3 | The card works out "now" when it's drawn; when nothing changes on screen, the 24-hour window doesn't move. | Non-blocking | Accepted: it's drawn again on every reading while measuring and on every visit. The rule itself takes `now` as input. |
| 4 | The total is worked out on every reading (4 per second). | Non-blocking | Accepted: a sum over at most a few dozen sessions. |

Checked: the rules are pure and in `src/utils`, no new dependency, testIDs on the values, icon and words with the colour, no `null` of our own, no `as`, no `never`.

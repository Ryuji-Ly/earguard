# Code review: offline-sessions

Date: 2026-12-21. Done by the same AI agent that wrote the code, so not an independent review. Recommendation: **pass with notes**.

| # | Finding | Type | Outcome |
|---|---|---|---|
| 1 | The sessions store now reads the logged-in user from the auth store, so its tests load the Supabase client. | Non-blocking | Solved: tests replace `@/services/supabase` (an edge). |
| 2 | Two uploads at once (History tab and the end of a measurement) could send the same session twice. | Non-blocking | Solved: one upload at a time; a duplicate would also be refused by Postgres (23505). Test covers it. |
| 3 | The Cypress offline tests first counted upload attempts, but Chrome resends a request whose connection was cut. | Non-blocking (test) | Solved: they check that every attempt had the same id and that the session arrived after the restart. |
| 4 | "Upload now" shows "You're offline" under a text that says it uploads by itself. | Non-blocking | Accepted: the line says why it's waiting. |
| 5 | A waiting session deleted during an upload of that same session could still arrive in Supabase. | Non-blocking | Accepted: needs a tap within the second the upload takes; the user can delete it again from the history. |

Checked: storage and Supabase only in services, pure rules in `src/utils`, no new dependency, testIDs on the new elements, words with the colour (badge text, icon with the status), no `null` of our own, no `as`, no `never`.

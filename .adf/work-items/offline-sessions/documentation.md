# Documentation: offline-sessions

## What changed for the user

- A measurement is never lost because of a bad connection. Without a connection the Meter tab says **"Saved on this phone"**, with an **"Upload now"** button.
- Waiting sessions upload by themselves when the app starts, after logging in, when the History tab is opened or pulled down, and after the next measurement.
- The History tab shows them with a **"Waiting to upload"** badge. They can be deleted like other sessions, also offline.

## Operational notes

- Stored on the phone under `earguard.pending-sessions.<user id>` (AsyncStorage). Removed once everything is uploaded. Uninstalling the app removes waiting sessions.
- Each session gets its id on the phone; Supabase refuses a second row with the same id, and the app counts that as uploaded.
- No database change, no new dependency.

## Known limits

- Nothing uploads while the app stays closed.
- The uploaded history still needs a connection.

## How to test on the phone

1. Turn on airplane mode, measure for 15 seconds, stop: "Saved on this phone".
2. Close the app, turn airplane mode off, open the app: the History tab shows the session without the badge.

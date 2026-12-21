# Documentation: daily-dose

## What changed for the user

- The Meter tab shows **"Daily dose, last 24 hours"**: all sessions of the last 24 hours together, plus the measurement that's running. With a bar and advice in words: plenty left (under 50%), more than half used (50–99%), used up (100% and more).
- The **"Take a break" reminder** now uses that total. With 90% used earlier in the evening, it comes after a few loud minutes of the next measurement.
- Without a connection the card counts what's on the phone and says so.

## Operational notes

- Worked out on the phone from the loaded history and the sessions waiting to upload; nothing new is stored or sent.
- "Last 24 hours" is a moving window, so a night past midnight isn't split.

## Known limits

- Quiet time between sessions doesn't lower the total (no recovery model).

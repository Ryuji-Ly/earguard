# Code review: settings-profile

Date: 2026-12-20. Done by the same AI agent that wrote the code, so not an independent review. Recommendation: **pass with notes**.

| # | Finding | Type | Outcome |
|---|---|---|---|
| 1 | The style and channel were called "silent", but that channel still plays the notification sound; only the vibration is off. | Non-blocking (misleading name) | Solved: renamed to `noVibration` / `hearing-warnings-no-vibration` before any phone had the channel. |
| 2 | The architecture said the settings load after login, but they belong to the device. | Non-blocking | Solved: loaded in the root layout; architecture updated. |
| 3 | If a switch is changed while the settings are still loading at start, the loaded value could overwrite it. | Non-blocking | Accepted: loading from local storage takes milliseconds, before the Profile tab can be opened. |
| 4 | `settingsService` swallows storage errors. | Non-blocking | Accepted and documented: the choice still applies until the app closes, and there's nothing the user can do. |
| 5 | The Cypress earplug-card test was timing-dependent. | Non-blocking, existed before | Solved in its own change (see development summary). |

Checked: rules are pure and in `src/utils`, storage and Supabase only in services, the page only composes components, testIDs on every field, button and switch, labels for screen readers, no `null` of our own, no `as`, no `never`, no new dependency.

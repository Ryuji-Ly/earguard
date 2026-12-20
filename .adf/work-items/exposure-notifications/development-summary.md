# Development summary: exposure-notifications

Date: 2026-12-20. Status: built and covered by automated tests. Not yet seen on a phone (needs a new Android build).

## Story_001: Warn to put earplugs in

| File | Change | Why |
|---|---|---|
| `src/utils/exposureAlerts.ts`, `src/types/ExposureAlert.ts` (new) | `checkForAlert(tracker, tally)`: pure rule, called with every reading, decides once per 30 s of measuring. Also the texts. | BR-NTF-001/003/005, ADR004. No timer, so it works in the background. |
| `src/utils/exposure.ts` | `averageDb` taken out of `summariseTally`. | The rule needs the same average. Behaviour unchanged. |
| `src/state/useMeterStore.ts` | Keeps the tracker and the active alert, calls the notification service, `dismissAlert`. | One path for both platforms. |
| `src/services/exposureNotificationService.ts` (new) | Channel with high importance and vibration; shows the notification; never throws. | INT-NTF-001, AF-NTF-002. Only file that imports `expo-notifications`. |
| `src/services/exposureNotificationService.web.ts` (new) | Does nothing. | OQ-005: the card is the warning in the PWA. |
| `src/components/meter/ExposureAlertCard.tsx` (new), `app/(app)/index.tsx` | Card at the top of the Meter tab with "Got it". | AF-NTF-001. |
| `app.json`, `assets/notification-icon.png`, `package.json` | `expo-notifications` plugin with a white icon made from the app icon. | Android only shows the outline of a notification icon. |

## Story_002: Remind to take a break

Same files: the `break` alert in `exposureAlerts.ts`, at 100% dose, while the dose is still rising (BR-NTF-002/004).

## Tests and CI

`jest.config.js`, `tests/`, `npm test`, a step in `.github/workflows/ci.yml` (ADR005), and one new Cypress test for the card.

## Known limits

- The current development build and `.apk` don't contain `expo-notifications`. This code needs a new build; on the old one the app fails to load.
- The gauge still says "Loud" when the warning appears, because "Dangerous" starts at 100 dB, which the estimate can't really reach (analysis section 2, OQ-004). For the same reason the dose is too low above about 95 dB.
- Stopping and starting a measurement starts the dose at 0 again (OQ-002).
- Android can hold back the sound and vibration in Do Not Disturb.

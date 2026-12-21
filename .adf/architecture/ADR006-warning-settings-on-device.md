# ADR006: Warning settings on the device, vibration through two channels

Status: Accepted (2026-12-20, recommended option)

## Context

`settings-profile` lets the user turn phone notifications and their vibration on or off (CAP-SET-002). Two questions:

1. Where to keep these settings? They have to survive an app restart, and they're read when a warning fires, possibly in the background.
2. How to turn vibration off? Android keeps a notification channel's vibration once the channel exists (ADR004). The app can't change it afterwards; only the user can, in the phone's settings.

## Decision

- **Store:** the settings are saved on the device with AsyncStorage, under one key, as JSON. AsyncStorage is already a dependency (it holds the Supabase login). Only `src/services/settingsService.ts` reads and writes the key. Anything unreadable falls back to the defaults (both on, AF-SET-006).
- **State:** `useSettingsStore` loads them once and keeps them in memory. The meter store reads the current value from it when a warning fires: no timer, no extra read from storage in the background.
- **Rule:** a pure function `getNotificationStyle(settings)` in `src/utils/warningSettings.ts` gives `'off'`, `'vibrate'` or `'noVibration'` (BR-SET-004).
- **Vibration:** two channels. The existing `hearing-warnings` (with vibration, unchanged, so phones that already have it keep working) and a new `hearing-warnings-no-vibration` (no vibration). The notification service picks the channel from the style.

## Alternatives considered

- **Settings on the account (Supabase `user_metadata`)**: they would follow the user to another phone, but notifications belong to the phone. It would also need a connection to read them, and a log-out would lose them.
- **One channel, vibration done by the app (vibration API)**: needs an extra native package and a new build; the vibration would also not match what Android's own channel settings say.
- **Delete and recreate the channel when the switch changes**: Android remembers deleted channels and shows a "deleted categories" count in the app's settings. It also resets anything the user changed there.

## Consequences

- No new dependency, no new native code: the change works with a JavaScript update, but the hand-in `.apk` is rebuilt anyway.
- Android's settings show two channels, "Hearing warnings" and "Hearing warnings (no vibration)". The phone's own settings still win: if the user turns a channel off there, the switch in the app can't turn it back on.
- On the web the switches aren't shown (`hasPhoneNotifications()` is false), because the PWA has no phone notifications.

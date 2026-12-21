# Documentation: settings-profile

## What changed for the user

The Profile tab is now **Profile & settings**:

- **Account:** change the display name and press "Save name". It's saved on the account, so it's the same on every device.
- **Warnings** (Android app): "Phone notifications" and "Vibration" switches, both on by default. They apply straight away and stay set on this phone, also after logging out. Warnings always show as a card on the Meter tab, whatever the switches say. In the browser, a line explains that phone notifications are only in the Android app.
- **Log out**, as before.

## Operational notes

- Two notification channels in Android's settings for EarGuard: "Hearing warnings" and "Hearing warnings (no vibration)". The second appears after the first warning with vibration turned off.
- Settings are stored on the phone under `earguard.warning-settings` (AsyncStorage). Uninstalling the app removes them.
- No database change, no new dependency. A new `.apk` is needed for the hand-in.

## Known limits

- Android's own notification settings take priority over the switches.
- "No vibration" still makes the notification sound.

## Follow-up

- Check the switches on the phone with the new build.
- README: describe notifications as the native feature, with steps to test it (planned once all work is done).

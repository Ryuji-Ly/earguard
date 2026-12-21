# EarGuard

Course project for Mobile Applications at UCLL (2026–2027). An app that helps prevent hearing damage at festivals: it measures how loud it is around you, tells you how long that level is safe, and keeps a history of your measurements.

One codebase, two versions:

- **Android app** (`.apk`): the final version, with measuring in the background and notifications. Branch `native`.
- **PWA**: the browser version from the first assignment, still live at https://earguard-phi.vercel.app (branch `pwa`).

<p>
  <img src="assets/readme/login.png" alt="Login" width="200">
  <img src="assets/readme/meter.png" alt="Meter" width="200">
  <img src="assets/readme/history.png" alt="History" width="200">
</p>

## Login

| Email | Password |
|---|---|
| `demo@earguard.app` | `festival123` |

You can also create your own account on the sign-up screen (no email verification).

## Target audience

People who go to festivals and concerts, mostly 16–35, who don't really know how loud it is or how long they can stay near the stage without earplugs.

## Features

- Sound meter using the phone's microphone, with a demo mode as fallback when the mic isn't available
- Keeps measuring with the screen off or another app open (Android)
- Safe listening time per level (NIOSH: 85 dB for 8 hours, halved every +3 dB)
- Measurements are saved as sessions (duration, average dB, % of daily dose) and shown on the History tab
- Without a connection a session is kept on the phone and uploaded later
- Daily dose of the last 24 hours on the Meter tab, across all sessions
- Warnings to put in earplugs or take a break (notifications on Android, a card in the PWA)
- Profile & settings: change your name, turn notifications and vibration on or off, log out
- Hearing tips
- Login and sign-up with Supabase

## Native feature: notifications

EarGuard warns you with an Android notification while it measures, also when the phone is in your pocket with the screen off:

- **Put your earplugs in**: when the average over 30 seconds is 94 dB or more (safe for about an hour at most).
- **Take a break**: when the daily dose of the last 24 hours reaches 100%.

The first warning of each kind comes right away; after that at most one per hour while it stays loud. The notification vibrates, because at a festival you won't hear it. The same warning is shown as a card on the Meter tab. Notifications and vibration can be turned off under Profile & settings.

### How to test it

1. Install the `.apk` (see [Android app](#android-app-apk)) and log in with the demo account.
2. On the Meter tab, press **Measure live**. Allow the microphone and notifications.
3. Hold the phone right next to a speaker playing loud music (or a loud video at full volume) for about a minute. Phone microphones read low, so it has to be really loud, close to the speaker.
4. Within about 30 seconds a notification **"Put your earplugs in"** appears and the phone vibrates. The card shows on the Meter tab too.
5. To test it in the background: start measuring, turn the screen off, and play the loud sound again. While measuring, Android shows a "recording" notification; that's how the app keeps the microphone in the background.
6. Under **Profile & settings**, turn off **Vibration** or **Phone notifications** and start a new measurement: the warning then comes without vibration, or only as the card.

The break reminder needs a whole day's dose (at 94 dB that's about an hour of measuring), so it's covered by the automated tests rather than by hand.

## Competitors

- **NIOSH Sound Level Meter**: accurate, but iOS only and aimed at workplace measurements.
- **Decibel X** and other sound meter apps: show numbers, but no advice on what to do with them.
- **Apple Watch Noise app**: needs an Apple Watch.

EarGuard is aimed at festivals specifically: plain advice instead of just decibels, warnings in your pocket while you're at the stage, a dose that adds up over the whole night, and a history per account. It runs as an Android app and in any browser.

## Built with

Expo (SDK 58) / React Native Web, Expo Router, TypeScript, Zustand, Supabase, Cypress, Jest. Hosted on Vercel.

## Running it locally

```sh
npm ci
cp .env.example .env   # fill in your Supabase URL and publishable key
npm run web
```

For your own Supabase project: run the SQL in `supabase/migrations/` in the SQL Editor and turn off "Confirm email" under Authentication.

Tests:

```sh
npm test              # rules and Android code (Jest)
npm run build:web
npm run serve:web     # separate terminal
npm run cypress:run
```

GitHub Actions runs the typecheck, build, Jest and Cypress tests on every push. Vercel deploys the `pwa` branch.

## Android app (.apk)

Download the `.apk` from this repository's **Releases** page, open it on the phone and install it (Android asks once to allow installing from that source). Android only; iOS isn't part of this project.

To build it yourself, in the cloud with [EAS](https://docs.expo.dev/build/introduction/) (needs an Expo account):

```sh
npx eas-cli login
npx eas-cli build -p android --profile preview
```

The Supabase URL and publishable key come from EAS environment variables (`preview` environment), not from `.env`. When the build is done, EAS shows a link and QR code. Open it on the phone, download the `.apk` and install it (Android asks to allow installing from that source once).

For development on the phone there is a development build (`--profile development`). Install it once, then run `npx expo start --dev-client` (or `npm run tunnel` off the same Wi-Fi) and open the project from the app. Expo Go can't be used anymore, because the microphone needs native code that Expo Go doesn't include.

## Roadmap

PWA:
- [x] Login / sign-up
- [x] Live sound meter + demo mode
- [x] Safe time and dose per session
- [x] Session history
- [x] Installable, deployed on Vercel

Native app:
- [x] Microphone on native (expo-audio)
- [x] Measuring in the background
- [x] Notifications to put in earplugs or take a break
- [x] Profile & settings screen
- [x] Total dose of the last 24 hours instead of per session
- [x] Saving sessions offline and syncing later

## How it was built

The native stage was built with the ADF (Augmented Delivery Framework) agents in `.github/agents/`: analysis, architecture, story writing, development, code review, testing and documentation. Their output is in `.adf/`:

- `.adf/project-context.md`: the project, stack and rules
- `.adf/architecture/`: architecture and decisions (ADR001–ADR007)
- `.adf/work-items/<work item>/`: analysis, stories, development summary, code review, test results per work item (`android-baseline`, `native-microphone`, `background-measuring`, `exposure-notifications`, `settings-profile`, `offline-sessions`, `daily-dose`)

## Notes

Phone microphones aren't calibrated, so the dB values are an estimate. They also can't go above about 100 dB, so very loud levels read too low. In the PWA the meter only works while the app is open.

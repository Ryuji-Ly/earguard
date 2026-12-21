# Analysis: exposure-notifications

Status: complete, open questions resolved (student, 2026-12-20: warn at least once, repeats as recommended, dose of the current measurement).

## 1. Purpose & Scope

Area code for identifiers: `NTF` (notifications).

### 1.1 Purpose

Since `background-measuring`, EarGuard measures with the phone in a pocket, but the user only sees the result when they look at the app. This work item warns them at the moment it matters.

### 1.2 In Scope

- A warning to put earplugs in when it stays very loud.
- A reminder to take a break when the safe sound dose is used up.
- Both as an Android notification (screen on, off, or another app open) and as a card on the Meter tab.

### 1.3 Out of Scope

- Dose per day over several measurements (nice-to-have; until then the dose is that of the current measurement).
- Settings for the threshold or the repeats.
- Notifications while no measurement is running, push notifications from a server.
- Browser notifications in the PWA: it only measures while it's open, where the card is enough.
- iOS.

### 1.4 Actors

| Actor | Description |
| --- | --- |
| `USER` | Festival visitor measuring with the phone in a pocket. |
| Android OS | Shows the notification, if the user allowed notifications. |

### 1.5 Constraints

- JavaScript timers stop in the background (ADR003), so warnings must be triggered by incoming readings.
- The student can't test this part at real festival levels. The behaviour must be proven by automated tests, including the Android code path.

### 1.6 Source Material

- `.adf/project-context.md` (scope: "put earplugs in at dangerous levels, take a break when the daily dose is used up")
- `.adf/work-items/background-measuring/analysis.md`
- `expo-notifications` 58 source in `node_modules`

## 2. Finding: the meter can't reach "dangerous"

The estimate is the microphone level relative to its maximum, plus 100. So 100 dB is the highest value that exists, and in practice it isn't reached, because the microphone clips. Simulated with a music-like signal:

| Real level | Shown |
|---|---|
| 85 | 85 |
| 91 | 91 |
| 94 | 94 |
| 97 | 96 |
| 100 | 97 |
| 106 | 99 |
| 110 | 99 |

A warning at `dangerous` (100 dB and up) would almost never fire. The warning therefore uses its own, reachable threshold of 94 dB (BR-NTF-001). The simulation assumes the +100 offset is right for the phone; that was only compared at normal levels (R-003).

## 3. Functional Capabilities

### 3.1 `WarnForEarplugs` (CAP-NTF-001)

1. A measurement is running, in the foreground or the background.
2. The average over the last 30 seconds is 94 dB or more.
3. Android shows "Put your earplugs in"; the Meter tab shows the same message as a card.
4. The user presses "Got it" on the card, or opens EarGuard from the notification.

### 3.2 `RemindToTakeBreak` (CAP-NTF-002)

Same flow, when the dose of the running measurement reaches 100%: "Take a break".

### Alternative Flows

```text
AF-NTF-001 — Notifications not allowed
Android shows nothing. The card on the Meter tab still appears. Measuring isn't affected.

AF-NTF-002 — Notification can't be shown
Same as AF-NTF-001: the error doesn't stop or disturb the measurement.

AF-NTF-003 — Short loud moment
A shout, or the phone bumping in a pocket, doesn't lift the 30-second average to 94 dB: no warning.
```

### Business Rules

```text
BR-NTF-001
Earplug warning: average level (energy average) over 30 seconds of measuring is 94 dB or more.
At 94 dB the safe time is one hour (NIOSH). Just below the level where Flemish law makes
venues offer free earplugs (above 95 dB).

BR-NTF-002
Break reminder: the dose of the running measurement is 100% or more and still rising.

BR-NTF-003
The first warning of each kind is given right away. After that, at most one warning per hour of
measuring, for both kinds together, and only while its condition still holds.

BR-NTF-004
At most one warning at a time; the break reminder goes first.

BR-NTF-005
A new measurement starts fresh: no warnings given yet, no card shown.
```

## 4. Security & Data Protection

The notification text contains no personal data. Nothing is sent to a server; no push token is requested.

## 5. Integrations

- INT-NTF-001: Android notifications, own channel "Hearing warnings" with high importance and vibration (at a festival a sound isn't heard).
- INT-NTF-002: notification permission, already asked when measuring starts (`background-measuring` Story_002).

## 6. Non-Functional Requirements

```text
NFR-REL-002
Warnings work without timers, on readings only.

NFR-TEST-001
The rules, the store and the Android services are covered by automated tests that run in CI.

NFR-COMP-001 (unchanged)
Web build and Cypress suite stay green.
```

## 7. Open Questions & Decisions

| ID | Question | Status | Decision | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | How often to warn? | RESOLVED | At once, then at most hourly while it stays loud (BR-NTF-003). | Student (at least once), repeats as recommended |
| OQ-002 | What is the daily dose? | RESOLVED | Dose of the current measurement. Changed by `daily-dose` (2026-12-21): total of the last 24 hours. | Student |
| OQ-003 | Threshold for the earplug warning, as 100 dB can't be reached? | RESOLVED | 94 dB over 30 s. | Recommended option |
| OQ-004 | Change the `dangerous` limit or the offset, so the gauge can show "Dangerous" live? | OPEN, not in this work item | Needs a comparison with a reference meter at 90 dB and up. | Student |
| OQ-005 | What does the PWA do? | RESOLVED | Card only. | Recommended option |

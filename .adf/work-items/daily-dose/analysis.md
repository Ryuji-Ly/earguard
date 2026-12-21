# Analysis: daily-dose

Status: complete. Nice-to-have chosen by the student ("total dose per day across sessions"). Open questions resolved with the recommended option.

## 1. Purpose & Scope

Area code for identifiers: `DAY`.

### 1.1 Purpose

Each session shows its own share of the daily dose, but at a festival people measure in several parts (one per act, with breaks). The ear doesn't reset between them. This work item adds them up, and uses the total for the "take a break" reminder, which so far only looked at the current measurement (`exposure-notifications` OQ-002).

### 1.2 In Scope

- The dose of the last 24 hours on the Meter tab: earlier sessions plus the running measurement.
- The break reminder fires when that total reaches 100%.

### 1.3 Out of Scope

- Totals per day in the History tab, charts, weekly totals.
- Recovery (the ear recovering during quiet time): no agreed model for it in the guideline.
- Sessions on other devices that aren't loaded yet (the history loads the newest 50).

### 1.4 Actors

| Actor | Description |
| --- | --- |
| `USER` | Festival visitor measuring in several parts. |

### 1.5 Constraints

- No database change; the sessions are already loaded for the History tab (newest 50).
- Works offline with what the phone knows: loaded sessions and sessions waiting to upload (`offline-sessions`).
- Warnings still run without timers (ADR003, ADR004).

## 2. Functional Capabilities

### 2.1 `ShowDoseOfLast24Hours` (CAP-DAY-001)

1. The user opens the Meter tab.
2. A card shows "Last 24 hours" with the total share of the daily dose, a bar, and a short piece of advice in words.
3. While measuring, the running measurement is added as it goes.

### 2.2 `RemindToTakeBreakOnTotal` (CAP-DAY-002)

Same as `exposure-notifications` CAP-NTF-002, but the condition is the total of the last 24 hours (earlier sessions + this measurement) instead of this measurement alone.

### Alternative Flows

```text
AF-DAY-001 — No sessions in the last 24 hours
The card shows 0% (or only the running measurement).

AF-DAY-002 — History can't be loaded (offline)
The total counts what the phone has: sessions loaded before and sessions waiting to upload.
The card says so in a short line.

AF-DAY-003 — Already over 100% when a measurement starts
The break reminder comes at the first check (30 s) if the dose is still rising, as today.
```

### Business Rules

```text
BR-DAY-001
"Last 24 hours" = sessions that started in the 24 hours before now, plus the running measurement.
A rolling window, not a calendar day: a festival night past midnight isn't split in two.

BR-DAY-002
The total is a plain sum of the session doses (the dose model is additive by definition, NIOSH).

BR-DAY-003
A session that is both uploaded and waiting (moment of upload) counts once.

BR-DAY-004
Advice by total: under 50% "plenty left", 50–99% "more than half used", 100% and up "used up".
Same limits as the session doses in the history (classifyDose).

BR-NTF-002 (changed)
Break reminder: the total of the last 24 hours is 100% or more and this measurement's dose is still rising.
```

## 3. Security & Data Protection

Nothing new is stored or sent.

## 4. Integrations

None new. Uses the sessions store (Supabase history + waiting sessions).

## 5. Non-Functional Requirements

```text
NFR-REL-002 (unchanged): warnings work without timers.
NFR-TEST-001, NFR-TEST-002, NFR-COMP-001 (unchanged).
```

## 6. Open Questions & Decisions

| ID | Question | Status | Decision | Owner |
| --- | --- | --- | --- | --- |
| OQ-001 | Calendar day or last 24 hours? | RESOLVED | Last 24 hours (BR-DAY-001). | Recommended option |
| OQ-002 | Should the break reminder use the total? | RESOLVED | Yes (BR-NTF-002 changed): that was the reason to add it up. | Recommended option |
| OQ-003 | Where to show it? | RESOLVED | A card on the Meter tab. | Recommended option |

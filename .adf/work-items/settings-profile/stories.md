# Stories: settings-profile

Delivery context: MVP of the native stage (deliverable 31.12.26, assignment requirement 6). One epic.

Sources: [analysis.md](analysis.md), [architecture.md](../../architecture/architecture.md) section 7, [ADR006](../../architecture/ADR006-warning-settings-on-device.md).

## Epic: My profile and settings

**Purpose:** the user can change their name and choose how EarGuard warns them, in one place.

---

### Story_001: Change my display name

- **Layer tags:** Utils, Service (Supabase), State, Front-End
- **Dependencies:** none

As a logged-in user,
I want to change the name shown on my profile,
so that the app shows the name I want.

**Acceptance criteria**
- Given the Profile tab, then its title is "Profile & settings" and the name field shows the current name.
- Given a new name, when I press Save, then it's saved on my account, the profile card shows it and "Saved" appears.
- Given spaces around the name, then they're removed before saving.
- Given an empty name or one longer than 40 characters, then an error is shown under the field and nothing is sent.
- Given the field equals the current name, then Save is disabled.
- Given no connection or a server error, then an error is shown and the old name stays.
- Given I log out and log in again, then the new name is shown (it's on the account).

**Test scenarios:** Jest (name rule, service error translation, store), Cypress (save with the Supabase request answered by the test, validation, server error).
**Traceability:** CAP-SET-001, BR-SET-001, AF-SET-001..003, INT-SET-001, NFR-TEST-002, NFR-A11Y-001.
**Regression suite:** yes, automated.

---

### Story_002: Choose how I'm warned

- **Layer tags:** Utils, Service (device storage, notifications), State, Front-End
- **Dependencies:** `exposure-notifications` done

As a festival visitor,
I want to turn the phone notifications and their vibration on or off,
so that warnings reach me the way I want.

**Acceptance criteria**
- Given the Android app, then the Profile tab shows "Phone notifications" and "Vibration" switches, both on for a new install.
- Given I change a switch, then it applies straight away and is still set after restarting the app or logging out.
- Given notifications off, when a warning is due, then no notification is shown, but the card on the Meter tab is.
- Given notifications on and vibration off, then the notification is shown on the channel without vibration.
- Given notifications on and vibration on, then the notification is shown on the existing vibrating channel.
- Given notifications off, then the vibration switch is disabled.
- Given the saved settings are missing or damaged, then both are on.
- Given the web app, then the switches aren't shown and a line says phone notifications are only in the Android app.

**Test scenarios:** Jest (settings rule, storage service, notification service channels, meter store with settings), Cypress (web message).
**Traceability:** CAP-SET-002, BR-SET-002..004, AF-SET-004..006, INT-SET-002/003, NFR-A11Y-001.
**Regression suite:** yes, automated.

---

## Execution order

Story_001 → Story_002 (both on the same screen; either order works).

## Open questions

None.

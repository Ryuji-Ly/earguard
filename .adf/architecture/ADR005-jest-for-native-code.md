# ADR005: Jest for rules and Android code

Status: Accepted (2026-12-20, recommended option)

## Context

Cypress only runs the web build, so nothing tested the Android services automatically. For `exposure-notifications` that isn't enough: the student can't create festival levels, so a check on the phone can't replace tests. An hour between two warnings can't be tested by hand either.

## Decision

Add **Jest** with Expo's preset **`jest-expo/android`**. It loads the Android files (`x.ts` instead of `x.web.ts`). Tests are in `tests/` and run with `npm test`, in CI before the web build.

- Rules are tested without any replacement (`src/utils`).
- The flow test uses the real store, rule and services. Only the edges are fakes: expo-audio's microphone, expo-notifications, the file system and the Supabase calls. Generated sound goes in, and the test checks which notifications come out.

## Alternatives considered

- **Rules in Cypress specs**: no new dependency, but it can't load the Android files.
- **Android emulator in CI** (Maestro, Detox): tests the real notification, but slow and a lot of setup for the time left.

## Consequences

- The fakes follow our reading of the libraries. Whether Android really shows the notification still needs one look at a phone.
- Two test tools: Jest for rules and Android code, Cypress for the pages in the browser.

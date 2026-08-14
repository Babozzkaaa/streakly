# Streakly — Architecture Decision Records

This file records decisions the project has already made. Entries are append-only — new decisions are added at the end, never edited in place.

## ADR-001: Expo + blank-typescript template
**Date:** 2026-08-06  **Status:** Accepted
**Context:** The app must run on a personal Android phone via Expo Go without Play Store distribution, and the codebase benefits from type safety around the SQLite schema.
**Decision:** Use Expo with the `blank-typescript` template.
**Consequences:** TypeScript everywhere; minimal scaffold; `expo start` + QR runs on device via Expo Go; EAS build later for an APK.

## ADR-002: expo-sqlite as the only data store
**Date:** 2026-08-06  **Status:** Accepted
**Context:** Offline-first personal tracker with a small, well-defined data model (goals + checkins). No backend exists.
**Decision:** Local SQLite via `expo-sqlite`, modern async API (`SQLiteProvider` / `openDatabaseAsync`).
**Consequences:** All data lives on-device; no sync, no accounts; the "API" is the local DB layer.

## ADR-003: React Navigation native-stack over Expo Router
**Date:** 2026-08-06  **Status:** Accepted
**Context:** The blueprint defines explicit screens (Home, New Goal, Goal Detail) that map to a simple stack. Expo Router's file-based routing would restructure the layout into an `app/` directory and add conventions (deep links, web routes) this app doesn't use.
**Decision:** React Navigation `native-stack` for the 3-screen flow.
**Consequences:** Stable in Expo Go; 1:1 mapping to `features/*/screens`; no deep-linking or web support (not needed).

## ADR-004: Pure logic layer in `lib/`
**Date:** 2026-08-06  **Status:** Accepted
**Context:** Streak, days-left, progress, and goal-completion are the riskiest logic. Components historically drift toward inline date math.
**Decision:** All derived values computed in `lib/streak.ts` + `lib/selectMainGoal.ts` — pure functions, no React/DB — and unit-tested with jest.
**Consequences:** Testable and consistent; screens render only; adding a new derived value always lands in `lib/`.

## ADR-005: No hard delete — archive-only lifecycle
**Date:** 2026-08-06  **Status:** Accepted
**Context:** Restart and archive both need to preserve history ("longest streak ever" across a lineage). Deleting rows would destroy that.
**Decision:** v1 has no DELETE on goals/checkins. Restart = archive old + insert new with `replaces_goal_id` lineage; archive = status `archived`.
**Consequences:** History is always recoverable; lineage enables cross-restart stats; storage grows monotonically (acceptable at this scale).

## ADR-006: Single-user offline-first model
**Date:** 2026-08-06  **Status:** Accepted
**Context:** The PRD names the app "personal" and "offline-first" but never explicitly declares single-user or the no-sync model.
**Decision:** Single-user, local-first: data never leaves the device, no accounts, no network calls.
**Consequences:** No sync/auth concerns; simpler schema; a future multi-device or cloud feature would be a new ADR.

## ADR-007: English UI copy
**Date:** 2026-08-06  **Status:** Accepted
**Context:** All HTML mockups are written in English.
**Decision:** All UI copy and documentation stay in English.
**Consequences:** No i18n layer in v1; copy changes are simple string edits.

## ADR-008: Jest + jest-expo for lib/ unit tests
**Date:** 2026-08-06  **Status:** Accepted
**Context:** Streak edge cases (forgiving rule, boundary at end_date) are the highest-risk logic and must be verified automatically.
**Decision:** Jest with the `jest-expo` preset; unit tests for `lib/` only.
**Consequences:** Fast, deterministic test runs; UI/DB are covered manually via Expo Go.

## ADR-009: Multi-goal daily check-in + progress hero
**Date:** 2026-08-06  **Status:** Accepted
**Context:** The app supports multiple active goals, but v1 check-in only targeted a single "main goal" (`selectMainGoal`), leaving the other goals unchecked and making the hero streak ambiguous.
**Decision:** Each active goal gets its own per-card "Check In" button (INSERT OR IGNORE, idempotent). The hero becomes a daily progress summary: `{doneToday} / {total}` with an "N goals left today" sub-line. No global day/streak number. `selectMainGoal` is retained as a pure utility but unused on Home.
**Consequences:** Every goal is checked in independently; the hero communicates daily completion at a glance; per-goal streak/day-count remains on Goal Detail. `selectMainGoal` remains available for future features (e.g., priority-goal highlighting).

## ADR-010: Archived goals screen + read-only detail
**Date:** 2026-08-06  **Status:** Accepted
**Context:** Archived goals were hidden with no way to view them — history existed in SQLite but was unreachable in the UI.
**Decision:** Add an "Archived" screen (via a Home header link) listing archived goals, newest first. Tapping opens Goal Detail in read-only mode (`readOnly: true`) — no Restart/Archive actions.
**Consequences:** Archived history is now reachable; no mutation is possible from an archived goal (read-only); the archive model stays "permanent, hidden, preserved."

## ADR-011: Responsive 8-column detail grid + whole-page scroll
**Date:** 2026-08-06  **Status:** Accepted
**Context:** The original detail grid used fixed 28px cells with 10 columns, overflowing narrow screens; the page's scroll behavior was unclear for 365-day goals.
**Decision:** The Goal Detail grid uses **8 responsive columns** computed from screen width, sits **at the top** below the title (matching the user's example), and the whole page scrolls in a single ScrollView. Home header uses SafeArea so content clears the notch.
**Consequences:** No horizontal overflow on any device; the grid is the first thing seen on Detail; long goals scroll naturally. SafeArea also fixes the Home header notch overlap.

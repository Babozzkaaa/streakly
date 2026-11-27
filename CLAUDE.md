# CLAUDE.md

## Project

Personal habit-breaker / goal tracker. Offline-first, single-user, runs on Android via **Expo Go** (no Play Store). Source of truth: **`@PRD.md`**.

## Commands

- `npx expo start` — dev server; scan QR in Expo Go
- `npx expo start --tunnel` — when phone and computer are on different networks
- `npx jest` — run `lib/` unit tests
- `npx tsc --noEmit` — type-check (there is no build step)
- `npx expo install <pkg>` — install Expo-compatible package versions (never plain `npm i` for native modules)

## Code rules

- **No commented code** — hard rule, any language, any file.
- No `new Date()` in components — always `useToday()`.
- No derived-value math in components — always `lib/`.
- No hard DELETE on goals/checkins — archive instead. Exception: the Archived tab's explicit "Delete" action permanently deletes a goal and its check-ins by owner request; nowhere else deletes.
- No editing `duration_days` after a goal is created.
- Feature folders import only `lib/` + `shared/`, never other features (except `home` orchestrating `goals`/`checkins`/`reminders`/`backup`).
- All UI copy in English.

## Testing

- `lib/` pure functions (`streak.ts`) get jest unit tests, co-located as `<name>.test.ts`.
- No component/UI/DB tests in v1 — verify manually in Expo Go.

## Gotchas

- SQLite schema changes go in `MIGRATIONS` in `shared/db.ts` — append a new entry, never edit an existing one.
- `UNIQUE(goal_id, date)` means a duplicate check-in is a silent no-op — use `INSERT OR IGNORE`.
- Dates are `YYYY-MM-DD` local; timestamps ISO — never mix.

## Docs

- Architecture & module boundaries: `@docs/ARCHITECTURE.md`
- Database schema: `@docs/SCHEMA.md`
- Design tokens & components: `@docs/DESIGN.md`
- Code conventions: `@docs/CONVENTIONS.md`
- Architectural decisions: `@docs/DECISIONS.md`
- Product requirements: `@PRD.md`

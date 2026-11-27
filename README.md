# Streakly

A personal habit-breaker. You commit to stopping one thing for a fixed number of days, check in once a day, and watch a chain of circles fill up. Break the chain and you restart — the old attempt is archived, never deleted.

Offline-first, single-user, no accounts. Everything lives in a local SQLite file on the phone. Runs through Expo Go; not published to the Play Store.

## Requirements

- Node 18+
- [Expo Go](https://expo.dev/go) on an Android phone, on the same network as your computer

## Run

```bash
npm install
npx expo start          # scan the QR code with Expo Go
npx expo start --tunnel # if phone and computer are on different networks
```

There is no build step. Save a file and it reloads on the phone.

```bash
npx jest          # unit tests for lib/
npx tsc --noEmit  # type-check
```

## How it works

A **goal** is a title plus a locked duration (1–365 days). Duration can't be edited after creation — that's the commitment. Editing it means restarting.

A **check-in** is one row per goal per day, keyed `UNIQUE(goal_id, date)`, so checking in twice is a silent no-op.

The **streak** is forgiving: today being unchecked does not break it. The chain only dies once yesterday is empty *and* today is still unchecked. A goal in progress shouldn't look broken at 9am.

Goals never get deleted. Both **Restart** and **Archive** set `status='archived'`; Restart additionally inserts a fresh goal pointing back via `replaces_goal_id`, so the whole lineage stays queryable.

**Status transitions run on Home focus**, not on a timer. Past the end date: the last day checked in → `done`, otherwise → `archived`. Both land in the Archived screen, badged differently.

### Screens

| Screen | What it does |
|---|---|
| Home | Today's progress (`{done} / {total}`), one card per active goal with its own Check In button and 12-circle preview |
| New Goal | Title, duration preset chips or a custom number, live "ends on" note |
| Goal Detail | Full circle grid (last cell is a ★), streak, dates, Restart and Archive |
| Archived | Finished and abandoned goals, newest first. Opens Goal Detail read-only |

## Layout

```
src/
  lib/          pure functions — no React, no DB
  shared/       db, types, theme, generic UI
  features/
    goals/      goal CRUD, the three goal screens
    checkins/   check-in writes and reads
    home/       dashboard, orchestrates goals + checkins
  navigation/   the native-stack
```

Dependency rule: features import from `lib/` and `shared/`, never from each other. `home` is the one exception — it's the orchestrator and reads both `goals` and `checkins`.

Two rules that keep dates from drifting:

- No `new Date()` in a component. Use `useToday()`.
- No derived-value math in a component. `lib/streak.ts` owns end dates, days-left, and streaks, and the same functions drive both rendering and the status writes — so they can't disagree.

### Dates

Days are `YYYY-MM-DD` in local time; timestamps are ISO. Never mix the two. `endDate` is the **last day inside** the goal window (`started_at + duration - 1`), which is also the last circle in the grid.

## Data

```sql
goals(id, title, started_at, duration_days, restarted_count,
      replaces_goal_id, status, archived_at, created_at)
checkins(id, goal_id, date, created_at)   -- UNIQUE(goal_id, date)
```

`status` is one of `active` / `done` / `archived`. Home queries `status='active' AND archived_at IS NULL`.

There is no migration tooling. **Changing the schema means reinstalling the app** on the phone so the DB is recreated.

## Backup

The share button on Home exports the raw SQLite file. Keep it somewhere safe —
it is the only copy of your history.

To restore, copy the file back to the app's `SQLite/streakly.db` with the app
closed. There is no in-app restore.

## Testing

`lib/` is pure and gets Jest unit tests co-located as `<name>.test.ts` — the streak edge cases are the part most likely to be subtly wrong. Screens and the DB layer are verified by hand in Expo Go.

## Docs

`PRD.md` is the source of truth for product decisions. `docs/` holds architecture, schema, design tokens, conventions, and the decision log.

## License

MIT — see `LICENSE`.

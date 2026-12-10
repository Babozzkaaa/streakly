# Streakly — Architecture

## Version 2

`App.tsx` opens the SQLite provider, and `RootNavigator` mounts one `useTracker` instance. The navigator passes its typed state and actions to the tab host and secondary screens. The hook serializes mutations and updates the live date on foreground and local-day changes. Feature screens keep form drafts and filters local. Backup validation and trend calculations live in `src/lib`.

The active feature folders cover Home, Habits, Tasks, Insights, Archive, Settings and Notifications. Shared controls and colors live in `src/shared`. See the [V2 plan](V2-IMPLEMENTATION.md) and [schema](SCHEMA.md) for implementation and migration details.

## Version 1 reference

## Directory tree

```
streakly/
├── App.tsx                        # entry: SQLiteProvider + NavigationContainer + RootNavigator
├── src/
│   ├── features/
│   │   ├── goals/                 # domain: goal + its lifecycle
│   │   │   ├── screens/           # NewGoalScreen.tsx, GoalDetailScreen.tsx
│   │   │   ├── components/        # GoalCard.tsx (reused on Home)
│   │   │   ├── hooks/             # useGoals.ts (CRUD, restart, archive)
│   │   │   └── db.ts              # goal queries: create, archive, restart
│   │   ├── checkins/              # domain: check-in + streak + grid
│   │   │   ├── components/        # HeroCheckIn.tsx, CircleGrid.tsx
│   │   │   ├── hooks/             # useCheckins.ts (check-in, dates, streak)
│   │   │   └── db.ts              # INSERT OR IGNORE, get checkins per goal
│   │   └── home/                  # orchestrator — composes goals + checkins
│   │       ├── components/        # BrandHeader.tsx, Fab.tsx
│   │       └── HomeScreen.tsx
│   ├── lib/                       # PURE logic — no React, no DB, testable
│   │   ├── streak.ts              # calcStreak, daysLeft, progress, isGoalDone, isGoalExpired
│   │   └── selectMainGoal.ts      # main-goal selection rule
│   └── shared/
│       ├── types.ts               # Goal, Checkin, GoalStatus (single source of truth)
│       ├── theme.ts               # design tokens (colors + radius)
│       ├── ui/                    # AppBar.tsx, Pill.tsx, StatCard.tsx, ConfirmModal.tsx
│       ├── hooks/                 # useToday.ts (single source of "today")
│       └── db.ts                  # init database + migrations
├── docs/                          # this documentation layer
└── PRD.md                         # product requirements
```

## Module boundaries

| Layer | May import from | Must never import from |
|---|---|---|
| `features/*` | `lib/`, `shared/`, its own `db.ts` | other `features/*` (exception: `home` orchestrates `goals` + `checkins`) |
| `lib/` | `shared/types.ts` (types only) | React, DB, hooks |
| `shared/` | nothing (leaf) | features, lib |
| `App.tsx` | shared + root navigator | features directly |

## Primary data flow

```
HomeScreen (useGoals + useCheckins)
  → feature db.ts (SQLite)
  → lib/streak.ts + lib/selectMainGoal.ts (pure)
  → finished values (daysLeft, progress, doneToday, hero progress counts)
  → rendered components (GoalCard, CircleGrid)
```

Flow for a check-in: `GoalCard` "Check In" tap → `useCheckins.checkIn(goalId, today)` → `checkins/db.ts` `INSERT OR IGNORE` → re-query → recompute → re-render.

Flow for restart/archive: `GoalDetailScreen` tap → `useGoals.restart/archive` → `goals/db.ts` transaction → navigate back → list re-query.

Flow for archived: `HomeScreen` "Archived" link → `ArchivedScreen` (`useGoals.archived` via `getArchivedGoals`) → tap → `GoalDetailScreen` read-only (`readOnly: true`).

## State

| Data | Where it lives | Rule |
|---|---|---|
| Goals + checkins | SQLite (`shared/db.ts` opens it) | only source of truth |
| Derived values (streak, days-left, progress) | never stored — computed in `lib/` on every render | rule: components never compute dates |
| "Today" | `useToday()` (single source) | never `new Date()` inline |
| UI state (form, modal) | React component state | local, ephemeral |

## "Where do I put a new X?"

| New… | Go to |
|---|---|
| New page | `src/features/<feature>/screens/` + register in root navigator |
| New API route | n/a (local-only app) |
| New shared component | `src/shared/ui/` |
| New DB query | the owning feature's `db.ts` |
| New util / pure function | `src/lib/` |

> ❓ OPEN: single-user offline model assumed (data never leaves device) — pending PRD §2.1.
> ❓ OPEN: requirement prioritisation (P0/P1/P2) pending — affects build sequencing, not structure.

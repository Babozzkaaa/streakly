# Streakly — Database Schema

## Version 2

`tracker_state` has a single row with `id = 1` and a validated, versioned JSON payload. The payload holds ordered habits and goals, date-keyed logs, tasks, archive status, notification preferences and the inbox. A write updates the full payload in a SQLite transaction. Import and demo reset replace it after confirmation.

`tracker_migrations` records the V1 import. Migration copies active and archived goals into V2 and preserves their IDs, durations and check-in history. The V1 tables also retain original restart lineage. A restart or restore of the V2 data uses the saved V2 payload.

## Version 1 tables

Source of truth: PRD §7. SQLite via expo-sqlite. Date format `YYYY-MM-DD` (local), timestamps ISO.

## Entities

### goals

```sql
CREATE TABLE goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  started_at TEXT NOT NULL,          -- ISO date YYYY-MM-DD, day the goal began
  duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 365),
  restarted_count INTEGER DEFAULT 0,
  replaces_goal_id INTEGER REFERENCES goals(id),  -- restart lineage
  status TEXT DEFAULT 'active' CHECK (status IN ('active','done','archived')),
  archived_at TEXT,                  -- ISO timestamp; NULL = still active
  created_at TEXT DEFAULT (datetime('now'))
);
```

### checkins

```sql
CREATE TABLE checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  date TEXT NOT NULL,                -- ISO date, unique per goal per day
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(goal_id, date)
);
```

## Relations & cardinality

- `goals` 1 → ∞ `checkins` (`goal_id`). One check-in per goal per day.
- `goals` 1 → 0..1 `goals` (`replaces_goal_id`). Self-reference: restart archive points to the old goal. Forms a lineage chain.

## Cascade behavior

- `checkins.goal_id` → `ON DELETE CASCADE`: deleting a goal deletes its checkins.
- **v1 rule: no hard delete.** `archive_goal` sets `status='archived'`; rows are never removed. Cascade exists only as a safety net for future features.

## Indexes

| Index | Why |
|---|---|
| `UNIQUE(goal_id, date)` | enforces one check-in per day AND serves the per-goal checkin lookup |
| `idx_goals_status` (`status`) | active-list query (`WHERE status='active' AND archived_at IS NULL`) |

## Enum values (in full)

- `goals.status`: `'active'` | `'done'` | `'archived'`
- Lifecycle: `active → done` (checked in through the final day) or `active → archived` (restart / expired / manual archive)

## Business rules the type system cannot express

- Active goal = `status='active' AND archived_at IS NULL` — enforced by the query, not the schema.
- `done` / `archived` goals stay queryable for stats but never appear on Home.
- `duration_days` is immutable once a goal is created (edit = restart/archive).
- Check-in is idempotent: `INSERT OR IGNORE` on `(goal_id, today)`.
- Restart = transaction: archive old + insert new with `replaces_goal_id = old.id`, `restarted_count = old+1`.

> ❓ OPEN: single-user offline model — no accounts, no sync tables needed (pending PRD §2.1).

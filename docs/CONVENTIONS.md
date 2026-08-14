# Streakly — Conventions

## Naming

| Thing | Rule | Example |
|---|---|---|
| Files (features) | `PascalCase.tsx` | `GoalDetailScreen.tsx` |
| Files (lib/shared) | `camelCase.ts` | `streak.ts`, `useToday.ts` |
| Folders | lowercase, feature-scoped | `features/goals/`, `shared/ui/` |
| React components | PascalCase | `GoalCard`, `ConfirmModal` |
| Hooks | `use` + PascalCase | `useGoals`, `useCheckins`, `useToday` |
| DB columns | snake_case | `duration_days`, `started_at` |
| API routes | n/a (local-only app) | — |

## API shape

No network API in v1. The only "API" is the local DB layer — feature `db.ts` modules. Rule: components never call SQLite directly; they call hooks, which call `db.ts`, which wraps the SQL.

```
HomeScreen → useGoals() → goals/db.ts → SELECT ... WHERE status='active' AND archived_at IS NULL
```

## Error handling

| Where | What |
|---|---|
| Thrown | `db.ts` (SQL errors), `lib/` (never throws — pure functions return values) |
| Caught | hooks (surface to screens) |
| User sees | inline error text (validation), modal (destructive confirm) |
| Logged | console.error only during dev; no logging layer in v1 |

Validation is double: form-level inline errors + DB CHECK constraints as backstop.

## Testing

- **What:** `lib/` pure functions get unit tests (jest). `calcStreak`, `daysLeft`, `progress`, `isGoalDone`, `isGoalExpired`, `selectMainGoal`.
- **What not:** UI components, hooks, `db.ts` — no component tests in v1.
- **Placement:** co-located `<name>.test.ts` next to the source.
- **Naming:** `describe('calcStreak', …)`, `it('keeps streak when today is unchecked', …)`.

## Forbidden patterns

- **No commented code** — hard rule, any language, any file.
- No `new Date()` inside components — always `useToday()`.
- No derived-value computation in components — always `lib/`.
- No hard DELETE on goals/checkins — archive instead.
- No editing `duration_days` after a goal is created.
- No `db.ts` SQL inside components.
- No cross-feature imports (except `home` orchestrating `goals`/`checkins`).

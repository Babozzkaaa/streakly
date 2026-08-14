# Streakly — Product Requirements Document (PRD)

**Version:** 1.0
**Status:** Locked baseline for implementation
**Source:** `blueprint.md` + deep-scan research of `dashboard.html`, `new-goal.html`, `goal-detail.html`

---

## 1. Overview & Vision

Streakly is a **personal habit-breaker / goal tracker** for quitting or stopping behaviors ("I will STOP smoking", "I will STOP scrolling after 11pm"). The user commits to a goal with a fixed duration, checks in once per day, and keeps a visible chain of circles alive. The app runs **offline-first on the user's Android phone via Expo Go** (not distributed through the Play Store).

**Design language:** monochrome minimal — white background, near-black ink, generous 20px-radius cards and 999px pills.

---

## 2. Goals & Non-Goals (v1)

### In scope
- Create a goal with a title and a custom duration (1–365 days)
- Daily check-in for the "main" goal
- Streak calculation with a forgiving rule (today not yet checked in does NOT break the streak)
- Home dashboard: hero streak, main check-in CTA, active goal list
- Goal Detail: full circle grid, metadata, Restart and Archive flows (history preserved, no hard delete)
- Auto-status transitions: `done` / `expired` evaluated when the app opens
- Restart lineage: restarting archives the old goal and creates a fresh one pointing at it

### Out of scope (v1)
- Cloud sync / accounts / auth — data is local-only
- Push notifications
- Editing a goal after it starts (duration is a locked commitment — change = restart/archive)
- Reordering or pinning goals (selection is rule-based, see §8)
- Web or tablet layouts

---

## 3. Platform & Run

- **Development:** `npx expo start` → scan QR with **Expo Go** on the phone (same LAN)
- **Distribution (future):** `eas build -p android --profile preview` → APK sent via Telegram
- **Minimum target:** Android phone, portrait, ~390pt width canvas

---

## 4. Stack & Rationale

| Decision | Choice | Why |
|---|---|---|
| Framework | Expo `blank-typescript` template | Blueprint choice; runs in Expo Go on the phone |
| Database | `expo-sqlite`, modern async API (`SQLiteProvider` / `openDatabaseAsync`) | Local SQLite; works in Expo Go; recommended current API |
| Navigation | **React Navigation `native-stack`** | Bundled & stable in Expo Go; maps 1:1 to the blueprint's explicit 3-screen structure. Expo Router rejected: restructures into `app/` with file-based conventions (deep links, web routes) this app doesn't need |
| Language | TypeScript | Compile-time safety for the SQLite schema + pure logic layer |
| Tests | Jest + `jest-expo`, unit tests for `lib/` | Streak edge cases are the riskiest logic and must be covered |
| Derived values | `lib/streak.ts` + `lib/selectMainGoal.ts` only | Screens never compute dates; single source of truth |
| UI copy | English | Matches all mockups |

---

## 5. Design System

Extracted verbatim from the HTML mockups (`shared/theme.ts`).

```ts
export const colors = {
  bg:      '#FFFFFF',
  ink:     '#101213',
  gray:    '#8A8F94',
  border:  '#E5E5E5',
  chipBg:  '#F1F1F1',
  white:   '#FFFFFF',
};
export const radius = { card: 20, pill: 999 };
```

Additional tokens observed in the mockups:
- `muted` `#55595E` — motivation quote, callout body, modal body
- `placeholder` `#C9CCCF` — input placeholders, empty circle border
- `destructive` `#C0392B` — Archive action
- `success` `#2E7D32` — "done today" check-in state on goal cards
- Empty circle border `1.5px solid #C9CCCF`; filled = `#101213` fill + border
- Typography: system font stack; hero number 64px/800; screen titles 28px/800; card titles 15px/700; labels 12px/700 uppercase with `0.1em–0.14em` letter spacing

---

## 6. Screens & Flows

Navigation stack: `Home → GoalDetail`, `Home → NewGoal`, `Home → Archived`, `Archived → GoalDetail (read-only)`.

### 6.1 Home (dashboard.html)
- **Top bar:** SafeArea row — brand "STREAKLY" (uppercase, letter-spaced) on the left, **"Archived (N)"** link on the right (opens the Archived screen; count = archived goals). Date shown as a small sub-line below the header. Clears the status bar/notch.
- **Hero (daily progress summary):** "TODAY'S PROGRESS" label, big number `{doneToday} / {total}`, sub-line `{N} goals left today` (singular-aware; `0 goals left today` when all done). No single streak number — each goal tracks its own streak/day-count on Goal Detail.
- **"Active goals" section:** one card per active goal
- **Goal card:** title, compact **"Check In"** button (outlined pill), `{N} days left` pill, sub-line `Started {date}` (+ `· Restarted {N}×` when `restarted_count > 0`), 12-circle preview row (see §8.4). Tapping the card opens Goal Detail; the Check In button checks in that goal only.
- **Check-in button states:** not done today → `Check In` (ink outline). Done today → `✓ Done` (success color, disabled, non-interactive). Tapping Check In inserts a check-in for that goal (INSERT OR IGNORE) and updates hero + circles immediately.
- **"+ New Goal"** outline pill → NewGoal
- **Empty state:** when no active goals, hero shows `0 / 0` with "Add your first goal to start tracking." + guidance + New Goal CTA

**Acceptance:**
1. Streak, days-left, and circles all derive from `lib/` — never computed in the component
2. Each goal's Check In button targets only that goal; tapping it does not navigate
3. Check-in works once per day (INSERT OR IGNORE); re-tap is a no-op
4. Hero `{doneToday} / {total}` reflects per-goal check-ins immediately after tapping
5. Header (brand + Archived link + date) sits fully below the status bar/notch

### 6.2 New Goal (new-goal.html)
- **Top bar:** back + "New Goal"
- **Label:** "What do you want to stop?"
- **Input:** text, placeholder `e.g. I will STOP smoking`
- **Hint:** "Starts today. Check in every day to keep the chain alive."
- **Label:** "Duration"
- **Preset chips:** `1 week` | `30` | `60` | `90` — tap selects (exclusive with custom)
- **Custom row:** numeric input + `days` unit — typing deselects all chips
- **Live note:** `{N}-day goal · ends {date}` computed live from selected/custom duration
- **Submit:** black pill **"Start Goal"** → persist → back Home (new goal appears in list)

**Acceptance:**
1. Duration normalization: "1 week" = 7; custom = whatever integer typed (1–365)
2. Chip vs custom is mutually exclusive; picking one clears the other
3. Inline validation: non-integer, 0, negative, >365 → error message, no save; DB CHECK is a second line of defense
4. Title required; trimmed before save

### 6.3 Goal Detail (goal-detail.html)
- **Top bar:** back + "Your Goal"
- **Meta:** `{N} days left` pill + 28px/800 title
- **Circle grid (top):** **8 responsive columns** (computed from screen width — no horizontal overflow), total circles = `duration_days`; filled = checked-in days; **last circle = ★ star** (end marker). Grid sits directly below the title.
- **Whole page scrolls** (single ScrollView) — grid → meta → callout → actions.
- **Meta rows:** Started on / Ending on / Restarted `{N}×` (via StatCard)
- **Callout:** italic on `chipBg`: "Broken the streak? It's okay — start over from RIGHT NOW."
- **"↻ Restart"** black pill → confirm bottom-sheet (not in read-only mode)
- **"Archive"** red text link → confirm bottom-sheet (not in read-only mode)
- **Read-only mode:** when opened from Archived (`readOnly: true`), the Restart/Archive actions are hidden — grid + meta + callout only

**Restart modal (from mockup):**
> **Restart this goal?**
> Current progress will be archived and a fresh 30-day goal starts today. Your history stays saved.
> [Cancel] [Restart]

**Acceptance:**
1. Grid rendered memoized (365 circles must scroll smoothly — see §8.5)
2. Restart = archive old + create new (lineage via `replaces_goal_id`), then back Home
3. Archive = status `archived`, hidden from Home, history kept
4. Both flows require confirmation; Cancel closes without side effects
5. Read-only mode (from Archived) hides Restart/Archive; shows grid + meta + callout only
6. Grid uses 8 responsive columns; no horizontal overflow on narrow screens

### 6.4 Archived (archived goals)
- **Top bar:** back + "Archived"
- **List:** one card per archived goal — title, `Started {date} · Ended {date}`, `Restarted {N}×` (or "Never restarted"), `Archived {date}`. Ordered by most recently archived first.
- **Tap a card** → Goal Detail in **read-only mode** (`readOnly: true`).
- **Empty state:** "No archived goals yet."

**Acceptance:**
1. Shows only `status='archived'` goals, newest-archived first
2. Tapping opens read-only Goal Detail; Back returns to the Archived list
3. No edit/restart/archive actions available from archived goals

---

## 7. Data Model (SQLite)

Schema matches the blueprint; additions are the `status` CHECK and one index. This is the canonical source of truth (`shared/types.ts` mirrors it).

```sql
CREATE TABLE goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  started_at TEXT NOT NULL,          -- ISO date YYYY-MM-DD
  duration_days INTEGER NOT NULL CHECK (duration_days BETWEEN 1 AND 365),
  restarted_count INTEGER DEFAULT 0,
  replaces_goal_id INTEGER REFERENCES goals(id),  -- restart lineage
  status TEXT DEFAULT 'active' CHECK (status IN ('active','done','archived')),
  archived_at TEXT,                  -- ISO timestamp; NULL = still active
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  date TEXT NOT NULL,                -- ISO date, unique per goal per day
  created_at TEXT DEFAULT (datetime('now')),
  UNIQUE(goal_id, date)
);

CREATE INDEX idx_goals_status ON goals(status);  -- active-list query
```

**Rules:**
- Active query = `WHERE status='active' AND archived_at IS NULL`
- `done` / `archived` goals stay queryable for stats but never appear on Home
- **No hard delete in v1** — archive always preserves the checkin history
- `UNIQUE(goal_id, date)` doubles as the per-goal checkin lookup index
- Dates stored as `YYYY-MM-DD` (local time, from `useToday`); timestamps as ISO

---

## 8. Core Logic Spec

### 8.1 Pure functions — `lib/streak.ts` (single source of derived values)

```ts
calcStreak(checkinDates /* Set<ISO date> */, todayISO): number
  // anchor = today IF today has a checkin; otherwise anchor = yesterday
  // count backward while each date is in checkinDates
  // RULE: an unchecked-in today does NOT break the streak (in progress until midnight)
  // broken = anchor day empty (yesterday empty AND today not checked in) → 0

daysLeft(goal, todayISO): number
  // end_date - today; may be negative (already past)

progress(goal, checkinCount): number
  // checkinCount / duration_days, clamped 0..1

isGoalDone(goal, checkinDates, todayISO): boolean
  // today > end_date && end_date ∈ checkinDates → reached the end → 'done'

isGoalExpired(goal, checkinDates, todayISO): boolean
  // today > end_date && !done → passed without finishing → 'archived'
```

### 8.2 Goal selection — `lib/selectMainGoal.ts`

```ts
selectMainGoal(activeGoals, todayISO): goal | null
  // 1. filter: end_date >= today (not yet passed)
  // 2. sort by end_date ASC (nearest deadline = priority)
  // 3. fallback if all passed: most recently created goal
```

Kept as a pure utility for potential future use (e.g., a "priority goal" highlight). **Not used on Home** — each active goal is checked in independently via its own card button (§6.1).

### 8.3 DB actions (called by hooks, never by components)

```ts
check_in_today(goalId):
  INSERT OR IGNORE INTO checkins(goal_id, date=today)

restart_goal(goalId):
  // ARCHIVE, not reset — old progress is preserved
  UPDATE goals SET status='archived', archived_at=now WHERE id=goalId
  INSERT goals(title, started_at=today, duration_days,
               restarted_count=old+1, replaces_goal_id=goalId)
  // old checkins stay on the archived goal → "longest streak ever"
  // is computable across the lineage via replaces_goal_id

archive_goal(goalId):
  UPDATE goals SET status='archived', archived_at=now WHERE id=goalId
```

### 8.4 Home circle preview (interpretation — not in blueprint)
Home card rows show **12 circles max**; when `duration_days > 12`, the row shows the first 12 (filled per checkin) — matching the mockup's 12-circle row. The **full** grid lives on Goal Detail only (365 circles are impractical in a card). Show the remaining count as `+N` if it aids clarity; exact chip is an implementation detail.

### 8.5 CircleGrid memoization (required for 365 circles)
1. `filledSet = useMemo(() => new Set(checkinDates), [checkinDates])` — never `.includes()` per item (O(n²))
2. `renderItem = React.memo(CircleItem)`; filled/star passed as **boolean props**, not fresh callbacks
3. FlatList: `keyExtractor = index.toString()`, fixed `numColumns`, `getItemLayout` (fixed circle size) → stable scroll
4. `extraData = filledSet`

### 8.6 Auto-status (on app open / list refresh)
For each goal with `status='active'`:
- `isGoalDone` → `UPDATE status='done', archived_at=now`
- `isGoalExpired` → `UPDATE status='archived', archived_at=now`

Same pure functions drive render and mutation, so they can't drift.

---

## 9. Validation & Edge Cases

| Case | Behavior |
|---|---|
| Duration 1 day | Grid = 1 circle, "1 day left" (singular), ends tomorrow |
| Duration 365 (max) | 365 circles — memoized FlatList (§8.5) |
| Duration 0 / negative / non-integer / >365 | Inline error, no save; DB CHECK backstop |
| Chip selected + custom typed | Custom wins, chips deselect (exclusive) |
| "1 week" chip | Stored as 7 (integer), not text |
| Edit duration after start | Not allowed (locked commitment) |
| Today unchecked but yesterday checked | Streak intact (forgiving rule) |
| Yesterday empty & today unchecked | Streak = 0 |
| Goal past end with final-day checkin | `done` (not archived) |
| Goal past end without final checkin | `archived` (expired) |
| All active goals expired | Main goal = most recent created; hero shows it, streak reflects reality |
| No goals at all | Empty state with New Goal CTA |
| Restart on day 1 | Archiving a goal with 0 checkins + fresh start — still allowed |
| Archive (not restart) | History kept, hidden from Home, streak lineage unaffected |

---

## 10. Testing Strategy

**Unit tests (Jest + jest-expo) — required for `lib/`:**
- `calcStreak`: today-inclusive, yesterday anchor, gap breaks, forgiving rule, zero cases
- `daysLeft`: future / today / negative
- `progress`: clamp to 0..1
- `isGoalDone` / `isGoalExpired`: boundary at `end_date`, final checkin present/absent
- `selectMainGoal`: nearest-deadline ordering, expired fallback, empty list

**Manual Expo Go checklist:**
1. Create goal → appears on Home with correct circles
2. Check in → hero number + circle updates; re-tap is no-op
3. Restart → modal → old goal archived, fresh goal starts today
4. Archive → hidden from Home; data intact (verify in DB tooling)
5. Duration edge cases: 1, 7, 365, invalid inputs
6. Streak break scenario across midnight (device date change)

---

## 11. Dev Guidelines

- Feature-based folders per blueprint §4: `features/goals`, `features/checkins`, `features/home`, `lib/`, `shared/`
- Dependency rules: `feature → lib + shared` allowed; `feature → feature` forbidden (except `home` as orchestrator reading goals/checkins); `lib/` knows nothing about React or the DB
- `shared/types.ts` is the single source for row shapes; `lib/` and feature `db.ts` import from it
- Screens render only — they receive finished values from hooks, never compute dates
- **No commented code** (hard rule — any language, any file)
- No hard delete of goal/checkin rows in v1

---

## 12. Build Order

1. Scaffold (Expo blank-typescript) + theme + navigation stack
2. SQLite init + schema (`shared/db.ts`)
3. `lib/streak.ts` + `lib/selectMainGoal.ts` (+ tests first)
4. `features/goals`: New Goal form → save to DB
5. `features/home`: goal list + hero check-in (main goal = `selectMainGoal`)
6. `features/goals`: Goal Detail — memoized circle grid + metadata + restart + archive
7. `features/checkins`: check-in flow → INSERT → grid update
8. Auto-status done/expired on open
9. Polish: empty state, confirm modals, star on last circle

---

## 13. Assumptions & Open Questions

Decisions made here that a future implementation session should honor unless product intent changes:

1. **Hero is a daily progress summary** (`{doneToday} / {total}`) — no single main goal, no streak number. Each active goal is checked in independently via its card's "Check In" button. `selectMainGoal` is retained as a pure utility but unused on Home.
2. **Home card circle row = 12-circle preview**; full grid only on Detail. Matches mockup, keeps cards practical.
3. **Motivation quote dropped from the hero** — replaced by the "N goals left today" sub-line. (Quote copy may return later.)
4. **Copy language is English** (all mockups are English).
5. **React Navigation native-stack** chosen over Expo Router for Expo Go stability + blueprint structure fit.
6. **Test framework** jest-expo with unit tests for `lib/` (user-confirmed).
7. **Home header** uses SafeArea (brand left, Archived link right, date sub-line) so nothing sits behind the notch.
8. **Archived goals are reachable** via the Home header link; archived goals open read-only (no restart/archive).

### Open for future sessions
- Whether "longest streak ever" is displayed anywhere in v1 (schema supports it via lineage)
- Exact "days left" wording for done/expired states

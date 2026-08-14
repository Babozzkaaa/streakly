# PRD Audit — Streakly

## Verdict

**usable with gaps — proceed, carrying 2 blocking gaps as OPEN markers.** The PRD names the problem, locks the scope, defines per-screen acceptance criteria, and keeps the data model consistent and internally contradiction-free. Its main weaknesses are structural — it never names the user role, presents everything as equally mandatory (nothing can be sequenced), and prescribes implementation details that belong in the architecture layer. None of the gaps prevents writing SCHEMA.md or ARCHITECTURE.md; the OPEN markers carry the load.

## Findings table

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | Problem stated before solution | **PASS** | §1 opens with "Streakly is a personal habit-breaker / goal tracker for quitting or stopping behaviors…" before any feature list |
| 2 | Users and roles are named | **FAIL** | The only "user" is the owner. "Users" / distinct roles / differing permissions are never described; the document never says the app is single-user, offline-first |
| 3 | Requirements are testable | **PARTIAL** | Acceptance criteria exist per screen (§6), but hero copy, "motivational", "feels polished", quote rotation count are qualitative ("5–10 short italic lines" is a range, not a number) |
| 4 | Scope has a negative half | **PASS** | §2 "Out of scope (v1)": cloud sync, auth, push notifications, editing after start, reordering, web/tablet |
| 5 | Acceptance criteria exist | **PASS** | §6.1–6.3, each with numbered acceptance bullets |
| 6 | Edge cases and failure states | **PARTIAL** | §9 table is strong (duration, streak break, expiration, empty state) but "offline-first" never defines offline behavior — no goal about what happens with no network / no data |
| 7 | Data is implied consistently | **PASS** | Single source of truth in §7; terms (`goal`, `checkin`, `streak`, `restart`) used consistently throughout |
| 8 | No internal contradictions | **PASS** | Dates, status lifecycle, and derived-value rules are consistent between §7, §8, and §9 |
| 9 | Prioritised | **FAIL** | §12 build order sequences *tasks* but never prioritises *requirements* — everything reads equally mandatory |
| 10 | Free of solution lock-in | **PARTIAL** | §4 locks stack (Expo, expo-sqlite, React Navigation, jest) — reasonable for this app, but §5 embeds implementation details (TS theme file, `shared/theme.ts`) and §8 embeds pure-function contracts — these belong in ARCHITECTURE.md |

## Blocking gaps

1. **Role definition** (§2): The PRD never states the single-user offline model. SCHEMA.md and ARCHITECTURE.md need to know whether to design for multi-user or single-user before writing entity relations and data-flow diagrams. → `> ❓ OPEN:` in SCHEMA.md and ARCHITECTURE.md.
2. **Prioritisation** (§12): Without a requirement priority (P0/P1/P2), the build order and acceptance tests can't be sequenced against the user's real need. → `> ❓ OPEN:` in ARCHITECTURE.md.

## Non-blocking gaps

- **Offline behavior** (§2): "offline-first" is named but the failure mode (no network, empty DB, first-run state) is never specified. Appears as "no network" in the edge-case table but never as a product behavior.
- **Hero empty state** (§6.1): now resolved — hero shows `0 / 0` with "Add your first goal to start tracking." when no active goals.
- **Archived goals unreachable** (§6.4): now resolved — archived goals are listed via the Home "Archived" link and open read-only on Detail.

## Suggested additions

- **§2.1 "User model"** — a short section declaring single-user, local-first, no accounts, data never leaves the device.
- **§3.1 "First-run experience"** — what the user sees on install (empty state copy, New Goal CTA).
- **§8.7 "Offline & data loss policy"** — what happens with no network (nothing to sync), and the deletion/restore policy for local data.
- **§9 "Failure states"** — explicit row for "no goals yet" and "all goals archived".

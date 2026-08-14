# Streakly — Design System

Monochrome minimal. Derived from the HTML mockups; the app renders light-mode only. Tokens live in `src/shared/theme.ts`.

## Color tokens

| Token | Hex | Usage |
|---|---|---|
| `bg` | `#FFFFFF` | app background, cards |
| `ink` | `#101213` | primary text, filled circles, primary buttons |
| `gray` | `#8A8F94` | secondary text, meta rows, day-label |
| `border` | `#E5E5E5` | card outlines, inputs, chip borders |
| `chipBg` | `#F1F1F1` | selected-chip background, callout background, modal buttons |
| `muted` | `#55595E` | motivation quote, callout body, modal body |
| `placeholder` | `#C9CCCF` | input placeholders, empty circle border |
| `destructive` | `#C0392B` | Archive action |
| `success` | `#2E7D32` | "done today" check-in state on goal cards |

No dark mode in v1 — single light theme only.

## Type scale

| Role | Size | Weight | Line-height | Letter-spacing |
|---|---|---|---|---|
| Hero number | 64px | 800 | 1 | 0 |
| Screen title | 28px | 800 | 1.15 | 0 |
| Button / modal title | 16–17px | 700 | 1 | 0 |
| Card title | 15px | 700 | 1 | 0 |
| Body / input | 13–15px | 400 | 1.5 | 0 |
| Meta / label | 12–13px | 400 | 1 | 0 |
| Section / brand label | 12px | 700 | 1 | 0.1–0.14em uppercase |

Font stack: system (`-apple-system`, `Segoe UI`, `Inter`, sans-serif).

## Spacing & radius

- Spacing scale: 4 / 8 / 12 / 16 / 24 / 28 / 32
- Radius: `card` 20px, `pill` 999px
- Circles: 14px (preview), grid cells aspect-ratio 1:1, gap 8px

## Core components

### Button (pill)
- **Default:** bg `ink`, text `white`, radius 999px, padding 17px, weight 700
- **Secondary:** bg `white`, text `ink`, border 1.5px `ink`
- **Disabled:** bg `gray`, text `white`, no shadow
- **Loading:** same size, spinner replaces label
- **Error:** (none — errors are inline text, not button states)

### Card
- bg `white`, border 1.5px `border`, radius 20px, padding 16–18px
- Title 15/700, meta 12 `gray`
- Header row: title (flex), **check-in button** (outlined pill, border+text `ink`, minHeight 32, padding 14/8, radius 999, label 13/700), days-left Pill

### Check-in button (on goal card)
- **Default:** border+text `ink`, radius 999, minHeight 32, label 13/700 `Check In`
- **Done:** border+text `success`, label 13/700 `✓ Done`, disabled/non-interactive

### Header (Home)
- SafeArea row: brand `STREAKLY` (ink, 16/800, letter-spacing 3.2) left; **"Archived (N)"** link (gray, 13/600) right, minHeight 32
- Date sub-line below the row (gray, 13/600). Everything clears the status bar/notch.

### Archived card (list)
- Same as Card; sub-lines: `Started {date} · Ended {date}` and `Restarted {N}×`/`Never restarted` + `Archived {date}` (gray, 12)

### CircleGrid (Goal Detail)
- **8 responsive columns** computed from screen width (`(width − 2×24 − 7×8) / 8`); no horizontal overflow
- Cells: filled = `ink` + `ink` border; empty = 1.5px `placeholder` border; final cell = `★` star
- Grid sits **below the title** (top of the page); the whole page scrolls in one ScrollView

### Pill (badge)
- radius 999px, bg `chipBg`, text `ink`, padding 3–10px, 12/600

### Input
- bg `white`, border 1.5px `border`, radius 20px, padding 16–18px, placeholder `placeholder`
- Focus: border `ink`

### Chip (duration selector)
- radius 999px, border 1.5px `border`, text `ink`, bg `white`
- **Selected:** bg `ink`, text `white`, border `ink`

### ConfirmModal (bottom sheet)
- Overlay: `rgba(16,18,19,.45)` scrim, sheet slides from bottom
- Sheet: bg `white`, radius 24px top, padding 24–20px
- Buttons: Cancel (`chipBg`, text `ink`) + Confirm (`ink`, text `white`)

### CircleGrid
- Grid of `numColumns=10`, cells aspect-ratio 1:1, gap 8px
- Empty: border 1.5px `placeholder`; filled: bg `ink` + border `ink`; final cell: star glyph `★` outline

## Accessibility floor

- Contrast: all text ≥ 4.5:1 on its background (ink-on-white passes; gray `#8A8F94` on white is 3.0:1 — reserved for secondary text only)
- Hit targets: min 44×44pt for all tappable controls
- Overlays (modal): focus moves into the sheet, `Escape`/back dismisses, trap within while open
- No keyboard-only interaction in v1 (mobile-first touch)

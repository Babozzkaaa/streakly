# Streakly

Streakly is an offline habit, timed-goal and task tracker built with Expo. Use Today for check-ins and due tasks, Habits for the Week and Month matrix, and Insights for streaks and completion trends.

## Run

Use Expo Go for SDK 58 with Node.js 22.13+ (22.x), 24.3+ (24.x), or 26+.

```bash
npm install
npm start
```

Scan the QR code using a compatible Expo Go installation on Android. The same commands support an Android emulator. Use `npm run web` for the browser build. Web hosting needs the cross-origin isolation headers in [Metro configuration](metro.config.js) to load the SQLite worker.

```bash
npm test -- --runInBand
npx tsc --noEmit
npx expo export --platform android
```

## Data and backup

The app stores records in `streakly.db` on the device. It imports V1 goals and check-ins the first time you launch V2. A fresh installation starts empty. Settings provides JSON export and restore, Archive, notification preferences and an optional demo dataset.

Goal-completion alerts appear in the app inbox. To open the Android notification appearance preview in development, start Expo with `EXPO_PUBLIC_ANDROID_PUSH_PREVIEW=1 npm start`.

## Project layout

- `src/navigation/` mounts the tracker hook and owns application routes.
- `src/features/` contains the primary tabs, editors, archive, settings and notifications.
- `src/shared/` contains the SQLite setup, state types, theme and reusable controls.
- `src/lib/` contains date, streak, analytics and validation logic with Jest tests.

See the [V2 implementation plan](docs/V2-IMPLEMENTATION.md), [database schema](docs/SCHEMA.md) and [V1 PRD](PRD.md).

## License

MIT. See [LICENSE](LICENSE).

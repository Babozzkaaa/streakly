import type { TrackerHabit } from '../shared/tracker';
import { habitCheckins, recentDays, trackerDaysLeft, trackerStreak } from './trackerStats';

const targets = [7, 14, 21, 30, 60, 90];

export function getTrackerInsights(habits: TrackerHabit[], today: string, range: 7 | 30) {
  const size = habits.length;
  const days = recentDays(today, range).map((date) => {
    const count = habits.filter((habit) => habit.logs[date] === 'done').length;
    const slips = habits.filter((habit) => habit.logs[date] === 'slip').length;
    return { date, count, slips, rate: size ? Math.round((count / size) * 100) : 0 };
  });
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const rows = habits.map((habit) => {
    const count = days.filter(({ date }) => habit.logs[date] === 'done').length;
    const rate = Math.round((count / range) * 100);
    const streak = trackerStreak(habit, today);
    const tone =
      habit.logs[today] === 'slip'
        ? 'Slipped today'
        : rate >= 75 || streak >= 7
          ? 'Strong'
          : rate < 40
            ? 'Needs nudge'
            : 'Steady';
    return { habit, count, rate, streak, tone };
  });
  const goals = habits.flatMap((habit) => {
    if (habit.kind !== 'goal' || habit.targetDays === null) return [];
    const count = habitCheckins(habit);
    const rate = Math.min(100, Math.round((count / habit.targetDays) * 100));
    const daysLeft = trackerDaysLeft(habit, today);
    return [{ habit, count, rate, daysLeft }];
  });
  const milestones = rows.flatMap(({ habit, streak }) => {
    const target = targets.find((threshold) => threshold > streak);
    return target === undefined ? [] : [{ habit, streak, target, away: target - streak }];
  });
  const middle = Math.floor(range / 2);
  const mean = (slice: typeof days) => slice.reduce((sum, day) => sum + day.rate, 0) / slice.length;
  return {
    days,
    total,
    rows,
    goals,
    consistency: size ? Math.round((total / (size * range)) * 100) : 0,
    momentum: Math.round(mean(days.slice(middle)) - mean(days.slice(0, middle))),
    best: [...rows].sort((left, right) => right.streak - left.streak)[0],
    milestone: milestones.sort((left, right) => left.away - right.away)[0] ?? null,
  };
}

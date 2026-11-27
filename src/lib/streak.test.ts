import {
  addDays,
  calcStreak,
  daysLeft,
  daysRemaining,
  endDate,
  isGoalDone,
  isGoalExpired,
  longestStreak,
} from './streak';
import type { Goal } from '../shared/types';

const TODAY = '2026-08-06';

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    id: 1,
    title: 'Test goal',
    started_at: '2026-08-01',
    duration_days: 30,
    restarted_count: 0,
    replaces_goal_id: null,
    status: 'active',
    archived_at: null,
    created_at: '2026-08-01T00:00:00',
    ...overrides,
  };
}

function set(dates: string[]): Set<string> {
  return new Set(dates);
}

describe('calcStreak', () => {
  it('counts today when today has a checkin', () => {
    const dates = set(['2026-08-04', '2026-08-05', '2026-08-06']);
    expect(calcStreak(dates, TODAY)).toBe(3);
  });

  it('counts from yesterday when today is unchecked (forgiving rule)', () => {
    const dates = set(['2026-08-04', '2026-08-05']);
    expect(calcStreak(dates, TODAY)).toBe(2);
  });

  it('breaks the streak on a gap', () => {
    const dates = set(['2026-08-04', '2026-08-06']);
    expect(calcStreak(dates, TODAY)).toBe(1);
  });

  it('breaks the streak when yesterday is empty and today is unchecked', () => {
    const dates = set(['2026-08-03']);
    expect(calcStreak(dates, TODAY)).toBe(0);
  });

  it('returns 0 for no checkins', () => {
    expect(calcStreak(set([]), TODAY)).toBe(0);
  });

  it('returns 1 for a single checkin today', () => {
    expect(calcStreak(set([TODAY]), TODAY)).toBe(1);
  });

  it('returns 1 for a single checkin yesterday', () => {
    expect(calcStreak(set(['2026-08-05']), TODAY)).toBe(1);
  });
});

describe('daysLeft', () => {
  const goal = makeGoal({ started_at: '2026-08-01', duration_days: 30 });

  it('counts today as one of the remaining days', () => {
    expect(daysLeft(goal, '2026-08-06')).toBe(25);
  });

  it('is 1 on the last day', () => {
    expect(daysLeft(goal, '2026-08-30')).toBe(1);
  });

  it('is 0 the day after the goal window', () => {
    expect(daysLeft(goal, '2026-08-31')).toBe(0);
  });

  it('is 1 day for a 1-day goal started today', () => {
    expect(daysLeft(makeGoal({ started_at: TODAY, duration_days: 1 }), TODAY)).toBe(1);
  });
});

describe('isGoalDone / isGoalExpired', () => {
  const goal = makeGoal({ started_at: '2026-08-01', duration_days: 30 });

  it('neither before the end date', () => {
    expect(isGoalDone(goal, set([]), '2026-08-20')).toBe(false);
    expect(isGoalExpired(goal, set([]), '2026-08-20')).toBe(false);
  });

  it('neither on the end date itself', () => {
    expect(isGoalDone(goal, set(['2026-08-30']), '2026-08-30')).toBe(false);
    expect(isGoalExpired(goal, set([]), '2026-08-30')).toBe(false);
  });

  it('done when the last grid day was checked in', () => {
    expect(isGoalDone(goal, set(['2026-08-30']), '2026-08-31')).toBe(true);
    expect(isGoalExpired(goal, set(['2026-08-30']), '2026-08-31')).toBe(false);
  });

  it('expired when the last grid day was missed', () => {
    expect(isGoalDone(goal, set(['2026-08-29']), '2026-08-31')).toBe(false);
    expect(isGoalExpired(goal, set(['2026-08-29']), '2026-08-31')).toBe(true);
  });
});

describe('date helpers', () => {
  it('endDate is the last day inside the goal window', () => {
    const goal = makeGoal({ started_at: '2026-08-01', duration_days: 30 });
    expect(endDate(goal)).toBe('2026-08-30');
  });

  it('a 1-day goal starts and ends the same day', () => {
    const goal = makeGoal({ started_at: TODAY, duration_days: 1 });
    expect(endDate(goal)).toBe(TODAY);
  });

  it('the grid last cell equals endDate', () => {
    const goal = makeGoal({ started_at: '2026-08-01', duration_days: 30 });
    expect(addDays(goal.started_at, goal.duration_days - 1)).toBe(endDate(goal));
  });

  it('addDays crosses month and year boundaries', () => {
    expect(addDays('2026-08-31', 1)).toBe('2026-09-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('longestStreak', () => {
  it('is 0 for no checkins', () => {
    expect(longestStreak(set([]))).toBe(0);
  });

  it('is 1 for a single checkin', () => {
    expect(longestStreak(set(['2026-08-06']))).toBe(1);
  });

  it('returns the longest run, not the most recent', () => {
    const dates = set([
      '2026-08-01',
      '2026-08-02',
      '2026-08-03',
      '2026-08-04',
      '2026-08-10',
      '2026-08-11',
    ]);
    expect(longestStreak(dates)).toBe(4);
  });

  it('counts a run that crosses a month boundary', () => {
    const dates = set(['2026-08-30', '2026-08-31', '2026-09-01']);
    expect(longestStreak(dates)).toBe(3);
  });

  it('is unaffected by insertion order', () => {
    const dates = set(['2026-08-03', '2026-08-01', '2026-08-02']);
    expect(longestStreak(dates)).toBe(3);
  });
});

describe('slip semantics', () => {
  it('breaks the current streak but preserves the earlier best', () => {
    const clean = set([
      '2026-08-01',
      '2026-08-02',
      '2026-08-03',
      '2026-08-05',
      '2026-08-06',
    ]);
    expect(calcStreak(clean, '2026-08-06')).toBe(2);
    expect(longestStreak(clean)).toBe(3);
  });

  it('a slip today leaves yesterday-anchored streak intact', () => {
    const clean = set(['2026-08-04', '2026-08-05']);
    expect(calcStreak(clean, '2026-08-06')).toBe(2);
  });
});

describe('daysRemaining', () => {
  const goal = makeGoal({ started_at: '2026-08-01', duration_days: 40 });

  it('drops by one once today is checked in', () => {
    expect(daysRemaining(goal, '2026-08-01', false)).toBe(40);
    expect(daysRemaining(goal, '2026-08-01', true)).toBe(39);
  });

  it('reaches zero when the final day is checked in', () => {
    expect(daysRemaining(goal, '2026-09-09', false)).toBe(1);
    expect(daysRemaining(goal, '2026-09-09', true)).toBe(0);
  });
});

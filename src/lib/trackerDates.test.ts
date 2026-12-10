import { dueDateFor, dueLabel } from './trackerDates';

describe('tracker dates', () => {
  it('converts due buckets from local calendar dates', () => {
    expect(dueDateFor('2026-12-31', 'Today')).toBe('2026-12-31');
    expect(dueDateFor('2026-12-31', 'Tomorrow')).toBe('2027-01-01');
    expect(dueDateFor('2026-12-31', 'This week')).toBe('2027-01-07');
  });

  it('labels dates relative to today', () => {
    expect(dueLabel('2026-12-08', '2026-12-08')).toBe('Today');
    expect(dueLabel('2026-12-09', '2026-12-08')).toBe('Tomorrow');
    expect(dueLabel('2026-12-10', '2026-12-08')).toBe('This week');
    expect(dueLabel('2026-12-16', '2026-12-08')).toBe('2026-12-16');
  });
});

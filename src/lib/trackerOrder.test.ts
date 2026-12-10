import { moveTo, reorder } from './trackerOrder';

describe('reorder', () => {
  it('moves visible records in their visible slots and leaves filtered and archived records in place', () => {
    const records = [{ id: 'a' }, { id: 'hidden' }, { id: 'b', archivedAt: '2026-12-01' }, { id: 'c' }];
    expect(reorder(records, 'a', 1, ['a', 'c']).map(({ id }) => id)).toEqual(['c', 'hidden', 'b', 'a']);
  });
});

describe('moveTo', () => {
  it('drops after a lower target while preserving filtered and archived slots', () => {
    const records = [
      { id: 'a' },
      { id: 'hidden' },
      { id: 'b', archivedAt: '2026-12-01' },
      { id: 'c' },
      { id: 'd' },
    ];
    expect(moveTo(records, 'a', 'd', ['a', 'c', 'd']).map(({ id }) => id)).toEqual([
      'c', 'hidden', 'b', 'd', 'a',
    ]);
  });

  it('does nothing when either item is absent from the visible order', () => {
    const records = [{ id: 'a' }, { id: 'b' }];
    expect(moveTo(records, 'a', 'missing')).toBe(records);
    expect(moveTo(records, 'a', 'b', ['b'])).toBe(records);
  });

  it('drops before an upper target', () => {
    expect(moveTo([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 'c', 'a').map(({ id }) => id))
      .toEqual(['c', 'a', 'b']);
  });
});

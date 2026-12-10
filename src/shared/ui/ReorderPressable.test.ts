import { nearestReorderTarget } from './ReorderPressable';

describe('nearestReorderTarget', () => {
  const rows = [
    { id: 'a', top: 0, bottom: 40 },
    { id: 'b', top: 48, bottom: 96 },
    { id: 'c', top: 104, bottom: 164 },
  ];

  it('chooses the nearest other measured row center', () => {
    expect(nearestReorderTarget(rows, 'a', 130)).toBe('c');
    expect(nearestReorderTarget(rows, 'c', 65)).toBe('b');
  });

  it('keeps the row in place until it crosses the midpoint to its neighbor', () => {
    expect(nearestReorderTarget(rows, 'a', 41)).toBeUndefined();
  });

  it('returns no target for a single row', () => {
    expect(nearestReorderTarget([rows[0]], 'a', 20)).toBeUndefined();
  });
});

import { pendingMigrations } from './migrations';

describe('pendingMigrations', () => {
  it('runs every migration on a fresh database', () => {
    expect(pendingMigrations(0, 3)).toEqual([0, 1, 2]);
  });

  it('runs only the new ones on an existing database', () => {
    expect(pendingMigrations(2, 3)).toEqual([2]);
  });

  it('runs nothing when already up to date', () => {
    expect(pendingMigrations(3, 3)).toEqual([]);
  });

  it('runs nothing when the database is newer than the app', () => {
    expect(pendingMigrations(5, 3)).toEqual([]);
  });
});

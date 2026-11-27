export function pendingMigrations(
  currentVersion: number,
  total: number,
): number[] {
  const indexes: number[] = [];
  for (let index = currentVersion; index < total; index += 1) {
    indexes.push(index);
  }
  return indexes;
}

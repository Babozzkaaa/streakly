export function reorder<T extends { id: string; archivedAt?: string }>(
  list: T[],
  id: string,
  direction: -1 | 1,
  visibleIds?: string[],
): T[] {
  const slots = [
    ...new Set(visibleIds ?? list.filter((item) => !item.archivedAt).map((item) => item.id)),
  ].filter((key) => list.some((item) => item.id === key && !item.archivedAt));
  const ordered = [...slots];
  const from = ordered.indexOf(id);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= ordered.length) return list;
  [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
  const replacement = new Map(slots.map((slot, index) => [slot, ordered[index]]));
  return list.map((item) =>
    replacement.has(item.id)
      ? list.find((candidate) => candidate.id === replacement.get(item.id))!
      : item,
  );
}

export function moveTo<T extends { id: string; archivedAt?: string }>(
  list: T[],
  id: string,
  targetId: string,
  visibleIds?: string[],
): T[] {
  const slots = [...new Set(visibleIds ?? list.filter((item) => !item.archivedAt).map((item) => item.id))]
    .filter((key) => list.some((item) => item.id === key && !item.archivedAt));
  const from = slots.indexOf(id);
  const to = slots.indexOf(targetId);
  if (from < 0 || to < 0 || from === to) return list;
  const ordered = [...slots];
  ordered.splice(from, 1);
  ordered.splice(ordered.indexOf(targetId) + Number(from < to), 0, id);
  const replacement = new Map(slots.map((slot, index) => [slot, ordered[index]]));
  const byId = new Map(list.map((item) => [item.id, item]));
  return list.map((item) => replacement.has(item.id) ? byId.get(replacement.get(item.id)!)! : item);
}

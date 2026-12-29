/**
 * Flips one row, and gives the rows between it and `anchorId` the same state.
 * Without an anchor, or if the anchor is no longer listed, only the one row changes.
 */
export function toggleRows(
  selected: ReadonlySet<string>,
  orderedIds: string[],
  id: string,
  anchorId: string | null = null,
): Set<string> {
  const ends = [id, anchorId ?? id].map((end) => orderedIds.indexOf(end));
  const affected = new Set(
    ends.includes(-1) ? [id] : orderedIds.slice(Math.min(...ends), Math.max(...ends) + 1),
  );
  return selected.has(id)
    ? new Set([...selected].filter((other) => !affected.has(other)))
    : new Set([...selected, ...affected]);
}

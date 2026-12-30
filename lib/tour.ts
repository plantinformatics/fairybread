export type Rect = { x: number; y: number; width: number; height: number };

/** The smallest rectangle around every visible one, or null if none are visible. */
export function unionRects(rects: Rect[]): Rect | null {
  const visible = rects.filter(({ width, height }) => width > 0 && height > 0);
  if (visible.length === 0) return null;
  const x = Math.min(...visible.map((rect) => rect.x));
  const y = Math.min(...visible.map((rect) => rect.y));
  return {
    x,
    y,
    width: Math.max(...visible.map((rect) => rect.x + rect.width)) - x,
    height: Math.max(...visible.map((rect) => rect.y + rect.height)) - y,
  };
}

export function isSameRect(a: Rect | null, b: Rect | null): boolean {
  if (!a || !b) return a === b;
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

/** Index of the closest step before (-1) or after (1) `from` that can be shown, or null at either end. */
export function adjacentStep<Step>(
  steps: Step[],
  from: number,
  direction: 1 | -1,
  canShow: (step: Step) => boolean,
): number | null {
  for (let index = from + direction; index >= 0 && index < steps.length; index += direction) {
    if (canShow(steps[index])) return index;
  }
  return null;
}

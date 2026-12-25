import type { Card } from "../core/model";

function contains(frame: Card, c: Card) {
  return (
    c.x >= frame.x &&
    c.y >= frame.y &&
    c.x + c.width <= frame.x + frame.width &&
    c.y + c.height <= frame.y + frame.height
  );
}

// Resolve containment before changing coordinates. Nested selections move once.
export function moveCards(
  cards: Card[],
  ids: string[],
  dx: number,
  dy: number,
) {
  const selected = new Set(ids);
  const frames = cards.filter(
    (c) => c.kind === "frame" && !c.locked && selected.has(c.id),
  );
  const fixed = cards.filter((c) => c.kind === "frame" && c.locked);
  const moving = cards.filter(
    (c) =>
      !c.locked &&
      (selected.has(c.id) || frames.some((f) => contains(f, c))) &&
      !fixed.some((f) => contains(f, c)),
  );
  for (const c of moving) {
    c.x += dx;
    c.y += dy;
  }
}
export function protectedCards(cards: Card[]) {
  const fixed = cards.filter((c) => c.kind === "frame" && c.locked);
  return new Set(
    cards
      .filter((c) => c.locked || fixed.some((f) => contains(f, c)))
      .map((c) => c.id),
  );
}

export function guides(moving: Card, others: Card[], zoom: number) {
  const result: { x?: number; y?: number } = {};
  for (const axis of ["x", "y"] as const) {
    const size = (c: Card) =>
      axis === "x" ? c.width : c.collapsed ? 52 : c.height;
    let best = 4 / zoom;
    for (const c of others) {
      if (
        c.id === moving.id ||
        (moving.kind === "frame" && contains(moving, c))
      )
        continue;
      for (const fraction of [0, 0.5, 1]) {
        const line = c[axis] + size(c) * fraction;
        const delta = Math.abs(line - moving[axis] - size(moving) * fraction);
        if (delta < best) {
          result[axis] = line;
          best = delta;
        }
      }
    }
  }
  return result;
}

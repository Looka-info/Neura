import { it, expect } from "vitest";
import { board, card, id } from "../core/model";
import { History } from "./history";
import { arrange } from "./Layout";
it("previews layouts without mutation and replays a single transaction", () => {
  const b = board(),
    h = new History();
  b.cards = [card(id(), 15, 20), card(id(), 300, 600), card(id(), 90, 4)];
  const old = structuredClone(b);
  for (const mode of [
    "Tree",
    "Hierarchical",
    "Vertical",
    "Horizontal",
    "Radial",
    "Force-directed",
    "Grid",
  ] as const) {
    const next = arrange(b, mode);
    expect(b).toEqual(old);
    expect(
      next.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y)),
    ).toBe(true);
    h.record(b);
    b.cards = next;
    h.go(b);
    expect(b).toEqual(old);
    h.go(b, true);
    expect(b.cards).toEqual(next);
    h.go(b);
  }
});

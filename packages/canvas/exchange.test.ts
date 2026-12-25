import { it, expect } from "vitest";
import { fromCanvas, toCanvas } from "./exchange";
import { demo } from "../../apps/web/src/demo";
it("exchanges text placements and connected edges", () => {
  const v = demo(),
    raw = toCanvas(v, v.boards[0]),
    { b, notes } = fromCanvas("Lab", raw);
  expect(notes.map((n) => n.body)).toEqual(
    v.notes.slice(0, 8).map((n) => n.body),
  );
  expect(b.edges).toHaveLength(7);
  expect(() => fromCanvas("Bad", { nodes: [], edges: raw.edges })).toThrow();
});

import { expect, test } from "vitest";
import { card } from "../core/model";
import { moveCards, guides, protectedCards } from "./movement";
test("nested frames carry selected and unselected children once, respecting locks", () => {
  const outer = { ...card("a", -100, -100, "frame"), width: 800, height: 600 },
    inner = { ...card("b", 0, 0, "frame"), width: 400, height: 300 },
    child = card("c", 10, 10),
    other = card("d", 800, 800);
  const cards = [outer, inner, child, other];
  moveCards(cards, [outer.id, inner.id], 20, -5);
  expect(cards.map((c) => c.x)).toEqual([-80, 20, 30, 800]);
  inner.locked = true;
  expect(protectedCards(cards).has(child.id)).toBe(true);
  moveCards(cards, [outer.id, child.id], 20, -5);
  expect(cards.map((c) => c.x)).toEqual([-60, 20, 30, 800]);
});
test("guide tolerance stays constant in screen pixels", () => {
  const a = card("a", -80, 13),
    b = card("b", 500, 10);
  expect(guides(a, [b], 1)).toEqual({ y: 10 });
  expect(guides(a, [b], 2)).toEqual({});
});

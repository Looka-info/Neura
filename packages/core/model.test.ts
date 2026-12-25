import { it, expect } from "vitest";
import {
  vault,
  note,
  add,
  closeDoc,
  schema,
  board,
  card,
  removeCards,
} from "./model";
it("rejects invalid references and retains sources", () => {
  const v = vault("X"),
    b = board(),
    n = note();
  add(v, b);
  b.cards.push(card(n.id, 0, 0));
  expect(schema.safeParse(v).success).toBe(false);
  add(v, n);
  closeDoc(v, n.id);
  removeCards(b, [b.cards[0].id]);
  expect(schema.parse(v).notes).toEqual([n]);
  expect(v.active).toBe(b.id);
});

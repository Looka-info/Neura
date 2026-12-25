import { it, expect } from "vitest";
import { communities } from "./communities";
it("separates tightly linked notes and leaves isolated notes ungrouped", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g"];
  const edges = ["ab", "bc", "ca", "cd", "de", "ef", "fd", "dc", "gg"].map(
    (s) => s.split(""),
  );
  expect(communities(ids, edges)).toEqual([0, 0, 0, 1, 1, 1, -1]);
  expect(communities(ids, [])).toEqual(ids.map(() => -1));
});

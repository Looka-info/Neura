import { it, expect } from "vitest";
import { advance, parseTasks, updateTask } from "./tasks";
import { note } from "./model";
it("clamps month ends and leap dates", () => {
  expect(advance("2028-01-31", "monthly")).toBe("2028-02-29");
  expect(advance("2028-02-29", "yearly")).toBe("2029-02-28");
});
it("keeps CRLF and avoids duplicate successors", () => {
  const n = note("A", "- [ ] Read @due(2026-01-01) @repeat(weekly)\r\nNext");
  for (const state of [true, false, true]) {
    const t = parseTasks([n])[0];
    updateTask(n, t, t.title, t.fields, state);
  }
  expect(n.body).toBe(
    "- [x] Read @due(2026-01-01) @repeat(weekly)\r\n- [ ] Read @due(2026-01-08) @repeat(weekly)\r\nNext",
  );
});

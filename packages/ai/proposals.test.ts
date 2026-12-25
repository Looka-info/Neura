import { it, expect } from "vitest";
import { add, note, vault } from "../core/model";
import { propose, decide, undo } from "./proposals";
it("blocks cross-vault and stale writes, logs rejections and safely undoes", () => {
  const v = vault("A"),
    n = note("Title", "First");
  add(v, n);
  const p = propose(v, "Replace", "Draft", "Second");
  expect(() => decide(vault("B"), p, true)).toThrow();
  decide(v, p, false);
  expect(n.body).toBe("First");
  expect(v.actions![0].outcome).toBe("Rejected");
  n.body = "Meanwhile";
  expect(() => decide(v, p, true)).toThrow();
  const next = propose(v, "Append", "", "Third");
  decide(v, next, true);
  expect(n.body).toContain("Third");
  undo(v, v.actions![0].id);
  expect(n.body).toBe("Meanwhile");
});
it("does not undo over a human edit", () => {
  const v = vault("A");
  decide(v, propose(v, "Create", "Draft", "Hello"), true);
  v.notes[0].body = "Changed";
  expect(() => undo(v, v.actions![0].id)).toThrow();
  expect(v.notes[0].trash).toBeFalsy();
});

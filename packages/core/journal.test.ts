import { expect, it } from "vitest";
import { canMove, render, shift } from "./journal";
it("expands template tokens once using the selected calendar date", () => {
  expect(shift("2024-03-01", -1)).toBe("2024-02-29");
  expect(shift("2025-12-31", 1)).toBe("2026-01-01");
  expect(
    render(
      "{{date}} {{title}} {{weekday}} {{month}} {{year}} {{folder}}",
      "2024-02-29",
      "{{date}}",
      "Work",
    ),
  ).toBe("2024-02-29 {{date}} Thursday February 2024 Work");
  expect(canMove("- [ ] parent\n  - [ ] child", 3)).toBe(false);
  expect(canMove("- [ ] standalone", 3)).toBe(true);
});

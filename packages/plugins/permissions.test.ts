import { it, expect } from "vitest";
import { manifest, bundled, allowed } from "./index";
it("denies missing grants, unknown extensions and executable manifests", () => {
  expect(allowed([], "counter", "activeText")).toBe(false);
  expect(allowed(["timer"], "timer", "activeText")).toBe(false);
  expect(allowed(["other"], "other", "clock")).toBe(false);
  expect(allowed(["counter"], "counter", "activeText")).toBe(true);
  expect(
    manifest.safeParse({ ...bundled[0], script: "example.js" }).success,
  ).toBe(false);
});

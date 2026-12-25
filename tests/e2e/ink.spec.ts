import { test, expect } from "@playwright/test";
test("draw, undo, bookmark and persist a card comment", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByTitle("New canvas", { exact: true }).click();
  await p.getByTitle("Draw (D)").click();
  await p.getByTitle("Draw rect").click();
  await p.mouse.move(330, 280);
  await p.mouse.down();
  await p.mouse.move(580, 500, { steps: 6 });
  await p.mouse.up();
  await p.getByTitle("Finish drawing").click();
  const rect = p.locator(".canvas-ink rect");
  await expect(rect).toHaveCount(1);
  await p.getByTitle("Undo", { exact: true }).click();
  await expect(rect).toHaveCount(0);
  await p.getByTitle("Redo", { exact: true }).click();
  await expect(rect).toHaveCount(1);
  await p.getByTitle("Canvas bookmarks").click();
  await p.getByLabel("Bookmark name").fill("Research");
  await p.getByText("Save view").click();
  await p.keyboard.press("Escape");
  await p.getByTitle("New canvas note (N)").click();
  await p.getByLabel("Card Markdown").fill("Draft");
  await p.keyboard.press("Escape");
  await p.locator(".tile").click({ button: "right" });
  await p.getByLabel("Card comment").fill("Verify source");
  await p.getByText("Comment", { exact: true }).click();
  await p.keyboard.press("Escape");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(rect).toHaveCount(1);
  await p.getByTitle("Comments", { exact: true }).click();
  await expect(p.getByText("Verify source")).toBeVisible();
  await p.keyboard.press("Escape");
  await p.getByTitle("Canvas bookmarks").click();
  await p.getByText(/Research ·/).click();
  await expect(p.locator(".zoom")).toContainText("100%");
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/ink.png" });
});

test("drawing-only exports retain geometry across erase and reload", async ({
  page: p,
}) => {
  await p.goto("/");
  for (const label of ["Create a vault", "Open workspace"])
    await p.getByText(label).click();
  const click = (title: string) => p.getByTitle(title, { exact: true }).click();
  await click("New canvas");
  await p.mouse.move(520, 350);
  await p.mouse.down({ button: "middle" });
  await p.mouse.move(820, 650, { steps: 10 });
  await p.mouse.up({ button: "middle" });
  await click("Draw (D)");
  for (const [i, tool] of ["rect", "circle", "pen", "line"].entries()) {
    await click("Draw " + tool);
    await p.mouse.move(430 + i * 180, 320);
    await p.mouse.down();
    await p.mouse.move(340 + i * 180, 248, { steps: 5 });
    await p.mouse.up();
  }
  await click("Draw erase");
  await p.mouse.click(745, 284);
  await expect(p.locator(".canvas-ink polyline")).toHaveCount(1);
  await click("Finish drawing");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.locator(".canvas-ink ellipse")).toHaveCount(1);
  await click("Canvas settings");
  for (const fmt of ["SVG", "PNG"]) {
    const event = p.waitForEvent("download");
    await p.getByText("Export simplified " + fmt).click();
    const file = await (await event).path();
    const bytes = (await import("node:fs")).readFileSync(file);
    if (fmt === "SVG") {
      const svg = bytes.toString();
      expect(svg.match(/<polyline/g)).toHaveLength(1);
      expect(svg).toContain("<ellipse");
      expect(svg.match(/<rect/g)).toHaveLength(2);
      const [x, y, w, h] = svg
        .match(/viewBox="([^"]+)"/)![1]
        .split(" ")
        .map(Number);
      expect(x).toBeLessThan(0);
      expect(y).toBeLessThan(0);
      expect(w).toBe(702);
      expect(h).toBe(144);
    } else {
      expect(bytes.readUInt32BE(16)).toBe(1404);
      expect(bytes.readUInt32BE(20)).toBe(288);
      await p.goto("data:image/png;base64," + bytes.toString("base64"));
      await p.locator("img").screenshot({ path: "test-results/ink.png" });
    }
  }
});

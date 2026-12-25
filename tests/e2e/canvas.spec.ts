import { test, expect, type Page, type Locator } from "@playwright/test";
test("create and connect two cards, persist a relationship", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByTitle("New canvas", { exact: true }).click();
  for (const [x, title] of [
    [540, "Alpha"],
    [1100, "Beta"],
  ] as const) {
    await p.mouse.dblclick(x, 460);
    await p.getByLabel("Card title").fill(title);
    await p.getByLabel("Card Markdown").fill("source " + title);
    await p.keyboard.press("Escape");
  }
  const cards = p.locator(".tile");
  const h = cards.first().locator(".react-flow__handle-right"),
    other = cards.last().locator(".react-flow__handle-left");
  const from = (await h.boundingBox())!,
    to = (await other.boundingBox())!;
  await drag(p, h, to.x - from.x, to.y - from.y);
  await expect(p.locator(".react-flow__edge")).toHaveCount(1);
  await p.mouse.dblclick((from.x + to.x) / 2 + 6, from.y + 6);
  await p.getByLabel("Relationship label").fill("explains");
  await p.keyboard.press("Escape");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByText("explains")).toBeVisible();
});
async function demo(p: Page) {
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await expect(p.locator(".tile")).toHaveCount(8);
  await p.waitForTimeout(550);
}
async function drag(p: Page, l: Locator, dx: number, dy: number) {
  const a = (await l.boundingBox())!;
  const x = a.x + a.width / 2,
    y = a.y + a.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + dx, y + dy, { steps: 12 });
  await p.mouse.up();
}
test("canvas drag, resize, shared edit, undo and removal", async ({
  page: p,
}) => {
  await demo(p);
  await expect(p.locator(".tile").first()).toBeInViewport({ ratio: 0.95 });
  if (process.env.NEURA_VISUAL)
    await expect(p).toHaveScreenshot("canvas.png", {
      maxDiffPixelRatio: 0.003,
    });
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/canvas.png" });
  const tile = p
    .locator(".tile")
    .filter({ hasText: "Machine Learning" })
    .first();
  const start = (await tile.boundingBox())!;
  await drag(p, tile.locator(".grip"), 40, 30);
  await expect
    .poll(async () => (await tile.boundingBox())!.x)
    .toBeGreaterThan(start.x + 20);
  await tile.locator(".grip").click();
  await drag(
    p,
    tile.locator(".react-flow__resize-control.bottom.right"),
    26,
    28,
  );
  await expect
    .poll(async () => (await tile.boundingBox())!.width)
    .toBeGreaterThan(start.width + 10);
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await tile.waitFor();
  await p.waitForTimeout(350);
  expect((await tile.boundingBox())!.x).toBeGreaterThan(start.x + 20);
  await tile.locator(".excerpt").click();
  await p.getByLabel("Card Markdown").fill("Changed on the canvas");
  await p.keyboard.press("Escape");
  await tile.click({ button: "right" });
  await p.getByText("Remove placement").click();
  await expect(tile).toHaveCount(0);
  await p.getByTitle("Undo", { exact: true }).click();
  await expect(tile).toHaveCount(1);
  await p.getByTitle("Redo", { exact: true }).click();
  await expect(tile).toHaveCount(0);
  await p.getByTitle("New canvas", { exact: true }).click();
  await p.getByTitle("Add existing note").click();
  await p
    .getByRole("dialog")
    .getByText("Machine Learning", { exact: true })
    .click();
  await expect(p.getByText("Changed on the canvas")).toBeVisible();
});
test("layout preview, undo and image downloads", async ({ page: p }) => {
  await demo(p);
  await p.getByTitle("Canvas settings").click();
  await p.getByText("Arrange cards").click();
  await p.getByLabel("Layout", { exact: true }).selectOption("Radial");
  await p.getByText("Apply layout").click();
  await p.getByTitle("Undo", { exact: true }).click();
  await p.getByTitle("Canvas settings").click();
  for (const format of ["PNG", "SVG"]) {
    const download = p.waitForEvent("download");
    await p.getByText("Export simplified " + format).click();
    expect((await download).suggestedFilename()).toContain(
      "." + format.toLowerCase(),
    );
  }
});

test("drag guides follow an aligned card and clear on release", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByTitle("New canvas", { exact: true }).click();
  for (const x of [530, 1040]) {
    await p.mouse.dblclick(x, 440);
    await p.getByLabel("Card Markdown").fill("Alignment");
    await p.keyboard.press("Escape");
  }
  const grip = (await p.locator(".tile .grip").first().boundingBox())!;
  const x = grip.x + 32,
    y = grip.y + 12;
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + 75, y, { steps: 10 });
  await expect(p.locator(".alignment-guide")).toHaveCount(1);
  await p.screenshot({ path: "test-results/guides.png" });
  await p.mouse.up();
  await expect(p.locator(".alignment-guide")).toHaveCount(0);
});

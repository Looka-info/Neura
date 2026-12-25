import { test, expect } from "@playwright/test";
test("import, links, rename, vault export and restore", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByText("Settings").click();
  await p.getByLabel("Import Markdown or text").setInputFiles(
    ["One", "Two"].map((x, i) => ({
      name: x + ".md",
      mimeType: "text/markdown",
      buffer: Buffer.from(i ? "[[One]]" : "Hello #test"),
    })),
  );
  await p.getByText(/Imported 2/).waitFor();
  await p.keyboard.press("Escape");
  await p.keyboard.press("Control+k");
  await p.getByPlaceholder("Find notes or canvases…").fill("tag:test");
  await p.getByRole("dialog").getByText("One", { exact: true }).click();
  await p.getByTitle("Links and properties").click();
  await expect(p.locator(".links").getByText("Two")).toBeVisible();
  await p.getByText("Rename and update links").click();
  await p.getByLabel("New title").fill("First");
  await p.getByText("Apply rename").click();
  await p.locator(".links").getByText("Two").click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "[[First]]",
  );
  await p.getByTitle("Reading mode").click();
  await p.locator(".wiki").click();
  await expect(p.getByLabel("Title", { exact: true })).toHaveValue("First");
  await p.getByText("Settings").click();
  const downloading = p.waitForEvent("download");
  await p.getByText("Export vault backup").click();
  const file = await (await downloading).path();
  await p.keyboard.press("Escape");
  await p.locator(".vault").click();
  await p.locator("#restore").setInputFiles(file);
  await p.getByText("Open workspace").click();
  await expect(p.locator(".vault")).toContainText("(restored)");
  await expect(p.getByLabel("Title", { exact: true })).toHaveValue("First");
});
test("graph and rich preview", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await p.getByText("Knowledge graph", { exact: true }).click();
  await p.locator(".graph canvas").first().waitFor();
  await p.waitForTimeout(500);
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/graph.png" });
  await p.locator("aside").getByText("New note").click();
  await p.getByTitle("Rich text draft").click();
  await p.locator(".tiptap").fill("A draft");
  await p.getByText("Apply Markdown").click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "A draft",
  );
});

import { test, expect } from "@playwright/test";
test("folder copy, trash and restore return linked placements", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  const source = p
    .locator(".folder-row")
    .getByText("AI Research", { exact: true });
  await source.click({ button: "right" });
  await p.getByText("Duplicate folder").click();
  await expect(
    p.locator(".folder-row").getByText("AI Research copy", { exact: true }),
  ).toBeVisible();
  await source.click({ button: "right" });
  await p.getByText("Delete folder", { exact: true }).click();
  await p.getByText("Move folder to trash").click();
  await expect(p.locator(".tile")).toHaveCount(0);
  await p.locator("aside").getByText("Trash").click();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await p.getByText(/Restore folder AI Research/).click();
  await p.locator("aside").getByText("AI Research Lab").click();
  await expect(p.locator(".tile")).toHaveCount(8);
});
test("apply folder styles to multiple folders and preserve them after rename", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  for (const f of ["Travel", "Reading"]) {
    await p.getByText("New folder", { exact: true }).click();
    await p.getByLabel("Folder path").fill(f);
    await p.getByText("Create folder", { exact: true }).click();
  }
  const rows = p.locator(".folder-row");
  await rows.getByText("Travel").click({ modifiers: ["Control"] });
  await rows.getByText("Reading").click();
  await p.getByText("Manage 2 selected").click();
  await p.getByTitle("Use Book icon").click();
  await p.getByLabel("Folder color #60d3ed").click();
  await expect(p.getByTitle("Use Book icon")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await p.screenshot({ path: "test-results/folder-selection.png" });
  await p.keyboard.press("Escape");
  await p.getByText("Clear", { exact: true }).click();
  await rows.getByText("Travel").click({ button: "right" });
  await p.getByText("Move up", { exact: true }).click();
  await p.getByLabel("Folder path").fill("Trips");
  await p.getByText("Move or rename").click();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(rows.first()).toContainText("Trips");
  for (const name of ["Trips", "Reading"])
    await expect(rows.getByText(name)).toHaveCSS("color", "rgb(96, 211, 237)");
  await expect(rows.locator("svg.lucide-book")).toHaveCount(2);
});

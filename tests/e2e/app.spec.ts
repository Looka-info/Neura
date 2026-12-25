import { test, expect } from "@playwright/test";
test("vault, Markdown, theme, restart and recovery", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Create a vault").waitFor();
  await p.waitForLoadState("networkidle");
  if (process.env.NEURA_VISUAL)
    await expect(p).toHaveScreenshot("welcome.png", {
      maxDiffPixelRatio: 0.003,
    });
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/welcome.png" });
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByLabel("Title", { exact: true }).fill("Field notes");
  const body = "---\nref: 1\n---\n# Water\n\n<custom />";
  await p.getByLabel("Markdown", { exact: true }).fill(body);
  await p.getByTitle("Reading mode").click();
  await expect(p.getByRole("heading", { name: "Water" })).toBeVisible();
  await p.getByText("Settings").click();
  await p.getByLabel("Theme").selectOption("light");
  await p.keyboard.press("Escape");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(body);
  await expect(p.locator("html")).toHaveAttribute("data-theme", "light");
  await p.getByTitle("Move to trash").click();
  await p.getByText("Trash", { exact: true }).click();
  await p.getByText("Restore Field notes").click();
  await p.keyboard.press("Control+k");
  await p.getByPlaceholder("Find notes or canvases…").fill("Water");
  await p.getByRole("dialog").getByText("Field notes").click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(body);
});

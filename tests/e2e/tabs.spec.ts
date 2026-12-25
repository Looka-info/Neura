import { test, expect } from "@playwright/test";
test("split editing, pinning, keyboard reorder, history and restoration", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  const add = p.locator("aside").getByText("New note"),
    title = p.getByLabel("Title", { exact: true }),
    source = p.getByLabel("Markdown", { exact: true });
  await add.click();
  await title.fill("First");
  await source.fill("First body");
  await p.getByTitle("Split view", { exact: true }).click();
  const right = p.getByLabel("Right Markdown");
  await expect(right).toHaveValue("First body");
  await right.fill("Together");
  await expect(source).toHaveValue("Together");
  await p.locator(".current").getByTitle("Pin tab").click();
  await p.keyboard.press("Control+w");
  await expect(title).toHaveValue("First");
  await add.click();
  await title.fill("Second");
  await source.fill("Unchanged");
  await p.locator(".current button").first().press("Alt+Shift+ArrowLeft");
  await expect(p.locator(".tab").nth(1)).toContainText("Second");
  await p.getByTitle("Back", { exact: true }).click();
  await expect(title).toHaveValue("First");
  await p.getByTitle("Forward", { exact: true }).click();
  await expect(title).toHaveValue("Second");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(right).toHaveValue("Together");
  await expect(source).toHaveValue("Unchanged");
  await expect(p.locator(".tab").first()).toContainText("First");
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/split.png" });
  await p.getByTitle("Close right editor").click();
  await p.locator(".current").getByTitle("Close tab").click();
  await p.keyboard.press("Control+Shift+t");
  await expect(title).toHaveValue("Second");
});

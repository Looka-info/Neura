import { test, expect } from "@playwright/test";
test("conflicting writes preserve both edits", async ({ page: p, context }) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByText("Saved locally").waitFor();
  const other = await context.newPage();
  await other.goto("/");
  const body = other.getByLabel("Markdown", { exact: true });
  await body.waitFor();
  await p.getByLabel("Markdown", { exact: true }).fill("First write");
  await p.getByText("Saved locally").waitFor();
  await body.fill("Second write");
  await expect(other.getByRole("alert")).toContainText("Another window");
  await expect(body).toHaveValue("Second write");
  await p.reload();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "First write",
  );
});
test("vault isolation, keyboard editing, extensions", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").waitFor();
  await p.keyboard.press("Control+n");
  const body = p.getByLabel("Markdown", { exact: true });
  await body.fill("/todo");
  await body.press("Enter");
  await expect(body).toHaveValue("- [ ] ");
  await body.fill("Private draft");
  await p.getByText("Settings").click();
  await p.getByText(/Word counter/).click();
  await p.keyboard.press("Escape");
  await expect(p.getByText("2 unique words")).toBeVisible();
  await p.locator(".vault").click();
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await p.locator(".tile").first().waitFor();
  await p.keyboard.press("Control+k");
  await p.getByPlaceholder("Find notes or canvases…").fill("Private draft");
  await expect(p.getByRole("dialog").getByText("Untitled")).toHaveCount(0);
  await p.keyboard.press("Escape");
  await p.locator(".vault").click();
  await p.getByRole("button", { name: "My vault" }).click();
  await expect(body).toHaveValue("Private draft");
});

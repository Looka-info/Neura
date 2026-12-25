import { test, expect } from "@playwright/test";
test("Markdown tasks and calendar persist", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("Tasks").click();
  await p.getByPlaceholder("Add a task…").fill("Read");
  await p.getByTitle("Add task").click();
  await p.getByRole("checkbox").check();
  await p.getByTitle("Open source").click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "- [x] Read",
  );
  await p.locator("aside").getByText("Calendar", { exact: true }).click();
  await p.locator(".calendar button").first().click();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByLabel("Title", { exact: true })).toHaveValue(
    /^\d{4}-\d\d-01$/,
  );
});

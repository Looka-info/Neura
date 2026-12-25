import { test, expect } from "@playwright/test";
test("task details, reminder, recurrence and persistence", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("Tasks").click();
  await p.getByPlaceholder("Add a task…").fill("Weekly review");
  await p.getByTitle("Add task").click();
  await p.getByText("Details").click();
  const modal = p.getByRole("dialog");
  await modal.getByLabel("Due").fill("2026-02-03");
  await modal.getByLabel("Repeat").selectOption("weekly");
  await modal.getByLabel("Reminder").fill("2025-01-01T09:00");
  await modal.getByText("Save task").click();
  await p.getByText("Dismiss").click();
  await p.getByRole("checkbox").check();
  await expect(p.getByText(/2026-02-10/)).toBeVisible();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByRole("checkbox")).toHaveCount(2);
});
test("property and saved database views", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByLabel("Title", { exact: true }).fill("Annual review");
  await p.getByTitle("Links and properties").click();
  await p.getByText("Add property").click();
  await p.getByLabel("Property name").fill("Stage");
  await p.getByLabel("Property type").selectOption("Status");
  await p.getByLabel("Property value").selectOption("Planned");
  await p.getByText("Save property").click();
  await p.locator("aside").getByText("Database").click();
  await expect(p.getByRole("cell", { name: "Planned" })).toBeVisible();
  for (const k of ["Gallery", "Timeline", "Calendar", "Board"]) {
    await p
      .locator(".database")
      .getByRole("button", { name: k, exact: true })
      .click();
    await expect(
      p.locator(".database").getByText("Annual review"),
    ).toBeVisible();
  }
  await p.getByLabel("group", { exact: true }).selectOption("Stage");
  await p.getByLabel("Filter records").fill("Annual review");
  await p.getByText("Save view").click();
  await p.getByLabel("View name").fill("Reviews");
  await p.getByText("Save configuration").click();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.locator(".lanes h3")).toContainText("Planned");
  await p.locator(".database").getByText("Table", { exact: true }).click();
  await p.getByLabel("Filter records").fill("");
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/database.png" });
});

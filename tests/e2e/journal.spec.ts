import { test, expect } from "@playwright/test";
test("journal dates, settings, habits, task move and review persist", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  const click = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  await click("Daily notes");
  const body = p.getByLabel("Markdown", { exact: true });
  await body.fill("- [ ] Transfer\n- [x] Finished");
  await click("Journal options");
  await p.getByLabel("Daily title pattern").fill("Log {{date}}");
  await p.getByLabel("Daily Markdown").fill("# {{title}} in {{folder}}");
  await p.getByLabel("Habits separated by commas").fill("Walk, Read");
  await click("Save journal settings");
  await click("Next day");
  await expect(body).toHaveValue(/^# Log .* in Daily$/);
  await p.getByLabel("Mood").selectOption("Good");
  await p.getByLabel("Walk").check();
  await click("Journal options");
  await click("Move Transfer");
  await p.keyboard.press("Escape");
  await expect(body).toHaveValue(/- \[ \] Transfer/);
  await click("Previous day");
  await expect(body).toHaveValue("- [x] Finished");
  await click("Next day");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByLabel("Mood")).toHaveValue("Good");
  await expect(p.getByLabel("Walk")).toBeChecked();
  await p.screenshot({ path: "test-results/journal.png" });
  await click("Weekly review");
  await expect(body).toHaveValue(/Mood Good/);
  await p.locator("aside").getByText("Daily notes").click();
  await click("Next day");
  await click("Monthly review");
  await expect(body).toHaveValue(/Habit · Walk true/);
});
test("custom templates survive restart and render without rewriting originals", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByText("Templates", { exact: true }).click();
  await p.getByText("New custom template").click();
  await p.getByLabel("Template name").fill("Sprint");
  await p.getByLabel("Destination folder").fill("Work");
  await p
    .getByLabel("Template Markdown")
    .fill("{{title}} in {{folder}} on {{date}}");
  await p.getByText("Save template", { exact: true }).click();
  await p.keyboard.press("Escape");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await p.getByText("Templates", { exact: true }).click();
  p.once("dialog", (d) => d.accept("Launch"));
  await p.getByText("Sprint", { exact: true }).click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    /^Launch in Work on \d{4}-\d{2}-\d{2}$/,
  );
});

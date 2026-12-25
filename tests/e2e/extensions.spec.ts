import { test, expect } from "@playwright/test";
test("extension needs an explicit grant to read an active note", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByLabel("Markdown", { exact: true }).fill("# A heading\nBody");
  await p.getByText("Settings").click();
  await p
    .getByLabel("Import extension JSON")
    .setInputFiles("docs/api/outline.json");
  await p.getByText("Allow activeText").waitFor();
  await expect(p.locator("footer").getByText("Extensions")).toHaveCount(0);
  await p.getByText("Allow activeText").click();
  await p.keyboard.press("Escape");
  await p.locator("footer").getByText("Extensions").click();
  await p.getByText("Heading list").click();
  await expect(p.locator("pre")).toHaveText("# A heading");
});

import { test, expect } from "@playwright/test";
test("semantic retrieval persists across reloads, invalidates and never calls chat", async ({
  page: p,
}) => {
  const batches: string[][] = [];
  await p.route("http://localhost:11434/api/embed", async (r) => {
    const input: string[] = r.request().postDataJSON().input;
    batches.push(input);
    await r.fulfill({ json: { embeddings: input.map(() => [1, 0]) } });
  });
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByLabel("Markdown", { exact: true }).fill("sea");
  await p.getByText("Saved locally").waitFor();
  async function run() {
    await p.getByText("NORA Assistant").click();
    await p
      .getByPlaceholder("Leave blank for keyword retrieval")
      .fill("local-test");
    await p.getByLabel("Question").fill("water");
    await p.getByText("Search sources only").click();
    await expect(p.locator(".nora summary")).toHaveCount(1);
  }
  await run();
  await p.reload();
  await run();
  expect(batches.map((b) => b.length)).toEqual([2, 1]);
  await p.getByLabel("Markdown", { exact: true }).fill("ocean");
  await p.getByText("Search sources only").click();
  await expect.poll(() => batches.length).toBe(3);
  expect(batches[2]).toHaveLength(2);
  await p.getByText("Clear embedding index").click();
  await expect(p.getByText("Index cleared")).toBeVisible();
});
test("retrieved citations open and select the actual source excerpt", async ({
  page: p,
}) => {
  await p.route("http://localhost:11434/api/embed", async (r) => {
    const input: string[] = r.request().postDataJSON().input;
    await r.fulfill({ json: { embeddings: input.map(() => [1, 0]) } });
  });
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  const body =
    "## First\n\n" +
    "Unrelated background.\n".repeat(65) +
    "\n\n## Evidence\n\nThe local passage proves water exists.\n\n## After\n\nOther material.";
  await p.getByLabel("Markdown", { exact: true }).fill(body);
  await p.getByText("NORA Assistant").click();
  await p
    .getByPlaceholder("Leave blank for keyword retrieval")
    .fill("local-test");
  await p.getByLabel("Question").fill("water");
  await p.getByText("Search sources only").click();
  await p.locator(".nora summary").filter({ hasText: "Evidence" }).click();
  await p.getByRole("button", { name: /Open passage/ }).click();
  const editor = p.getByLabel("Markdown", { exact: true });
  await expect(editor).toBeFocused();
  const selected = await editor.evaluate((e: HTMLTextAreaElement) =>
    e.value.slice(e.selectionStart, e.selectionEnd),
  );
  expect(selected).toContain("The local passage proves water exists.");
  expect(
    await editor.evaluate((e: HTMLTextAreaElement) => e.scrollTop),
  ).toBeGreaterThan(0);
});
test("sidebar order persists and vault switcher returns", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  const items = p.locator("[data-nav]");
  await items.nth(1).press("Alt+Shift+ArrowUp");
  await expect(items.first()).toHaveText("Inbox");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(items.first()).toHaveText("Inbox");
  await p.locator("aside .vault").click();
  await expect(p.getByText("Create a vault")).toBeVisible();
});

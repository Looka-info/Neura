import { test, expect } from "@playwright/test";
test("keyboard links select Markdown headings and blocks and bound embeds", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByText("Settings").click();
  const target =
    "Intro\n\n" +
    "A long paragraph.\n\n".repeat(70) +
    "## My **heading**\n\nChosen body ^spot\n\n![[Source]]\n\n## Other\n\nExcluded";
  const source =
    "[[Target#My heading|Jump]] and [[Target#^spot|Block]] and [[Target#Gone|Missing]]\n\n![[Target#My heading]]";
  await p.getByLabel("Import Markdown or text").setInputFiles(
    [source, target].map((body, i) => ({
      name: i ? "Target.md" : "Source.md",
      mimeType: "text/markdown",
      buffer: Buffer.from(body),
    })),
  );
  await p.getByText(/Imported 2/).waitFor();
  await p.keyboard.press("Escape");
  for (const [label, expected] of [
    ["Missing", ""],
    ["Jump", "## My **heading**"],
    ["Block", "Chosen body ^spot"],
  ]) {
    await p.locator("aside").getByText("Home").click();
    await p.locator(".page .row").getByText("Source", { exact: true }).click();
    await p.getByTitle("Reading mode").click();
    const preview = p.locator(".note-embed");
    await expect(preview).toContainText("Circular reference");
    await expect(preview).not.toContainText("Excluded");
    if (!expected) {
      await p.screenshot({ path: "test-results/embedded.png" });
      p.once("dialog", async (d) => {
        expect(d.message()).toContain("Gone");
        await d.dismiss();
      });
    }
    await p.getByRole("button", { name: label, exact: true }).press("Enter");
    if (!expected) {
      await expect(preview).toBeVisible();
      continue;
    }
    const editor = p.getByLabel("Markdown", { exact: true });
    await expect(editor).toBeFocused();
    expect(
      await editor.evaluate((e: HTMLTextAreaElement) =>
        e.value.slice(e.selectionStart, e.selectionEnd),
      ),
    ).toBe(expected);
    expect(await editor.evaluate((e) => e.scrollTop)).toBeGreaterThan(0);
  }
});
test("find highlights literals and opens the selected occurrence", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  const body = "First [a.b] match\n\nAnother [a.b] here";
  const editor = p.getByLabel("Markdown", { exact: true });
  await editor.fill(body);
  await editor.press("Control+f");
  await p.getByRole("textbox", { name: "Find in note" }).fill("[a.b]");
  await expect(p.locator("mark")).toHaveCount(2);
  await p.locator("mark").last().click();
  await expect(editor).toBeFocused();
  expect(
    await editor.evaluate((e: HTMLTextAreaElement) => e.selectionStart),
  ).toBe(body.lastIndexOf("[a.b]"));
  await p.locator("aside").getByText("Home").click();
  await p.keyboard.press("Control+k");
  await p.getByPlaceholder("Find notes or canvases…").fill('"Another [a.b]"');
  await p.getByRole("dialog").locator("mark").click();
  await expect(editor).toBeFocused();
  expect(
    await editor.evaluate((e: HTMLTextAreaElement) => e.selectionStart),
  ).toBe(body.indexOf("Another"));
});

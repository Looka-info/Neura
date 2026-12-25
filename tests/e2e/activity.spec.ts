import { test, expect } from "@playwright/test";
test("Home derives activity and prepares an unsent briefing", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.getByText("Settings").click();
  await p.getByLabel("Import Markdown or text").setInputFiles(
    ["One", "Two"].map((name, i) => ({
      name: name + ".md",
      mimeType: "text/markdown",
      buffer: Buffer.from(
        i ? "[[One]]\n- [ ] Prepare slides\n- [x] Completed" : "Source",
      ),
    })),
  );
  await p.getByText(/Imported 2/).waitFor();
  await p.keyboard.press("Escape");
  await p.locator("aside").getByText("Home").click();
  const activity = p.getByLabel("Knowledge activity");
  await expect(activity).toContainText("Two → One");
  await expect(activity).toContainText("Prepare slides");
  await expect(activity).not.toContainText("Completed");
  await p.screenshot({ path: "test-results/activity.png" });
  const sent: string[] = [];
  p.on("request", (req) => {
    if (req.method() === "POST") sent.push(req.url());
  });
  await activity.getByText("Draft daily briefing with NORA").click();
  await expect(p.getByLabel("Question", { exact: true })).toHaveValue(
    /daily briefing.*1 open/,
  );
  expect(sent).toEqual([]);
});

import { test, expect } from "@playwright/test";
test("NORA is off by default, recovers from failure and attaches a passage", async ({
  page: p,
}) => {
  let requests = 0;
  await p.route("http://localhost:11434/api/chat", async (route) => {
    requests++;
    const input = route.request().postDataJSON().messages[0].content;
    expect(input).toContain("Cyan water");
    await route.fulfill({
      status: requests === 1 ? 429 : 200,
      contentType: "application/x-ndjson",
      body: '{"message":{"content":"Water [1]"}}\n',
    });
  });
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByLabel("Markdown", { exact: true }).fill("Cyan water");
  await p.keyboard.press("Control+j");
  await p.getByPlaceholder("Installed Ollama model").fill("fixture");
  await p.getByLabel("Question").fill("What color?");
  expect(requests).toBe(0);
  await p.getByText("Send to Ollama").click();
  await expect(p.getByRole("alert")).toContainText("Rate limited");
  await p.getByText("Send to Ollama").click();
  await expect(p.locator(".nora .prose")).toContainText("Water [1]");
  await p.locator(".nora summary").click();
  await expect(p.locator(".nora details")).toContainText("Cyan water");
  await p.getByText("Open passage").click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "Cyan water",
  );
});

test("NORA review requires approval and can undo after restart", async ({
  page: p,
}) => {
  await p.route("http://localhost:11434/api/chat", (r) =>
    r.fulfill({ json: { message: { content: "New draft" } } }),
  );
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  const body = p.getByLabel("Markdown", { exact: true });
  await body.fill("Human source");
  await p.getByText("NORA Assistant").click();
  await p.getByPlaceholder("Installed Ollama model").fill("fixture");
  await p.getByLabel("Question").fill("Rewrite");
  await p.getByText("Send to Ollama").click();
  await p.getByText("Preview replace").click();
  await expect(body).toHaveValue("Human source");
  await p.getByText("Reject", { exact: true }).click();
  await expect(body).toHaveValue("Human source");
  await p.getByText("Preview append").click();
  await p.getByText("Approve change").click();
  await expect(body).toHaveValue(/New draft/);
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await p.getByText("NORA Assistant").click();
  await p.getByText("Action history").click();
  await p.getByText("Undo append").click();
  await expect(body).toHaveValue("Human source");
});

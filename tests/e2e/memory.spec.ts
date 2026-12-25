import { test, expect } from "@playwright/test";
test("memory requires explicit inclusion and chat can be deleted", async ({
  page: p,
}) => {
  const sent: string[] = [];
  await p.route("http://localhost:11434/api/chat", (r) => {
    sent.push(r.request().postDataJSON().messages[0].content);
    return r.fulfill({ json: { message: { content: "A saved answer" } } });
  });
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p.getByLabel("Markdown", { exact: true }).fill("Study");
  await p.getByText("NORA Assistant").click();
  await p.getByText("Manage memory").click();
  await p.getByText("New memory").click();
  await p.getByLabel("Memory text").fill("Blue notebook");
  await p.getByText("Save memory").click();
  await p.keyboard.press("Escape");
  await p.getByPlaceholder("Installed Ollama model").fill("fixture");
  await p.getByLabel("Question").fill("What?");
  await p.getByText("Send to Ollama").click();
  await p.getByText("A saved answer").waitFor();
  expect(sent[0]).not.toContain("Blue notebook");
  await p.getByLabel("Blue notebook").check();
  await p.getByLabel("Save conversation locally").check();
  await p.getByText("Send to Ollama").click();
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]).toContain("Blue notebook");
  await expect(p.getByText("Manage memory")).toBeEnabled();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await p.getByText("NORA Assistant").click();
  await p.getByText("Manage memory").click();
  await p.locator("[role=dialog] summary").click();
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/memory.png" });
  await p.getByText("Delete conversation").click();
  await p.getByText("Delete memory").click();
  await expect(p.locator("[role=dialog] summary")).toHaveCount(0);
});

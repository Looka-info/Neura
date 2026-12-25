import { test, expect } from "@playwright/test";
test("mind map proposal waits for approval and undoes as one operation", async ({
  page: p,
}) => {
  await p.route("http://localhost:11434/api/chat", (r) =>
    r.fulfill({
      json: {
        message: {
          content: JSON.stringify({
            edges: [{ from: 0, to: 1, label: "learns" }],
          }),
        },
      },
    }),
  );
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await expect(p.locator(".tile")).toHaveCount(8);
  await p.locator(".grip").nth(0).click();
  await p
    .locator(".grip")
    .nth(1)
    .click({ modifiers: ["Control"] });
  await p.getByText("Mind map").click();
  await p.getByLabel("Installed Ollama model").fill("fixture");
  await p.getByText("Generate proposal").click();
  await p.getByText("Add map to canvas").waitFor();
  await expect(p.locator(".tile")).toHaveCount(8);
  await p.getByText("Add map to canvas").click();
  await expect(p.locator(".tile")).toHaveCount(10);
  await p.getByTitle("Undo", { exact: true }).click();
  await expect(p.locator(".tile")).toHaveCount(8);
});

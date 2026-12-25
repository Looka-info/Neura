import { test, expect } from "@playwright/test";
test("math, code, diagrams and unsupported source round trip", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  const text =
    "Area $A=\\pi r^2$\n\n~~~ts\nconst count = 2\n~~~\n\n~~~mermaid\nflowchart LR\n A --> B\n~~~\n\n~~~mermaid\nunsupported content\n~~~";
  await p.getByLabel("Markdown", { exact: true }).fill(text);
  await p.getByTitle("Reading mode").click();
  await expect(p.locator(".katex-html")).toBeVisible();
  await expect(p.locator("pre.highlight")).toContainText("count");
  await expect(p.getByAltText("Mermaid diagram")).toBeVisible({
    timeout: 20000,
  });
  await expect(p.getByText("unsupported content")).toBeVisible();
  if (process.env.NEURA_DOCS)
    await p.screenshot({ path: "docs/user-guide/rendering.png" });
  await p.getByTitle("Markdown source").click();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(text);
});

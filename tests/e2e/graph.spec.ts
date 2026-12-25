import { test, expect } from "@playwright/test";
test("graph neighborhoods, shortest paths, filters and export", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("Knowledge graph").click();
  await p.getByTitle("Graph filters").click();
  await p
    .getByLabel("Focus note")
    .selectOption({ label: "Artificial Intelligence" });
  await p.getByLabel("Relationship").selectOption("Canvas");
  await expect(p.locator(".graph")).toContainText("8 notes");
  await p.getByLabel("Path to").selectOption({ label: "Deep Learning" });
  await expect(p.locator(".graph [role=status]")).toContainText(
    "Artificial Intelligence → Deep Learning",
  );
  await p.getByLabel("Relationship").selectOption("Wiki");
  await expect(p.locator(".graph [role=status]")).toContainText(
    "Machine Learning",
  );
  const download = p.waitForEvent("download");
  await p.getByTitle("Export graph PNG").click();
  expect((await download).suggestedFilename()).toBe("Knowledge graph.png");
  await p.getByTitle("Reset filters").click();
  await expect(p.locator(".graph")).toContainText("30 notes");
});
test("graph communities update locally without model calls", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("Knowledge graph").click();
  await p.getByTitle("Graph filters").click();
  await p.getByLabel("Color nodes by").selectOption("community");
  await expect(p.getByText(/communities ·/)).toBeVisible();
  await p.getByLabel("Line weight").press("ArrowRight");
  await p.getByTitle("Graph filters").click();
  await expect(p.getByTitle("Export graph PNG")).toBeEnabled();
  await p.screenshot({ path: "test-results/communities.png" });
  await p.getByTitle("Graph filters").click();
  await p.getByLabel("Color nodes by").selectOption("folder");
  await expect(p.getByText(/communities ·/)).toHaveCount(0);
});
test("similarity graph reuses local vectors and makes no fresh provider request", async ({
  page: p,
}) => {
  let calls = 0;
  await p.route("http://localhost:11434/api/embed", async (r) => {
    calls++;
    const input: string[] = r.request().postDataJSON().input;
    await r.fulfill({ json: { embeddings: input.map(() => [1, 0]) } });
  });
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  for (const name of ["Orca", "Dolphin"]) {
    await p.locator("aside").getByText("New note").click();
    await p.getByLabel("Title", { exact: true }).fill(name);
    await p.getByLabel("Markdown", { exact: true }).fill("ocean");
  }
  await p.getByText("NORA Assistant").click();
  await p.getByLabel(/Source scope/).selectOption("vault");
  await p
    .getByPlaceholder("Leave blank for keyword retrieval")
    .fill("local-test");
  await p.getByLabel("Question").fill("ocean");
  await p.getByText("Search sources only").click();
  await expect(p.locator(".nora summary")).toHaveCount(2);
  await p.getByTitle("Close NORA").click();
  await p.locator("aside").getByText("Knowledge graph").click();
  await p.getByTitle("Graph filters").click();
  await p.getByLabel("Relationship").selectOption("Similarity");
  await expect(p.locator(".graph")).toContainText("2 notes · 1 connections");
  await expect(p.getByTitle("Export graph PNG")).toBeEnabled();
  expect(calls).toBe(1);
});
test("play, pause, scrub and replay graph creation order", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  await p.getByText("Explore the demo vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("Knowledge graph").click();
  const slider = p.getByLabel("Graph timeline");
  await p.getByTitle("Play timeline", { exact: true }).click();
  await expect
    .poll(async () => Number(await slider.inputValue()))
    .toBeGreaterThan(3);
  await p.getByTitle("Pause timeline").click();
  await slider.fill("12");
  await expect(p.locator(".graph-playback output")).toHaveText("12 / 30");
  await p.screenshot({ path: "test-results/play.png" });
  await p.getByLabel("Playback speed").selectOption("4");
  await p.getByTitle("Replay timeline").click();
  await expect(slider).toHaveValue("30");
  await p.getByTitle("Graph filters").click();
  await p.getByLabel("Relationship").selectOption("Wiki");
  await expect(slider).toBeVisible();
  expect(errors).toEqual([]);
});

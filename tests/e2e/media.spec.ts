import { test, expect } from "@playwright/test";
test("local image survives browser restart and download", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p
    .getByLabel("Choose attachment")
    .setInputFiles("apps/desktop/src-tauri/icons/32x32.png");
  await p.getByAltText("32x32.png").waitFor();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByAltText("32x32.png")).toHaveJSProperty(
    "naturalWidth",
    32,
  );
  const download = p.waitForEvent("download");
  await p.getByTitle("Download attachment").click();
  expect((await download).suggestedFilename()).toEqual("32x32.png");
});
test("PDF extraction stays local until accepted", async ({ page: p }) => {
  await p.goto("/");
  await p.getByText("Create a vault").click();
  await p.getByText("Open workspace").click();
  await p.locator("aside").getByText("New note").click();
  await p
    .getByLabel("Choose attachment")
    .setInputFiles("tests/fixtures/coastal.pdf");
  await p.getByText("Extract PDF text").click();
  await expect(p.getByLabel("Extracted text")).toHaveValue(
    /Coastal research notes/,
    { timeout: 12000 },
  );
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue("");
  await p.getByText("Append to note").click();
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    /Coastal research notes/,
  );
});

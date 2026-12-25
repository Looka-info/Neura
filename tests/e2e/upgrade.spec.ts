import { test, expect } from "@playwright/test";
test("upgrade a legacy browser snapshot without losing content", async ({
  page: p,
}) => {
  await p.goto("/");
  await p.getByText("Create a vault").waitFor();
  await p.goto("/mark.svg");
  await p.evaluate(async () => {
    const vaultId = crypto.randomUUID(),
      noteId = crypto.randomUUID();
    const data = {
      id: vaultId,
      version: 1,
      name: "Legacy",
      notes: [
        {
          id: noteId,
          title: "First",
          body: "Before migration",
          folder: "Inbox",
          color: "#ffffff",
          icon: 0,
          history: [],
          created: 0,
          updated: 0,
        },
      ],
      boards: [],
      active: noteId,
      tabs: [noteId],
      theme: "dark",
      size: 16,
      grid: "dots",
      snap: false,
      saved: [],
    };
    await new Promise<void>((resolve, reject) => {
      const clear = indexedDB.deleteDatabase("neura-v1");
      clear.onerror = () => reject(clear.error);
      clear.onsuccess = () => {
        const open = indexedDB.open("neura-v1", 10);
        open.onupgradeneeded = () => {
          const store = open.result.createObjectStore("vaults", {
            keyPath: "id",
          });
          store.createIndex("name", "name");
        };
        open.onsuccess = () => {
          const tx = open.result.transaction("vaults", "readwrite");
          tx.objectStore("vaults").put({
            id: vaultId,
            name: data.name,
            rev: 5,
            data,
          });
          tx.oncomplete = () => {
            open.result.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      };
    });
    localStorage.setItem("neura-active", vaultId);
  });
  await p.goto("/");
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "Before migration",
  );
  await p.getByLabel("Title", { exact: true }).fill("Migrated");
  await p.getByText("Saved locally").waitFor();
  await p.reload();
  await expect(p.getByLabel("Title", { exact: true })).toHaveValue("Migrated");
  await expect(p.getByLabel("Markdown", { exact: true })).toHaveValue(
    "Before migration",
  );
});

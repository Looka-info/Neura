import { it, expect } from "vitest";
import { note, vault, add, pinTab, card, board, schema } from "./model";
import { deleteFolder, duplicateFolder, restoreFolder } from "./folders";
it("duplicates nested note links and restores stable IDs without overwriting new folders", () => {
  const v = vault("A"),
    a = note("First", "[[Second|link]]", "Project"),
    b = note("Second", "Body", "Project/Sub");
  add(v, a);
  add(v, b);
  pinTab(v, b.id);
  v.folders = ["Project/Sub/Empty"];
  const canvas = board();
  canvas.cards.push(card(a.id, 0, 0));
  v.boards.push(canvas);
  v.decorations = [{ path: "Project/Sub", icon: "Heart" }];
  duplicateFolder(v, "Project");
  expect(v.notes.find((n) => n.title === "First copy")?.body).toEqual(
    "[[Second copy|link]]",
  );
  expect(v.folders).toContain("Project copy/Sub/Empty");
  deleteFolder(v, "Project");
  expect(v.tabs).not.toContain(b.id);
  expect(v.pinned).not.toContain(b.id);
  v.folders.push("Project");
  restoreFolder(v, v.deletedFolders![0].id);
  expect(schema.parse(v).decorations?.map((d) => d.path)).toEqual([
    "Project copy/Sub",
    "Project 2/Sub",
  ]);
  expect(a.folder).toBe("Project 2");
  expect(b.folder).toBe("Project 2/Sub");
  expect(schema.parse(v).boards[0].cards[0].note).toBe(a.id);
});

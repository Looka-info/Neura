import { it, expect } from "vitest";
import { links, renamePlan, Index, tasks } from "./index";
import { note, vault } from "../core/model";
it("keeps code, aliases, headings and metadata intact", () => {
  const v = vault("Research"),
    n = note("One"),
    x = note(
      "Two",
      "---\nx: [[One]]\n---\n[[One#A|display]] and `[[One]]`\n\n~~~\n[[One]]\n~~~",
    );
  v.notes = [n, x];
  expect(links(x.body)).toHaveLength(1);
  expect(renamePlan(v, n, "First")[0].body).toEqual(
    x.body.replace("One#", "First#"),
  );
});
it("updates search and excludes code tasks", () => {
  const n = note(
    "Machine Learning",
    "Deep learning #AI\n- [ ] do\n~~~\n- [ ] skip\n~~~",
    "Research",
  );
  const index = new Index().sync([n]);
  expect(index.find([n], 'tag:ai folder:research "deep learning"')).toEqual([
    n,
  ]);
  expect(tasks(n.body)).toHaveLength(1);
  n.body = "";
  expect(index.sync([n]).find([n], "tag:ai")).toEqual([]);
  index.sync([]);
  expect(index.data.size).toBe(0);
});
import { resolveAnchor } from "./index";
it("ignores metadata and fenced targets and refuses ambiguous headings", () => {
  const body =
    "---\ntitle: Metadata\n---\n# First\n\n~~~\n# Fake\n~~~\n\nResult ^item\n\n# First";
  expect(resolveAnchor(body, "#First")).toBeUndefined();
  expect(resolveAnchor(body, "#Fake")).toBeUndefined();
  expect(resolveAnchor(body, "#^item")?.start).toBe(body.indexOf("Result"));
});

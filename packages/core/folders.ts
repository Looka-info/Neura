import { id, live, trash, type Vault } from "./model";
import { links, normalize } from "../search";
export const within = (path: string, parent: string) =>
  path === parent || path.startsWith(parent + "/");
function unique(v: Vault, base: string) {
  const paths = [...v.folders, ...live(v.notes).map((n) => n.folder)];
  let candidate = base,
    i = 2;
  while (paths.some((p) => within(normalize(p), normalize(candidate))))
    candidate = base + " " + i++;
  return candidate;
}
export function duplicateFolder(v: Vault, path: string) {
  const dest = unique(v, path + " copy");
  const sources = live(v.notes).filter((n) => within(n.folder, path));
  const names = new Set(v.notes.map((n) => normalize(n.title)));
  const ids = new Map<string, string>(),
    titles = new Map<string, string>(),
    byName = new Map<string, string | null>();
  for (const n of live(v.notes)) {
    const key = normalize(n.title);
    byName.set(key, byName.has(key) ? null : n.id);
  }
  for (const n of sources) {
    let title = n.title + " copy",
      i = 2;
    while (names.has(normalize(title))) title = n.title + " copy " + i++;
    names.add(normalize(title));
    ids.set(n.id, id());
    titles.set(n.id, title);
  }
  for (const n of sources) {
    let body = n.body;
    for (const ref of links(n.body).reverse()) {
      const target = byName.get(normalize(ref.name));
      if (target && titles.has(target))
        body =
          body.slice(0, ref.start) + titles.get(target) + body.slice(ref.end);
    }
    v.notes.push({
      ...n,
      id: ids.get(n.id)!,
      journalDate: undefined,
      reviewKey: undefined,
      title: titles.get(n.id)!,
      folder: dest + n.folder.slice(path.length),
      history: [],
      updated: Date.now(),
      created: Date.now(),
      body,
      properties: n.properties?.map((p) =>
        p.type === "Relation"
          ? { ...p, value: ids.get(p.value) ?? p.value }
          : { ...p },
      ),
      attachments: n.attachments?.map((a) => ({ ...a, id: id() })),
    });
  }
  v.folders.push(
    dest,
    ...v.folders
      .filter((f) => f.startsWith(path + "/"))
      .map((f) => dest + f.slice(path.length)),
  );
  v.decorations?.push(
    ...v.decorations
      .filter((d) => within(d.path, path))
      .map((d) => ({ ...d, path: dest + d.path.slice(path.length) })),
  );
  return dest;
}
export function deleteFolder(v: Vault, path: string) {
  const notes = live(v.notes).filter((n) => within(n.folder, path));
  const folders = v.folders.filter((f) => within(f, path));
  (v.deletedFolders ??= []).push({
    id: id(),
    path,
    folders,
    decorations: v.decorations?.filter((d) => within(d.path, path)),
    ids: notes.map((n) => n.id),
  });
  v.decorations = v.decorations?.filter((d) => !within(d.path, path));
  v.folders = v.folders.filter((f) => !within(f, path));
  for (const n of notes) trash(v, n);
}
export function restoreFolder(v: Vault, key: string) {
  const group = v.deletedFolders?.find((g) => g.id === key);
  if (!group) return;
  const dest = unique(v, group.path);
  for (const n of v.notes)
    if (n.trash && group.ids.includes(n.id)) {
      n.trash = false;
      n.folder = dest + n.folder.slice(group.path.length);
    }
  v.folders = [
    ...new Set([
      ...v.folders,
      dest,
      ...group.folders.map((p) => dest + p.slice(group.path.length)),
    ]),
  ];
  if (group.decorations)
    (v.decorations ??= []).push(
      ...group.decorations
        .filter((d) => within(d.path, group.path))
        .map((d) => ({ ...d, path: dest + d.path.slice(group.path.length) })),
    );
  v.deletedFolders = v.deletedFolders?.filter((g) => g.id !== key);
}

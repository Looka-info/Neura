import { live, type Vault } from "../core/model";
import { links, normalize } from "../search";
export type Relationship = {
  source: string;
  target: string;
  kind: "Wiki" | "Canvas" | "Property" | "AI" | "Similarity";
};
export const palette = {
  Wiki: "#9b83eb",
  Canvas: "#4490a6",
  Property: "#56b699",
  AI: "#e7aa53",
  Similarity: "#e879b0",
};
export function relationships(v: Vault) {
  const notes = live(v.notes),
    byTitle = new Map<string, string | null>(),
    ids = new Set(notes.map((n) => n.id)),
    edges: Relationship[] = [];
  for (const n of notes) {
    const key = normalize(n.title);
    byTitle.set(key, byTitle.has(key) ? null : n.id);
  }
  for (const n of notes) {
    for (const r of links(n.body)) {
      const dest = byTitle.get(normalize(r.name));
      if (dest) edges.push({ source: n.id, target: dest, kind: "Wiki" });
    }
    for (const p of n.properties ?? [])
      if (p.type === "Relation" && ids.has(p.value))
        edges.push({ source: n.id, target: p.value, kind: "Property" });
  }
  for (const b of live(v.boards)) {
    const cards = new Map(b.cards.map((c) => [c.id, c.note]));
    for (const e of b.edges) {
      const source = cards.get(e.source),
        target = cards.get(e.target);
      if (source && target && ids.has(source) && ids.has(target))
        edges.push({
          source,
          target,
          kind: e.label.startsWith("AI · ") ? "AI" : "Canvas",
        });
    }
  }
  return edges;
}
export function traverse(
  edges: Relationship[],
  from: string,
  depth: number,
  dest: string,
) {
  const neighbors = new Map<string, Set<string>>();
  for (const { source: a, target: b } of edges) {
    if (!neighbors.has(a)) neighbors.set(a, new Set());
    if (!neighbors.has(b)) neighbors.set(b, new Set());
    neighbors.get(a)!.add(b);
    neighbors.get(b)!.add(a);
  }
  const previous = new Map<string, string>(),
    queue = [from],
    seen = new Set([from]),
    distance = new Map([[from, 0]]);
  for (let i = 0; i < queue.length; i++) {
    const u = queue[i],
      d = distance.get(u)!;
    if (!dest && d >= depth) continue;
    for (const w of neighbors.get(u) ?? []) {
      if (seen.has(w)) continue;
      previous.set(w, u);
      distance.set(w, d + 1);
      seen.add(w);
      queue.push(w);
    }
  }
  const path: string[] = [];
  if (dest && seen.has(dest)) {
    for (let p: string | undefined = dest; p; p = previous.get(p)) path.push(p);
    path.reverse();
  }
  return { path, seen, neighbors };
}

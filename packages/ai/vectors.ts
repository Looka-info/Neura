import Dexie, { type Table } from "dexie";
import type { Passage } from "./retrieve";
import { embed } from "./providers";
type Record = {
  key: string;
  vault: string;
  id: string;
  model: string;
  offset: number;
  heading: string;
  modified: number;
  hash: string;
  vector: number[];
};
const db = new Dexie("neura-semantic-v1");
db.version(1).stores({ vectors: "key,vault,[vault+id],[vault+model]" });
const table: Table<Record, string> = db.table("vectors");
export const clearIndex = (vault: string) =>
  table.where("vault").equals(vault).delete();
export const countIndex = (vault: string) =>
  table.where("vault").equals(vault).count();
export function invalidate(vault: string, ids: string[]) {
  if (ids.length && typeof indexedDB !== "undefined")
    void table
      .where("[vault+id]")
      .anyOf(ids.map((id) => [vault, id]))
      .delete()
      .catch((e) => console.error("Index cleanup failed", e));
}
export async function vectorsFor(
  docs: Passage[],
  q: string,
  model: string,
  signal: AbortSignal,
  report: (s: string) => void,
) {
  const input = docs.map((d) => d.title + "\n" + d.text);
  if (typeof indexedDB === "undefined")
    return embed([q, ...input], model, signal);
  const vault = docs[0].vault;
  const records = await Promise.all(
    docs.map(async (d, i) => {
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(input[i]),
      );
      const hash = Array.from(new Uint8Array(bytes), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
      return {
        vault,
        id: d.id,
        heading: d.heading,
        offset: d.offset,
        modified: d.modified,
        model,
        hash,
        key: JSON.stringify([vault, model, d.id, d.offset, hash]),
      };
    }),
  );
  const found = await table.bulkGet(records.map((r) => r.key));
  const missing = records.flatMap((_, i) => (found[i] ? [] : [i]));
  let query: number[] = [];
  for (let i = 0; i < missing.length || i === 0; i += 24) {
    signal.throwIfAborted();
    const batch = missing.slice(i, i + 24);
    report(
      "Indexing " +
        (docs.length - missing.length + i) +
        " of " +
        docs.length +
        " passages",
    );
    const result = await embed(
      [...(i ? [] : [q]), ...batch.map((j) => input[j])],
      model,
      signal,
    );
    if (!i) query = result.shift()!;
    signal.throwIfAborted();
    const updates = batch.map(
      (j, k) => (found[j] = { ...records[j], vector: result[k] }),
    );
    if (updates.length) await table.bulkPut(updates);
  }
  report("Searched " + docs.length + " passages");
  return [query, ...found.map((x) => x!.vector)];
}

// Read only cached first passages from this vault. Never contact a provider.
export async function cachedVectors(docs: Passage[]) {
  const entries = await table
    .where("vault")
    .equals(docs[0]?.vault ?? "")
    .toArray();
  const selected = new Map<string, Map<string, number[]>>();
  const eligible = new Map(docs.filter((d) => !d.offset).map((d) => [d.id, d]));
  const hashes = new Map<string, string>();
  for (const r of entries) {
    const d = eligible.get(r.id);
    if (!d || r.offset || d.vault !== r.vault || r.modified !== d.modified)
      continue;
    if (!hashes.has(d.id)) {
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(d.title + "\n" + d.text),
      );
      hashes.set(
        d.id,
        Array.from(new Uint8Array(bytes), (x) =>
          x.toString(16).padStart(2, "0"),
        ).join(""),
      );
    }
    if (hashes.get(d.id) !== r.hash) continue;
    if (!selected.has(r.model)) selected.set(r.model, new Map());
    selected.get(r.model)!.set(r.id, r.vector);
  }
  return selected;
}

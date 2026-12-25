import Dexie, { type Table } from "dexie";
import { schema, type Doc, type Vault } from "../core/model";
import type { Storage, Row } from "./index";
type Header = Omit<Row, "data"> & {
  data: Omit<Vault, "notes" | "boards">;
  order: { notes: string[]; boards: string[] };
};
type Entry = { vault: string; id: string; doc: Doc };
const db = new Dexie("neura-v1");
db.version(1).stores({ vaults: "id,name" });
db.version(2).stores({ documents: "[vault+id],vault" });
const table: Table<Row | Header, string> = db.table("vaults");
const documents: Table<Entry, [string, string]> = db.table("documents");
let previous: Vault | undefined;
export const web: Storage = {
  list: async () =>
    (await table.toArray()).map(({ id, name }) => ({ id, name })),
  async read(id) {
    const row = await db.transaction("r", table, documents, async () => {
      const r = await table.get(id);
      if (!r) throw Error("Vault not found");
      if (!("order" in r)) return { ...r, data: schema.parse(r.data) };
      const map = new Map(
        (await documents.where("vault").equals(id).toArray()).map((e) => [
          e.id,
          e.doc,
        ]),
      );
      return {
        id,
        rev: r.rev,
        name: r.name,
        data: schema.parse({
          ...r.data,
          notes: r.order.notes.map((k) => map.get(k)),
          boards: r.order.boards.map((k) => map.get(k)),
        }),
      };
    });
    previous = row.data;
    return row;
  },
  async write(data, rev) {
    const { notes, boards, ...meta } = data;
    await db.transaction("rw", table, documents, async () => {
      const current = await table.get(data.id);
      if ((current?.rev ?? 0) !== rev)
        throw Error(
          "Another window changed this vault. Export your edits before reloading.",
        );
      const old =
        current && "order" in current && previous?.id === data.id
          ? new Set<Doc>([...previous.notes, ...previous.boards])
          : new Set<Doc>();
      const updates = [...notes, ...boards]
        .filter((doc) => !old.has(doc))
        .map((doc) => ({ vault: data.id, id: doc.id, doc }));
      if (updates.length) await documents.bulkPut(updates);
      const order = {
        notes: notes.map((n) => n.id),
        boards: boards.map((b) => b.id),
      };
      if (current && "order" in current) {
        const active = new Set([...order.notes, ...order.boards]);
        const removed = [
          ...current.order.notes,
          ...current.order.boards,
        ].filter((id) => !active.has(id));
        if (removed.length)
          await documents.bulkDelete(removed.map((id) => [data.id, id]));
      }
      await table.put({
        id: data.id,
        name: data.name,
        rev: rev + 1,
        data: meta,
        order,
      });
    });
    previous = data;
  },
};

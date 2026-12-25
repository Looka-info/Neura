import { web } from "./browser";
import { isTauri, invoke } from "@tauri-apps/api/core";
import { schema, type Vault } from "../core/model";
export type Row = { id: string; name: string; rev: number; data: Vault };
export interface Storage {
  list(): Promise<{ id: string; name: string }[]>;
  read(id: string): Promise<Row>;
  write(data: Vault, rev: number): Promise<void>;
}
const native: Storage = {
  list: () => invoke("list"),
  async read(id) {
    const r = await invoke<Row>("read", { id });
    return { ...r, data: schema.parse(r.data) };
  },
  write: (data, rev) => invoke("write", { data, rev }),
};
export const storage = isTauri() ? native : web;

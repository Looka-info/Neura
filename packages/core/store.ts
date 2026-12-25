import { produce } from "immer";
import { invalidate } from "../ai/vectors";
import { create } from "zustand";
import { storage, type Row } from "../storage";
import { type Vault } from "./model";
type State = {
  jump?: { vault: string; id: string; start: number; end: number };
  v?: Vault;
  status: string;
  error: string;
  seq: number;
};
export const useStore = create<State>(() => ({
  status: "Saved",
  error: "",
  seq: 0,
}));
const { getState: get, setState: set } = useStore;
let rev = 0,
  timer: ReturnType<typeof setTimeout>,
  pending: Promise<void> | undefined;
export function mount(r: Row) {
  clearTimeout(timer);
  rev = r.rev;
  set({ jump: undefined, v: r.data, seq: 0, status: "Saved", error: "" });
  localStorage.setItem("neura-active", r.id);
}
export function change(fn: (draft: Vault) => void) {
  const { v, seq } = get();
  if (!v) return;
  const draft = produce(v, (d) => {
    fn(d);
  });
  if (draft === v) return;
  if (draft.notes !== v.notes) {
    const old = new Map(v.notes.map((n) => [n.id, n]));
    invalidate(
      v.id,
      draft.notes
        .filter((n) => {
          const a = old.get(n.id);
          return (
            a &&
            (a.trash !== n.trash || a.title !== n.title || a.body !== n.body)
          );
        })
        .map((n) => n.id),
    );
  }
  set({ v: draft, seq: seq + 1, status: "Saving" });
  clearTimeout(timer);
  timer = setTimeout(() => void flush(), 220);
}
export async function flush(): Promise<boolean> {
  clearTimeout(timer);
  if (pending) await pending;
  const { v, seq, status } = get();
  if (!v || status === "Saved") return true;
  if (pending) return flush();
  pending = storage
    .write(v, rev)
    .then(() => {
      rev++;
      set({ status: get().seq === seq ? "Saved" : "Saving", error: "" });
    })
    .catch((e) => set({ error: String(e), status: "Unsaved" }))
    .finally(() => {
      pending = undefined;
    });
  await pending;
  if (get().status === "Saving") return flush();
  return get().status === "Saved";
}

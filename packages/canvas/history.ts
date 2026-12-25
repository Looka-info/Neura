import { current, isDraft } from "immer";
function snapshot(b: Layout) {
  const value = isDraft(b) ? current(b) : b;
  return structuredClone({
    cards: value.cards,
    edges: value.edges,
    ink: value.ink,
  });
}
import { type Board } from "../core/model";
export type Layout = Pick<Board, "cards" | "edges" | "ink">;
export class History {
  past: Layout[] = [];
  future: Layout[] = [];
  record(b: Layout) {
    this.past.push(snapshot(b));
    if (this.past.length > 60) this.past.shift();
    this.future = [];
  }
  go(b: Layout, redo = false) {
    const [from, to] = redo
      ? [this.future, this.past]
      : [this.past, this.future];
    const next = from.pop();
    if (next) {
      to.push(snapshot(b));
      Object.assign(b, next);
    }
  }
}

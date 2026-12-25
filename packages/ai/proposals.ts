import { z } from "zod";
import { add, edit, id, note, trash, type Vault } from "../core/model";
const proposal = z.strictObject({
  vault: z.uuid(),
  action: z.enum(["Create", "Append", "Replace"]),
  target: z.uuid(),
  title: z.string().min(1).max(500),
  before: z.string(),
  after: z.string().min(1).max(1000000),
  updated: z.number(),
});
export type Proposal = z.infer<typeof proposal>;
export function propose(
  v: Vault,
  action: Proposal["action"],
  title: string,
  text: string,
) {
  const n = v.notes.find((x) => x.id === v.active && !x.trash);
  if (action !== "Create" && !n)
    throw Error("Open a note before proposing an edit.");
  const creating = action === "Create";
  return proposal.parse({
    vault: v.id,
    action,
    target: creating ? id() : n!.id,
    title: creating ? title : n!.title,
    before: creating ? "" : n!.body,
    after: action === "Append" ? n!.body + "\n\n" + text : text,
    updated: creating ? 0 : n!.updated,
  });
}
export function decide(v: Vault, input: Proposal, approve: boolean) {
  const p = proposal.parse(input);
  if (p.vault !== v.id) throw Error("Vault changed. Reopen the proposal.");
  let n = v.notes.find((x) => x.id === p.target);
  if (approve) {
    if (p.action === "Create") {
      if (n) throw Error("Already created.");
      n = note(p.title, p.after);
      n.id = p.target;
      add(v, n);
    } else {
      if (
        !n ||
        n.trash ||
        n.title !== p.title ||
        n.body !== p.before ||
        n.updated !== p.updated
      )
        throw Error("Source changed. Review a fresh proposal.");
      edit(n, p.after);
    }
  }
  const log = (v.actions ??= []);
  log.unshift({
    id: id(),
    time: Date.now(),
    target: p.target,
    title: p.title,
    action: p.action,
    outcome: approve ? "Applied" : "Rejected",
    undo: approve
      ? { before: p.before, after: p.after, updated: n!.updated }
      : undefined,
  });
  log.splice(50);
  for (const x of log.slice(5)) delete x.undo;
}
export function undo(v: Vault, key: string) {
  const entry = v.actions?.find((x) => x.id === key);
  if (!entry?.undo || entry.outcome !== "Applied")
    throw Error("Undo is unavailable.");
  const n = v.notes.find((x) => x.id === entry.target);
  if (
    !n ||
    n.trash ||
    n.body !== entry.undo.after ||
    n.title !== entry.title ||
    n.updated !== entry.undo.updated
  )
    throw Error("The note changed. Use version history instead.");
  if (entry.action === "Create") {
    if (
      n.folder !== "Inbox" ||
      n.favorite ||
      n.properties?.length ||
      n.attachments?.length ||
      v.boards.some((b) => b.cards.some((c) => c.note === n.id))
    )
      throw Error("The draft is in use. Review it manually.");
    trash(v, n);
  } else edit(n, entry.undo.before);
  entry.outcome = "Undone";
  delete entry.undo;
}

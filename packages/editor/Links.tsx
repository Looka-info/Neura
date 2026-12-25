import { Properties } from "./Properties";
import { useState } from "react";
import { Dialog } from "../ui";
import {
  anchors,
  resolveAnchor,
  matches,
  links,
  renamePlan,
  normalize,
} from "../search";
import {
  add,
  note,
  edit,
  live,
  openDoc,
  type Note,
  type Vault,
} from "../core/model";
import { change, useStore } from "../core/store";
export function jumpTo(id: string, start: number, end: number) {
  const v = useStore.getState().v;
  if (!v) return;
  change((d) => openDoc(d, id));
  useStore.setState({ jump: { vault: v.id, id, start, end } });
}
export function follow(name: string, anchor = "") {
  const v = useStore.getState().v;
  if (!v) return;
  const dest = matches(live(v.notes), name);
  if (dest.length > 1)
    return alert("Several notes share this title. Open one from search.");
  if (!dest.length) {
    change((d) => add(d, note(name)));
    return;
  }
  if (!anchor) {
    change((d) => openDoc(d, dest[0].id));
    return;
  }
  const t = resolveAnchor(dest[0].body, anchor);
  if (!t) return alert("Missing or ambiguous reference: " + name + anchor);
  jumpTo(dest[0].id, t.start, t.end);
}
export function Links({ v, n }: { v: Vault; n: Note }) {
  const [title, rename] = useState<string>();
  const notes = live(v.notes);
  let plan: ReturnType<typeof renamePlan> = [],
    error = "";
  if (title !== undefined)
    try {
      plan = renamePlan(v, n, title);
    } catch (e) {
      error = String(e);
    }
  return (
    <div className="links">
      <h3>Properties</h3>
      <Properties n={n} notes={notes} />
      <button onClick={() => rename(n.title)}>Rename and update links</button>
      <label>
        Folder
        <input
          value={n.folder}
          onChange={(e) =>
            change(
              (d) =>
                (d.notes.find((x) => x.id === n.id)!.folder = e.target.value),
            )
          }
        />
      </label>
      <h3>Backlinks</h3>
      {notes
        .filter((x) =>
          links(x.body).some((r) => normalize(r.name) === normalize(n.title)),
        )
        .map((x) => (
          <button key={x.id} onClick={() => change((d) => openDoc(d, x.id))}>
            {x.title}
          </button>
        ))}
      <h3>Outgoing links</h3>
      {links(n.body).map((r) => (
        <button key={r.start} onClick={() => follow(r.name, r.anchor)}>
          {!matches(notes, r.name).length ? "Create " : ""}
          {r.name}
          {r.anchor}
        </button>
      ))}
      <h3>Outline</h3>
      {anchors(n.body).map((t) => (
        <button key={t.start} onClick={() => jumpTo(n.id, t.start, t.end)}>
          {t.name}
        </button>
      ))}
      {title !== undefined && (
        <Dialog title="Rename and update links" close={() => rename(undefined)}>
          <input
            aria-label="New title"
            value={title}
            onChange={(e) => rename(e.target.value)}
          />
          <p>{error || "References to update in " + plan.length + " notes"}</p>
          {plan.map((p) => (
            <details key={p.id}>
              <summary>{p.title}</summary>
              <pre>{p.body}</pre>
            </details>
          ))}
          <button
            className="primary"
            disabled={!!error}
            onClick={() => {
              change((d) => {
                d.notes.find((x) => x.id === n.id)!.title = title;
                for (const p of plan)
                  edit(
                    d.notes.find((x) => x.id === p.id)!,
                    p.body,
                  );
              });
              rename(undefined);
            }}
          >
            Apply rename
          </button>
        </Dialog>
      )}
    </div>
  );
}

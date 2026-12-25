import { day, live, type Vault, type Note } from "../../../packages/core/model";
import { parseTasks } from "../../../packages/core/tasks";
import { links, normalize } from "../../../packages/search";
import { useMemo } from "react";

const cache = new WeakMap<Note, { body: string; names: string[] }>();
function outgoing(n: Note) {
  const entry = cache.get(n);
  if (entry?.body === n.body) return entry.names;
  const names = n.body.includes("[[")
    ? links(n.body).map((l) => normalize(l.name))
    : [];
  cache.set(n, { body: n.body, names });
  return names;
}
function overview(v: Vault) {
  const notes = live(v.notes),
    boards = live(v.boards);
  const titles = new Map<string, Note | null>();
  for (const n of notes) {
    const key = normalize(n.title);
    titles.set(key, titles.has(key) ? null : n);
  }
  const tasks = parseTasks(notes.filter((n) => n.body.includes("[ ]")))
    .filter((t) => !t.done)
    .sort((a, b) => (a.fields.due || "~").localeCompare(b.fields.due || "~"));
  const connected = notes
    .flatMap((n) =>
      [...new Set(outgoing(n))].flatMap((name) => {
        const target = titles.get(name);
        return target && target.id !== n.id ? [{ n, target }] : [];
      }),
    )
    .sort((a, b) => b.n.updated - a.n.updated);
  const since = new Date();
  since.setDate(since.getDate() - 7);
  return {
    notes: notes.length,
    changed: notes.filter((n) => n.updated >= since.getTime()).length,
    tasks,
    connected,
    favorites: boards.filter((b) => b.favorite),
  };
}
export function Activity({
  v,
  open,
  brief,
}: {
  v: Vault;
  open: (id: string) => void;
  brief?: (request: string) => void;
}) {
  const { notes, changed, tasks, connected, favorites } = useMemo(
    () => overview(v),
    [v.notes, v.boards],
  );
  if (!notes && !favorites.length) return null;
  const today = day(),
    due = tasks.filter((t) => t.fields.due && t.fields.due <= today);
  return (
    <section aria-label="Knowledge activity">
      <h3>Knowledge activity</h3>
      <p>
        {changed} of {notes} {notes === 1 ? "note" : "notes"} edited in the last
        seven days · {connected.length} resolved{" "}
        {connected.length === 1 ? "connection" : "connections"} · {due.length}{" "}
        {due.length === 1 ? "task" : "tasks"} due or overdue
      </p>
      {brief && (
        <button
          onClick={() =>
            brief(
              "Prepare my daily briefing for " +
                today +
                ". I have " +
                tasks.length +
                (tasks.length === 1
                  ? " open task, including "
                  : " open tasks, including ") +
                due.length +
                " due or overdue. Summarize priorities and recent work from the supplied excerpts. Cite sources and flag missing information.",
            )
          }
        >
          Draft daily briefing with NORA
        </button>
      )}
      {tasks.length > 0 && (
        <>
          <h3>Unfinished tasks · {tasks.length}</h3>
          {tasks.slice(0, 5).map((t) => (
            <button
              className="row"
              key={t.n.id + t.offset}
              onClick={() => open(t.n.id)}
            >
              <span>{t.title || "Untitled task"}</span>
              <small>{t.fields.due || t.n.title}</small>
            </button>
          ))}
          <button onClick={() => open("Tasks")}>View all tasks</button>
        </>
      )}
      {favorites.length > 0 && (
        <>
          <h3>Favorite canvases</h3>
          {favorites.map((b) => (
            <button className="row" key={b.id} onClick={() => open(b.id)}>
              {b.title}
            </button>
          ))}
        </>
      )}
      {connected.length > 0 && (
        <>
          <h3>Connections in recently edited notes</h3>
          {connected.slice(0, 5).map(({ n, target }) => (
            <button
              className="row"
              key={n.id + target.id}
              onClick={() => open(n.id)}
            >
              <span>
                {n.title} → {target.title}
              </span>
            </button>
          ))}
        </>
      )}
    </section>
  );
}

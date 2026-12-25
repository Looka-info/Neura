import { useState } from "react";
import {
  day,
  openDoc,
  live,
  type Note,
  type Vault,
  type SavedView,
} from "../../../packages/core/model";
import { change } from "../../../packages/core/store";
import { Dialog } from "../../../packages/ui";
const defaults: SavedView = {
  name: "",
  mode: "Table",
  filter: "",
  sort: "Title",
  group: "Folder",
  date: "Updated",
};
export function DatabaseView({ v }: { v: Vault }) {
  const notes = live(v.notes),
    views = v.views ?? [];
  const [config, set] = useState<SavedView>(views[0] ?? defaults),
    [saving, show] = useState(false),
    [month, select] = useState(day().slice(0, 7));
  function patch(p: Partial<SavedView>) {
    set({ ...config, ...p });
  }
  const fields = [
    ...new Set(notes.flatMap((n) => n.properties?.map((p) => p.name) ?? [])),
  ];
  const columns = ["Title", "Folder", "Created", "Updated", ...fields];
  const dates = [
    "Created",
    "Updated",
    ...new Set(
      notes.flatMap(
        (n) =>
          n.properties?.filter((p) => p.type === "Date").map((p) => p.name) ??
          [],
      ),
    ),
  ];
  function value(n: Note, k: string) {
    if (k === "Title") return n.title;
    if (k === "Folder") return n.folder;
    if (k === "Created" || k === "Updated")
      return day(new Date(k === "Created" ? n.created : n.updated));
    const p = n.properties?.find((p) => p.name === k);
    return p?.type === "Relation"
      ? (notes.find((x) => x.id === p.value)?.title ?? "Missing note")
      : (p?.value ?? "");
  }
  const rows = notes
    .filter((n) =>
      columns.some((k) =>
        value(n, k).toLowerCase().includes(config.filter.toLowerCase()),
      ),
    )
    .sort((a, b) =>
      value(a, config.sort).localeCompare(value(b, config.sort), undefined, {
        numeric: true,
      }),
    );
  const open = (n: Note) => change((d) => openDoc(d, n.id));
  const card = (n: Note) => (
    <button
      className="record"
      key={n.id}
      draggable
      onDragStart={(e) => e.dataTransfer.setData("neura/record", n.id)}
      onClick={() => open(n)}
    >
      <strong>{n.title || "Untitled"}</strong>
      <span>{n.body.slice(0, 100)}</span>
      <small>
        {n.folder} · {value(n, config.date)}
      </small>
    </button>
  );
  const grouped = (key: string) => {
    const map = new Map<string, Note[]>();
    for (const n of rows) {
      const k = value(n, key) || "Unassigned";
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(n);
    }
    return [...map];
  };
  const [year, m] = month.split("-").map(Number);
  return (
    <section className="database">
      <header>
        <h1>Database</h1>
        <div className="grow" />
        <button onClick={() => show(true)}>Save view</button>
      </header>
      <header>
        {views.map((x) => (
          <button
            className={x.name === config.name ? "active" : ""}
            key={x.name}
            onClick={() => set(x)}
          >
            {x.name}
          </button>
        ))}
      </header>
      <header>
        {(["Table", "Gallery", "Board", "Calendar", "Timeline"] as const).map(
          (mode) => (
            <button
              className={config.mode === mode ? "active" : ""}
              key={mode}
              onClick={() => patch({ mode })}
            >
              {mode}
            </button>
          ),
        )}
      </header>
      <header>
        <input
          aria-label="Filter records"
          placeholder="Filter all fields…"
          value={config.filter}
          onChange={(e) => patch({ filter: e.target.value })}
        />
        {(["sort", "group", "date"] as const).map((k) => (
          <label key={k}>
            {k}
            <select
              aria-label={k}
              value={config[k]}
              onChange={(e) => patch({ [k]: e.target.value })}
            >
              {(k === "date" ? dates : columns).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        ))}
      </header>
      {!rows.length && <p>No matching notes.</p>}
      {config.mode === "Table" && (
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c}>
                  <button onClick={() => patch({ sort: c })}>{c}</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => (
              <tr key={n.id}>
                {columns.map((k) => (
                  <td key={k}>
                    {k === "Title" ? (
                      <button onClick={() => open(n)}>
                        {n.title || "Untitled"}
                      </button>
                    ) : (
                      value(n, k)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {config.mode === "Gallery" && (
        <div className="gallery">{rows.map(card)}</div>
      )}
      {config.mode === "Board" && (
        <div className="lanes">
          {grouped(config.group).map(([name, items]) => (
            <section
              key={name}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const id = e.dataTransfer.getData("neura/record");
                if (!id || name === "Unassigned") return;
                change((d) => {
                  const n = d.notes.find((x) => x.id === id);
                  if (!n) return;
                  if (config.group === "Folder") n.folder = name;
                  else {
                    const prop = items[0].properties?.find(
                      (p) => p.name === config.group,
                    );
                    if (prop)
                      n.properties = [
                        ...(n.properties ?? []).filter(
                          (p) => p.name !== config.group,
                        ),
                        { ...prop },
                      ];
                  }
                });
              }}
            >
              <h3>
                {name} · {items.length}
              </h3>
              {items.map(card)}
            </section>
          ))}
        </div>
      )}
      {config.mode === "Timeline" &&
        grouped(config.date)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, items]) => (
            <section className="timeline" key={date}>
              <h3>{date}</h3>
              {items.map(card)}
            </section>
          ))}
      {config.mode === "Calendar" && (
        <>
          <input
            type="month"
            aria-label="View month"
            value={month}
            onChange={(e) => select(e.target.value || day().slice(0, 7))}
          />
          <div className="month">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <strong key={d}>{d}</strong>
            ))}
            {Array.from({ length: new Date(year, m, 0).getDate() }, (_, i) => {
              const date = new Date(year, m - 1, i + 1);
              return (
                <section
                  key={i}
                  style={{
                    gridColumn: i === 0 ? date.getDay() + 1 : undefined,
                  }}
                >
                  {i + 1}
                  {rows
                    .filter((n) => value(n, config.date) === day(date))
                    .map((n) => (
                      <button key={n.id} onClick={() => open(n)}>
                        <span>{n.title}</span>
                      </button>
                    ))}
                </section>
              );
            })}
          </div>
        </>
      )}
      {saving && (
        <Dialog title="Save view" close={() => show(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("name"),
              ).trim();
              if (!name) return;
              const view = { ...config, name };
              change(
                (d) =>
                  (d.views = [view, ...views.filter((x) => x.name !== name)]),
              );
              set(view);
              show(false);
            }}
          >
            <label>
              View name
              <input required name="name" defaultValue={config.name} />
            </label>
            <p>Using an existing name replaces that view.</p>
            <button className="primary">Save configuration</button>
            {config.name && (
              <button
                type="button"
                onClick={() => {
                  change(
                    (d) =>
                      (d.views = views.filter((x) => x.name !== config.name)),
                  );
                  set(defaults);
                  show(false);
                }}
              >
                Delete view
              </button>
            )}
          </form>
        </Dialog>
      )}
    </section>
  );
}

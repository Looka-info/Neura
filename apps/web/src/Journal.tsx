import { useState } from "react";
import {
  add,
  day,
  note,
  type Vault,
  type Note,
} from "../../../packages/core/model";
import { change } from "../../../packages/core/store";
import {
  defaults,
  render,
  entryDate,
  shift,
  review,
  journal,
  canMove,
  carry,
} from "../../../packages/core/journal";
import { tasks } from "../../../packages/search";
import { Dialog } from "../../../packages/ui";

const help =
  "{{date}} · {{time}} · {{title}} · {{folder}} · {{weekday}} · {{month}} · {{year}}";
export function TemplateTools({ v, close }: { v: Vault; close: () => void }) {
  const [editing, set] = useState<string>();
  const current = v.templates?.find((t) => t.name === editing);
  return (
    <>
      <button onClick={() => set("")}>New custom template</button>
      {editing !== undefined && (
        <form
          key={editing}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const name = String(data.get("name")).trim(),
              folder = String(data.get("folder")).trim(),
              body = String(data.get("body"));
            if (
              !name ||
              !folder ||
              v.templates?.some((t) => t.name === name && name !== editing)
            ) {
              alert("Use a unique name and a folder.");
              return;
            }
            change((d) => {
              d.templates = [
                ...(d.templates ?? []).filter((t) => t.name !== editing),
                { name, folder, body },
              ];
            });
            set(undefined);
          }}
        >
          <label>
            Template name
            <input name="name" required defaultValue={current?.name} />
          </label>
          <label>
            Destination folder
            <input
              name="folder"
              required
              defaultValue={current?.folder ?? "Inbox"}
            />
          </label>
          <label>
            Template Markdown
            <textarea name="body" rows={6} defaultValue={current?.body} />
          </label>
          <p>{help}</p>
          <button className="primary">Save template</button>
          <button type="button" onClick={() => set(undefined)}>
            Cancel
          </button>
        </form>
      )}
      {v.templates?.map((t) => (
        <header key={t.name}>
          <button
            className="grow"
            onClick={() => {
              const title = prompt("Note title", t.name)?.trim();
              if (!title) return;
              change((d) =>
                add(
                  d,
                  note(title, render(t.body, day(), title, t.folder), t.folder),
                ),
              );
              close();
            }}
          >
            {t.name}
          </button>
          <button onClick={() => set(t.name)}>Edit</button>
          <button
            onClick={() => {
              if (
                confirm("Remove this template? Existing notes will remain.")
              ) {
                change((d) => {
                  d.templates = d.templates?.filter((a) => a.name !== t.name);
                });
                set(undefined);
              }
            }}
          >
            Remove
          </button>
        </header>
      ))}
    </>
  );
}
export function JournalTools({ v, n }: { v: Vault; n: Note }) {
  const [show, set] = useState(false);
  const date = entryDate(n);
  if (!date) return null;
  const prior = v.notes.find(
    (x) => !x.trash && entryDate(x) === shift(date, -1),
  );
  const cfg = v.journal ?? defaults;
  const values = n.properties ?? [];
  const mood = values.find((p) => p.name === "Mood");
  return (
    <>
      <header style={{ flexWrap: "wrap" }}>
        <button onClick={() => journal(shift(date, -1))}>Previous day</button>
        <button onClick={() => journal(shift(date, 1))}>Next day</button>
        <button onClick={() => set(true)}>Journal options</button>
        <button onClick={() => change((d) => review(d, date, false))}>
          Weekly review
        </button>
        <button onClick={() => change((d) => review(d, date, true))}>
          Monthly review
        </button>
      </header>
      <header style={{ flexWrap: "wrap", gap: 16, margin: "10px 0 22px" }}>
        <select
          style={{ width: "auto", minWidth: 124 }}
          aria-label="Mood"
          value={mood?.value ?? ""}
          onChange={(e) =>
            change((d) => {
              const target = d.notes.find((a) => a.id === n.id)!;
              target.properties = (target.properties ?? []).filter(
                (p) => p.name !== "Mood",
              );
              if (e.target.value)
                target.properties.push({
                  name: "Mood",
                  type: "Select",
                  value: e.target.value,
                });
              target.updated = Date.now();
            })
          }
        >
          <option value="">Mood</option>
          {["Great", "Good", "Okay", "Low", "Difficult"].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
        {values.map((p, i) =>
          p.type === "Boolean" && p.name.startsWith("Habit · ") ? (
            <label
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                margin: 0,
              }}
            >
              <input
                style={{ width: "auto" }}
                type="checkbox"
                checked={p.value === "true"}
                onChange={(e) =>
                  change((d) => {
                    const target = d.notes.find((x) => x.id === n.id)!;
                    target.properties![i].value = String(e.target.checked);
                    target.updated = Date.now();
                  })
                }
              />
              {p.name.slice(8)}
            </label>
          ) : null,
        )}
      </header>
      {show && (
        <Dialog title="Journal options" close={() => set(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const pattern = String(data.get("pattern")).trim(),
                body = String(data.get("body")),
                habits = [
                  ...new Set(
                    String(data.get("habits"))
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  ),
                ];
              if (!pattern.includes("{{date}}")) {
                alert("Include {{date}} to identify each day.");
                return;
              }
              change((d) => {
                d.journal = { pattern, body, habits };
              });
              set(false);
            }}
          >
            <p>Applies to new days only. Keep {"{{date}}"} in the title.</p>
            <label>
              Daily title pattern
              <input required name="pattern" defaultValue={cfg.pattern} />
            </label>
            <label>
              Daily Markdown
              <textarea rows={5} name="body" defaultValue={cfg.body} />
            </label>
            <small>{help}</small>
            <label>
              Habits separated by commas
              <input name="habits" defaultValue={cfg.habits.join(", ")} />
            </label>
            <button className="primary">Save journal settings</button>
          </form>
          {prior && (
            <>
              <h3>Move open tasks from {entryDate(prior)}</h3>
              <small>Moving removes the original line and adds it here.</small>
              {tasks(prior.body)
                .filter(
                  (t) =>
                    canMove(prior.body, t.offset) &&
                    !t.done &&
                    t.text.trim() &&
                    !tasks(n.body).some((x) => x.text === t.text),
                )
                .map((t) => (
                  <button
                    key={t.offset}
                    onClick={() =>
                      change((d) => {
                        const a = d.notes.find((x) => x.id === prior.id)!,
                          b = d.notes.find((x) => x.id === n.id)!;
                        if (a.body === prior.body && b.body === n.body)
                          carry(a, b, t.offset);
                      })
                    }
                  >
                    Move {t.text}
                  </button>
                ))}
            </>
          )}
        </Dialog>
      )}
    </>
  );
}

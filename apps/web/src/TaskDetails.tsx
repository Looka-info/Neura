import { useState, useEffect, useMemo } from "react";
import { Dialog } from "../../../packages/ui";
import {
  parseTasks,
  updateTask,
  keys,
  type Task,
  type Fields,
} from "../../../packages/core/tasks";
import { openDoc, type Note } from "../../../packages/core/model";
import { change } from "../../../packages/core/store";
const options: Partial<Record<keyof Fields, string[]>> = {
  repeat: ["daily", "weekly", "monthly", "yearly"],
  priority: ["high", "medium", "low"],
  status: ["open", "in progress", "waiting"],
};
export function Details({ task, close }: { task: Task; close: () => void }) {
  const [error, fail] = useState("");
  return (
    <Dialog title="Task details" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            values = Object.fromEntries(
              keys.map((k) => [k, String(f.get(k))]),
            ) as Fields;
          if (values.start && values.due && values.start > values.due) {
            fail("Start must precede the due date.");
            return;
          }
          try {
            change((v) =>
              updateTask(
                v.notes.find((n) => n.id === task.n.id)!,
                task,
                String(f.get("title")),
                values,
                task.done,
              ),
            );
            close();
          } catch (e) {
            fail(String(e));
          }
        }}
      >
        <label>
          Task title
          <input required name="title" defaultValue={task.title} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {keys.map((k) => (
            <label key={k}>
              {k === "remind" ? "Reminder" : k[0].toUpperCase() + k.slice(1)}
              {options[k] ? (
                <select name={k} defaultValue={task.fields[k]}>
                  <option value="">None</option>
                  {options[k].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={
                    k === "remind"
                      ? "datetime-local"
                      : k === "project"
                        ? "text"
                        : "date"
                  }
                  name={k}
                  pattern="[^()]+"
                  defaultValue={task.fields[k]}
                />
              )}
            </label>
          ))}
        </div>
        <p>
          Reminders appear while NEURA is open. Completing a repeating task here
          creates the next occurrence.
        </p>
        {error && <p role="alert">{error}</p>}
        <button className="primary">Save task</button>
      </form>
    </Dialog>
  );
}
export function Reminders({ notes }: { notes: Note[] }) {
  const [time, tick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const pending = useMemo(
    () =>
      parseTasks(notes).filter(
        (t) =>
          !t.done && t.fields.remind && Date.parse(t.fields.remind) <= time,
      ),
    [notes, time],
  );
  const t = pending[0];
  if (!t) return null;
  return (
    <header className="reminder" role="status">
      <button onClick={() => change((v) => openDoc(v, t.n.id))}>
        Reminder · {t.title}
      </button>
      <button
        onClick={() =>
          change((v) =>
            updateTask(
              v.notes.find((n) => n.id === t.n.id)!,
              t,
              t.title,
              { ...t.fields, remind: "" },
              false,
            ),
          )
        }
      >
        Dismiss
      </button>
    </header>
  );
}

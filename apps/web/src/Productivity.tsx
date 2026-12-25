import { journal, entryDate } from "../../../packages/core/journal";
import { Details } from "./TaskDetails";
import {
  parseTasks,
  updateTask,
  type Task,
} from "../../../packages/core/tasks";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  LayoutGrid,
  List,
  ArrowUpRight,
} from "lucide-react";
import {
  note,
  edit,
  add,
  day,
  openDoc,
  type Note,
} from "../../../packages/core/model";
import { change } from "../../../packages/core/store";
import { tasks } from "../../../packages/search";
import { Btn } from "../../../packages/ui";
export const templates: Record<string, string> = {
  "Blank note": "",
  "Daily journal": "Intentions|Wins|Reflections",
  "Meeting notes": "Attendees|Agenda|Decisions|Action items",
  "Project plan": "Outcome|Milestones|Risks|Next steps",
  "Research paper": "Source|Hypothesis|Method|Results|Limitations",
  "Book summary": "Author|Key ideas|Quotes|Applications",
  "Personal knowledge entry": "Concept|Example|Connections",
  "Developer documentation": "Overview|Installation|Usage|Troubleshooting",
  "Study notes": "Topic|Recall questions|Practice",
  "Monthly review": "Highlights|Lessons|Priorities",
  "Weekly review": "Wins|Open loops|Next week",
  "Business idea": "Customer|Problem|Solution|Validation",
  "Content planning": "Audience|Outline|Distribution",
  "AI research": "Question|Dataset|Baseline|Evaluation|Findings",
};
export function insertTemplate(key: string) {
  const body = templates[key]
    ? "*" +
      day() +
      "*\n\n" +
      templates[key]
        .split("|")
        .map((h) => "## " + h + "\n\n")
        .join("")
    : "";
  change((d) => add(d, note(key === "Blank note" ? "Untitled" : key, body)));
}
export function Calendar({ notes }: { notes: Note[] }) {
  const [date, set] = useState(new Date());
  const y = date.getFullYear(),
    m = date.getMonth(),
    start = new Date(y, m, 1).getDay(),
    days = new Date(y, m + 1, 0).getDate();
  const due = notes.flatMap((n) => tasks(n.body)).filter((t) => !t.done);
  return (
    <section className="page">
      <header>
        <h1>{date.toLocaleString("en", { month: "long", year: "numeric" })}</h1>
        <div className="grow" />
        <Btn
          title="Previous month"
          icon={ChevronLeft}
          onClick={() => set(new Date(y, m - 1, 1))}
        />
        <button onClick={() => set(new Date())}>Today</button>
        <Btn
          title="Next month"
          icon={ChevronRight}
          onClick={() => set(new Date(y, m + 1, 1))}
        />
      </header>
      <p>Select a day to open its journal. A dot marks an existing entry.</p>
      <div className="calendar">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((x) => (
          <span key={x}>{x}</span>
        ))}
        {Array.from({ length: days }, (_, i) => {
          const key = day(new Date(y, m, i + 1)),
            count = due.filter((t) =>
              t.text.includes("@due(" + key + ")"),
            ).length;
          return (
            <button
              key={key}
              aria-label={key}
              className={day() === key ? "active" : ""}
              style={{ gridColumn: i ? undefined : start + 1 }}
              onClick={() => journal(key)}
            >
              {i + 1}
              {notes.some((n) => entryDate(n) === key) ? " •" : ""}
              {!!count && <small>{count} due</small>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
export function Tasks({ notes }: { notes: Note[] }) {
  const [filter, set] = useState("All"),
    [board, view] = useState(false);
  const [selected, select] = useState<Task>();
  const all = parseTasks(notes).map((t) => ({ ...t, due: t.fields.due }));
  const filters = ["All", "Today", "Upcoming", "Overdue", "Completed"];
  const list = all.filter(
    (t) =>
      filter === "All" ||
      (t.done
        ? filter === "Completed"
        : t.due &&
          (filter === "Today"
            ? t.due === day()
            : filter === "Upcoming"
              ? t.due > day()
              : filter === "Overdue" && t.due < day())),
  );
  function toggle(t: (typeof all)[number]) {
    change((d) => {
      const n = d.notes.find((n) => n.id === t.n.id)!;
      updateTask(n, t, t.title, t.fields, !t.done);
    });
  }
  const rows = list.map((t) => (
    <div className="task" key={t.n.id + t.offset}>
      <input
        type="checkbox"
        aria-label={t.text || "Task"}
        checked={t.done}
        onChange={() => toggle(t)}
      />
      <div className="grow">
        <div className={t.done ? "line-through" : ""}>
          {t.title || "Untitled task"}
        </div>
        <small>
          {[
            t.n.title,
            t.fields.project,
            t.fields.status,
            t.fields.priority,
            t.fields.repeat,
          ]
            .filter(Boolean)
            .join(" · ")}{" "}
          {t.due && " · " + t.due}
        </small>
      </div>
      <button onClick={() => select(t)}>Details</button>
      <Btn
        title="Open source"
        icon={ArrowUpRight}
        onClick={() => change((d) => openDoc(d, t.n.id))}
      />
    </div>
  ));
  return (
    <section className="page">
      <header>
        <h1>Tasks</h1>
        {selected && (
          <Details task={selected} close={() => select(undefined)} />
        )}
        <div className="grow" />
        <Btn
          title="Toggle board"
          icon={board ? List : LayoutGrid}
          onClick={() => view(!board)}
        />
      </header>
      <form
        className="capture"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            text = String(f.get("text")),
            date = f.get("date");
          change((d) => {
            const n =
              d.notes.find(
                (x) =>
                  x.title === "Task inbox" && x.folder === "Inbox" && !x.trash,
              ) ?? note("Task inbox");
            if (!d.notes.includes(n)) d.notes.unshift(n);
            edit(
              n,
              n.body +
                (n.body ? "\n" : "") +
                "- [ ] " +
                text +
                (date ? " @due(" + date + ")" : ""),
            );
          });
          e.currentTarget.reset();
        }}
      >
        <input name="text" required placeholder="Add a task…" />
        <input type="date" name="date" aria-label="Due date" />
        <Btn title="Add task" icon={Plus} />
      </form>
      <header>
        {filters.map((f) => (
          <button
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => set(f)}
          >
            {f}
          </button>
        ))}
      </header>
      {!rows.length ? (
        <p>
          No tasks in this view. Use Markdown checkboxes to add tasks from any
          note.
        </p>
      ) : board ? (
        <div className="grid grid-cols-2 gap-4">
          {[false, true].map((done) => (
            <div key={String(done)}>
              <h3>{done ? "Completed" : "Open"}</h3>
              {rows.filter((_, i) => list[i].done === done)}
            </div>
          ))}
        </div>
      ) : (
        rows
      )}
    </section>
  );
}

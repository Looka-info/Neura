import { day, edit, type Note } from "./model";
import { tasks } from "../search";
export const keys = [
  "start",
  "due",
  "repeat",
  "priority",
  "project",
  "remind",
  "status",
] as const;
export type Fields = Record<(typeof keys)[number], string>;
const taskCache = new WeakMap<
  Note,
  { body: string; items: ReturnType<typeof tasks> }
>();
function parsed(n: Note) {
  const old = taskCache.get(n);
  if (old?.body === n.body) return old.items;
  const items = tasks(n.body);
  taskCache.set(n, { body: n.body, items });
  return items;
}
export function parseTasks(notes: Note[]) {
  return notes.flatMap((n) =>
    parsed(n).map((t) => {
      const fields: Fields = {
        start: "",
        due: "",
        repeat: "",
        priority: "",
        project: "",
        remind: "",
        status: "",
      };
      const title = t.text
        .replace(
          /(?:^|\s)@(start|due|repeat|priority|project|remind|status)\(([^)\n]*)\)/g,
          (_, key: keyof Fields, value: string) => {
            fields[key] = value;
            return "";
          },
        )
        .trim();
      return { ...t, n, fields, title };
    }),
  );
}
export type Task = ReturnType<typeof parseTasks>[number];
export function advance(date: string, rule: string) {
  const d = new Date(date + "T12:00:00");
  if (!Number.isFinite(d.getTime()) || day(d) !== date)
    throw Error("Invalid recurrence date");
  if (rule === "monthly" || rule === "yearly") {
    const old = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + (rule === "monthly" ? 1 : 12));
    d.setDate(
      Math.min(old, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()),
    );
  } else d.setDate(d.getDate() + (rule === "weekly" ? 7 : 1));
  return day(d);
}
export function updateTask(
  n: Note,
  t: Task,
  title: string,
  fields: Fields,
  done: boolean,
) {
  if (n.body !== t.n.body) throw Error("The source changed. Reopen the task.");
  const pos = t.offset,
    end = n.body.indexOf("\n", pos),
    cut = end < 0 ? n.body.length : end,
    cr = n.body[cut - 1] === "\r" ? "\r" : "";
  const prefix = n.body.slice(n.body.lastIndexOf("\n", pos) + 1, pos);
  const line = (values: Fields) =>
    title +
    keys
      .map((key) => (values[key] ? " @" + key + "(" + values[key] + ")" : ""))
      .join("");
  let extra = "";
  if (
    done &&
    !t.done &&
    ["daily", "weekly", "monthly", "yearly"].includes(fields.repeat)
  ) {
    const next = {
      ...fields,
      status: "",
      due: advance(fields.due || day(), fields.repeat),
    };
    if (fields.start) next.start = advance(fields.start, fields.repeat);
    if (fields.remind)
      next.remind =
        advance(fields.remind.slice(0, 10), fields.repeat) +
        fields.remind.slice(10);
    const successor = prefix + " ] " + line(next);
    if (!n.body.split(/\r?\n/).includes(successor))
      extra = cr + "\n" + successor;
  }
  const same =
    title === t.title && keys.every((k) => fields[k] === t.fields[k]);
  edit(
    n,
    n.body.slice(0, pos) +
      (done ? "x" : " ") +
      (same ? n.body.slice(pos + 1, cut - cr.length) : "] " + line(fields)) +
      extra +
      cr +
      n.body.slice(cut),
  );
}

import { add, day, edit, note, openDoc, type Note, type Vault } from "./model";
import { change } from "./store";
import { tasks } from "../search";

export const defaults = {
  pattern: "{{date}}",
  body: "## Today\n\n- [ ] \n\n## Reflections\n",
  habits: [] as string[],
};
export function render(
  text: string,
  date: string,
  title: string,
  folder: string,
) {
  const d = new Date(date + "T12:00:00");
  const values: Record<string, string> = {
    date,
    title,
    folder,
    time: new Date().toTimeString().slice(0, 5),
    weekday: d.toLocaleDateString("en", { weekday: "long" }),
    month: d.toLocaleDateString("en", { month: "long" }),
    year: String(d.getFullYear()),
  };
  return text.replace(
    /{{(date|time|title|folder|weekday|month|year)}}/g,
    (_, key: string) => values[key],
  );
}
export function entryDate(n: Note) {
  return (
    n.journalDate ??
    (n.folder === "Daily" &&
    /^\d{4}-\d{2}-\d{2}$/.test(n.title) &&
    day(new Date(n.title + "T12:00:00")) === n.title
      ? n.title
      : undefined)
  );
}
export function shift(date: string, delta: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + delta);
  return day(d);
}
export function openJournal(v: Vault, date: string) {
  const existing = v.notes.find((n) => !n.trash && entryDate(n) === date);
  if (existing) {
    existing.journalDate = date;
    openDoc(v, existing.id);
    return;
  }
  const cfg = v.journal ?? defaults;
  const title = render(cfg.pattern, date, date, "Daily");
  const n = note(title, render(cfg.body, date, title, "Daily"), "Daily");
  n.journalDate = date;
  if (cfg.habits.length)
    n.properties = cfg.habits.map((name) => ({
      name: "Habit · " + name,
      type: "Boolean",
      value: "false",
    }));
  add(v, n);
}
export function journal(date = day()) {
  change((v) => openJournal(v, date));
}
export function review(v: Vault, date: string, monthly: boolean) {
  const first = monthly
    ? date.slice(0, 7) + "-01"
    : shift(date, -((new Date(date + "T12:00:00").getDay() + 6) % 7));
  const key =
    (monthly ? "Monthly review " : "Weekly review ") +
    (monthly ? first.slice(0, 7) : first);
  const found = v.notes.find((n) => !n.trash && n.reviewKey === key);
  if (found) {
    openDoc(v, found.id);
    return;
  }
  const entries = v.notes
    .filter((n) => {
      const d = entryDate(n);
      return (
        !n.trash &&
        d &&
        d >= first &&
        (monthly ? d.slice(0, 7) === first.slice(0, 7) : d < shift(first, 7))
      );
    })
    .sort((a, b) => entryDate(a)!.localeCompare(entryDate(b)!));
  const body = entries
    .map(
      (n) =>
        "- [[" +
        n.title +
        "]]" +
        (n.properties ?? [])
          .filter((p) => p.name === "Mood" || p.name.startsWith("Habit · "))
          .map((p) => " · " + p.name + " " + p.value)
          .join(""),
    )
    .join("\n");
  const draft = note(
    key,
    "## Journal entries\n\n" +
      body +
      "\n\n## Wins\n\n## Lessons\n\n## Next priorities\n",
    "Reviews",
  );
  draft.reviewKey = key;
  add(v, draft);
}
export function canMove(body: string, offset: number) {
  const start = body.lastIndexOf("\n", offset) + 1,
    end = body.indexOf("\n", offset);
  if (!/^[-+*]\s+\[$/.test(body.slice(start, offset))) return false;
  return (
    end < 0 || /^(?:\s*$|[-+*]\s|\r?\n(?![ \t]))/.test(body.slice(end + 1))
  );
}
export function carry(from: Note, to: Note, offset: number) {
  const t = tasks(from.body).find(
    (t) => t.offset === offset && !t.done && t.text.trim(),
  );
  if (!t || tasks(to.body).some((x) => x.text === t.text)) return;
  const start = from.body.lastIndexOf("\n", offset) + 1,
    end = from.body.indexOf("\n", offset);
  if (!canMove(from.body, offset)) return;
  edit(to, to.body.trimEnd() + "\n\n- [ ] " + t.text + "\n");
  edit(
    from,
    from.body.slice(0, start) + (end < 0 ? "" : from.body.slice(end + 1)),
  );
}

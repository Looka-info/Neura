import { unified } from "unified";
import parse from "remark-parse";
import { visit } from "unist-util-visit";
import type { Root } from "mdast";
import { day, live, type Note, type Vault } from "../core/model";
export const normalize = (s: string) =>
  s.trim().normalize("NFKC").toLowerCase();
const parser = unified().use(parse);
const pattern = /(!?)\[\[([^\]|#\n]+)(#[^\]|\n]*)?(?:\|([^\]\n]+))?\]\]/g;
export function links(body: string) {
  const out: {
    name: string;
    start: number;
    end: number;
    label: string;
    anchor: string;
  }[] = [];
  const yaml =
    body.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/)?.[0].length ?? 0;
  visit(parser.parse(body), "text", (n) => {
    const offset = n.position!.start.offset!;
    for (const m of body
      .slice(offset, n.position!.end.offset)
      .matchAll(pattern)) {
      const start = offset + m.index! + 2 + m[1].length;
      if (start < yaml || body[offset + m.index! - 1] === "\\") continue;
      out.push({
        name: m[2],
        start,
        end: start + m[2].length,
        label: m[4] || m[2],
        anchor: m[3] || "",
      });
    }
  });
  return out;
}
export function wiki() {
  return (tree: Root) =>
    visit(tree, "text", (n, i, parent) => {
      if (
        !parent ||
        i === undefined ||
        parent.type === "link" ||
        !n.value.includes("[[")
      )
        return;
      let pos = 0;
      const parts: Root["children"] = [];
      for (const m of n.value.matchAll(pattern)) {
        parts.push(
          { type: "text", value: n.value.slice(pos, m.index) },
          {
            type: "link",
            url:
              (m[1] ? "neura-embed/" : "neura/") +
              encodeURIComponent(m[2] + (m[3] || "")),
            children: [{ type: "text", value: m[4] || m[2] + (m[3] || "") }],
          },
        );
        pos = m.index! + m[0].length;
      }
      if (!pos) return;
      parts.push({ type: "text", value: n.value.slice(pos) });
      parent.children.splice(i, 1, ...(parts as typeof parent.children));
      return i + parts.length;
    });
}
export function matches(notes: Note[], name: string) {
  return notes.filter((n) => normalize(n.title) === normalize(name));
}
export function renamePlan(v: Vault, n: Note, title: string) {
  if (!title.trim() || /[\n#|[\]]/.test(title))
    throw Error(
      "Choose a title without brackets, pipes, hashes or line breaks.",
    );
  if (
    matches(live(v.notes), title).some((x) => x.id !== n.id) ||
    matches(live(v.notes), n.title).length > 1
  )
    throw Error("Ambiguous title. Rename without updating references.");
  return live(v.notes).flatMap((x) => {
    const refs = links(x.body).filter(
      (r) => normalize(r.name) === normalize(n.title),
    );
    if (!refs.length) return [];
    let body = x.body;
    for (const r of refs.reverse())
      body = body.slice(0, r.start) + title + body.slice(r.end);
    return [{ id: x.id, title: x.title, body }];
  });
}
export function tasks(body: string) {
  const result: { offset: number; done: boolean; text: string }[] = [];
  visit(parser.parse(body), "listItem", (n) => {
    const i = n.position!.start.offset!,
      m = body.slice(i).match(/^([-+*]|\d+\.)\s+\[([ xX])\][ \t]*([^\r\n]*)/);
    if (m)
      result.push({
        offset: i + m[0].indexOf("[") + 1,
        done: m[2] !== " ",
        text: m[3],
      });
  });
  return result;
}
type Entry = {
  title: string;
  body: string;
  all: string;
  refs: string[];
  tags: string[];
};
export class Index {
  data = new Map<string, Entry>();
  sync(notes: Note[]) {
    const ids = new Set(notes.map((n) => n.id));
    for (const id of this.data.keys()) if (!ids.has(id)) this.data.delete(id);
    for (const n of notes) {
      const old = this.data.get(n.id);
      if (old?.title === n.title && old.body === n.body) continue;
      const all = normalize(n.title + " " + n.body);
      this.data.set(n.id, {
        title: n.title,
        body: n.body,
        all,
        refs: links(n.body).map((r) => normalize(r.name)),
        tags: Array.from(
          all.matchAll(/(?:^|\s)#([\p{L}\d_-]+)/gu),
          (m) => m[1],
        ),
      });
    }
    return this;
  }
  find(notes: Note[], q: string) {
    const words = normalize(q).match(/"[^"]*"|\S+/g) ?? [];
    const incoming = new Set(
      Array.from(this.data.values()).flatMap((e) => e.refs),
    );
    return notes.filter((n) => {
      const e = this.data.get(n.id)!;
      return words.every((w) => {
        const [key, val] = w.split(":");
        if (!val) {
          if (w.startsWith('"')) return e.all.includes(w.slice(1, -1));
          if (e.all.includes(w)) return true;
          let j = 0;
          for (const ch of normalize(n.title)) if (ch === w[j]) j++;
          return j === w.length;
        }
        switch (key) {
          case "folder":
            return normalize(n.folder).includes(val);
          case "tag":
            return e.tags.includes(val);
          case "type":
            return (
              ["note", "md"].includes(val) ||
              !!n.attachments?.some((a) => a.type.split("/").includes(val))
            );
          case "property": {
            const [name, ...values] = val.split("=");
            return !!n.properties?.some(
              (p) =>
                normalize(p.name) === name &&
                normalize(p.value).includes(values.join("=")),
            );
          }
          case "is":
            return val === "favorite"
              ? n.favorite
              : val === "orphan" &&
                  !incoming.has(normalize(n.title)) &&
                  !e.refs.length;
          case "has":
            return val === "task"
              ? /\[[ x]\]/i.test(n.body)
              : val === "image" &&
                  (n.body.includes("![") ||
                    !!n.attachments?.some((a) => a.type.startsWith("image/")));
          case "created":
          case "modified":
            return (
              day(new Date(key === "created" ? n.created : n.updated)) ===
              (val === "today" ? day() : val)
            );
          default:
            return e.all.includes(w);
        }
      });
    });
  }
}

export type Target = {
  name: string;
  start: number;
  end: number;
  sectionEnd: number;
  depth: number;
};
export function anchors(body: string) {
  const entries: Target[] = [];
  const metadata =
    body.match(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/)?.[0].length ?? 0;
  const stack: Target[] = [];
  visit(parser.parse(body), (node) => {
    const start = node.position?.start.offset,
      end = node.position?.end.offset;
    if (start === undefined || end === undefined || start < metadata) return;
    if (node.type === "heading") {
      let name = "";
      visit(node, (n) => {
        if (n.type === "text" || n.type === "inlineCode") name += n.value;
      });
      while (stack.length && stack.at(-1)!.depth >= node.depth)
        stack.pop()!.sectionEnd = start;
      const item = {
        name,
        start,
        end,
        sectionEnd: body.length,
        depth: node.depth,
      };
      stack.push(item);
      entries.push(item);
    }
    if (node.type === "paragraph") {
      const last = node.children.at(-1);
      const id =
        last?.type === "text" &&
        last.value.match(/(?:^|\s)(\^[\p{L}\p{N}_-]+)\s*$/u);
      if (id)
        entries.push({ name: id[1], start, end, sectionEnd: end, depth: 0 });
    }
  });
  return entries;
}
export function resolveAnchor(body: string, anchor: string) {
  const key = normalize(anchor.replace(/^#/, ""));
  const found = anchors(body).filter((t) => normalize(t.name) === key);
  return found.length === 1 ? found[0] : undefined;
}

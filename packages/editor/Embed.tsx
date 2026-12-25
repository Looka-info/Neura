import type { Note, Vault } from "../core/model";
import { links, matches, resolveAnchor } from "../search";
import { follow } from "./Links";

// Render plain text only. Each preview shares one expansion budget across branches.
export function excerpt(notes: Note[], source: Note, ref: string) {
  let remaining = 12;
  function expand(path: string[], name: string, anchor: string): string {
    if (remaining-- <= 0 || path.length >= 5) return "[Preview limit]";
    const found = matches(notes, name);
    if (found.length !== 1)
      return found.length ? "[Ambiguous note]" : "[Missing note]";
    const n = found[0];
    if (path.includes(n.id)) return "[Circular reference]";
    const t = anchor ? resolveAnchor(n.body, anchor) : undefined;
    if (anchor && !t) return "[Missing or ambiguous reference]";
    const body = n.body.slice(t?.start ?? 0, t?.sectionEnd).slice(0, 1800);
    let result = "",
      pos = 0;
    for (const r of links(body)) {
      if (body.slice(r.start - 3, r.start) !== "![[") continue;
      const end = body.indexOf("]]", r.start);
      if (end < 0) continue;
      result +=
        body.slice(pos, r.start - 3) +
        expand([...path, n.id], r.name, r.anchor);
      pos = end + 2;
      if (result.length >= 1800 || remaining <= 0) break;
    }
    const text = result + body.slice(pos);
    return (
      text.slice(0, 1800) +
      (text.length > 1800 ||
      (t?.sectionEnd ?? n.body.length) - (t?.start ?? 0) > 1800
        ? "…"
        : "")
    );
  }
  const [name, anchor = ""] = ref.split("#", 2);
  return expand([source.id], name, anchor);
}
export function Embed({
  refText,
  v,
  source,
}: {
  refText: string;
  v: Vault;
  source: Note;
}) {
  const [name, anchor] = refText.split("#", 2);
  return (
    <span className="note-embed">
      <button className="wiki" onClick={() => follow(name, anchor)}>
        {refText}
      </button>
      <span>
        {excerpt(
          v.notes.filter((n) => !n.trash),
          source,
          refText,
        )}
      </span>
    </span>
  );
}

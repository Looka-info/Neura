import { useState } from "react";
import type { Note } from "../core/model";
import { Dialog } from "../ui";
import { jumpTo } from "./Links";

export function occurrences(body: string, term: string, limit = 200) {
  if (!term) return [];
  const result: { start: number; end: number }[] = [];
  const pattern = new RegExp(
    term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    "giu",
  );
  for (const match of body.matchAll(pattern)) {
    result.push({ start: match.index, end: match.index + match[0].length });
    if (result.length >= limit) break;
  }
  return result;
}
export function firstHit(body: string, q: string) {
  for (const term of q.match(/"[^"]+"|\S+/g) ?? []) {
    if (term.includes(":") && !term.startsWith("tag:")) continue;
    const hit = occurrences(
      body,
      term.replace(/^tag:/, "#").replace(/^"|"$/g, ""),
      1,
    )[0];
    if (hit) return hit;
  }
}
export function Snippet({
  text,
  start,
  end,
}: {
  text: string;
  start: number;
  end: number;
}) {
  return (
    <span
      style={{
        display: "block",
        fontSize: 13,
        whiteSpace: "normal",
        overflowWrap: "anywhere",
      }}
    >
      {start > 46 ? "…" : ""}
      {text.slice(Math.max(0, start - 46), start)}
      <mark>{text.slice(start, end)}</mark>
      {text.slice(end, end + 72)}
      {end + 72 < text.length ? "…" : ""}
    </span>
  );
}
export function Find({ n, close }: { n: Note; close: () => void }) {
  const [q, set] = useState("");
  const hits = occurrences(n.body, q);
  function go(hit: (typeof hits)[number]) {
    close();
    requestAnimationFrame(() => jumpTo(n.id, hit.start, hit.end));
  }
  return (
    <Dialog title="Find in note" close={close}>
      <input
        aria-label="Find in note"
        autoFocus
        value={q}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits.length) go(hits[0]);
        }}
      />
      <small aria-live="polite">
        {q
          ? hits.length === 200
            ? "First 200 matches"
            : hits.length + " found"
          : "Enter text to search this note."}
      </small>
      {hits.map((hit) => (
        <button key={hit.start} className="row" onClick={() => go(hit)}>
          <Snippet text={n.body} {...hit} />
        </button>
      ))}
    </Dialog>
  );
}

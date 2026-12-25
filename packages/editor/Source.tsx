import { useRef, useState } from "react";
import type { Vault } from "../core/model";
const snippets: Record<string, string> = {
  heading: "## ",
  text: "",
  todo: "- [ ] ",
  table: "| Name | Value |\n| --- | --- |\n|  |  |",
  code: "```\n\n```",
  image: "![Description](path)",
  quote: "> ",
  callout: "> [!NOTE]\n> ",
  divider: "\n---\n",
  math: "$$\n\n$$",
  diagram: "```mermaid\nflowchart LR\n  A --> B\n```",
  mention: "[[",
  embed: "![[",
  date: "",
};
export function Source({
  body,
  v,
  save,
}: {
  body: string;
  v: Vault;
  save: (s: string) => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [hint, set] = useState<{ q: string; pos: number; link: boolean }>(),
    [index, mark] = useState(0);
  const choices = hint
    ? (hint.link
        ? v.notes.filter((x) => !x.trash).map((n) => n.title)
        : Object.keys(snippets)
      )
        .filter((k) => k.toLowerCase().includes(hint.q.toLowerCase()))
        .slice(0, 8)
    : [];
  function replace(start: number, end: number, value: string, select = 0) {
    save(body.slice(0, start) + value + body.slice(end));
    set(undefined);
    requestAnimationFrame(() => {
      const a = input.current;
      a?.focus();
      const to = start + value.length - select;
      a?.setSelectionRange(to, to);
    });
  }
  function choose(key: string) {
    if (hint)
      replace(
        hint.pos - hint.q.length - (hint.link ? 0 : 1),
        hint.pos,
        hint.link
          ? key + "]]"
          : key === "date"
            ? new Date().toLocaleDateString()
            : snippets[key],
      );
  }
  return (
    <>
      <textarea
        ref={input}
        aria-label="Markdown"
        spellCheck
        placeholder="Start writing in Markdown… Type / for commands."
        value={body}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape") {
            set(undefined);
            return;
          }
          if (
            choices.length &&
            ["ArrowDown", "ArrowUp", "Enter"].includes(e.key)
          ) {
            e.preventDefault();
            if (e.key === "Enter") choose(choices[index]);
            else
              mark(
                (index + (e.key === "ArrowDown" ? 1 : -1) + choices.length) %
                  choices.length,
              );
            return;
          }
          if (!e.ctrlKey && !e.metaKey) return;
          const a = e.currentTarget,
            s = a.selectionStart,
            t = a.selectionEnd,
            text = body.slice(s, t);
          const k = e.key.toLowerCase();
          if (!["b", "i", "l"].includes(k)) return;
          e.preventDefault();
          const wrap = k === "b" ? "**" : "*";
          if (k === "l") replace(s, t, "[" + text + "](https://)", 1);
          else replace(s, t, wrap + text + wrap, text ? 0 : wrap.length);
        }}
        onClick={() => set(undefined)}
        onChange={(e) => {
          const a = e.target;
          save(a.value);
          const m = a.value
            .slice(0, a.selectionStart)
            .match(/(?:\[\[([^\]\n]*)|(?:^|\s)\/(\w*))$/);
          mark(0);
          set(
            m
              ? {
                  q: m[1] ?? m[2],
                  link: m[1] !== undefined,
                  pos: a.selectionStart,
                }
              : undefined,
          );
        }}
      />
      {choices.length > 0 && (
        <div className="suggest" role="listbox" aria-label="Suggestions">
          {choices.map((k, i) => (
            <button
              role="option"
              aria-selected={i === index}
              className={i === index ? "active" : ""}
              key={k + i}
              onClick={() => choose(k)}
            >
              {k}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

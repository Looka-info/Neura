import { protectedCards } from "./movement";
import { useMemo, useState } from "react";
import { type Board, type Card } from "../core/model";
import { Dialog } from "../ui";
const modes = [
  "Grid",
  "Tree",
  "Radial",
  "Hierarchical",
  "Force-directed",
  "Horizontal",
  "Vertical",
] as const;
type Mode = (typeof modes)[number];
export function arrange(b: Board, mode: Mode): Card[] {
  const cards = structuredClone(b.cards);
  const fixed = protectedCards(cards);
  const cols = Math.ceil(Math.sqrt(cards.length));
  const w = Math.max(320, ...cards.map((c) => c.width)) + 64,
    h = Math.max(220, ...cards.map((c) => c.height)) + 56;
  const indices = new Map(cards.map((c, i) => [c.id, i]));
  const neighbors = cards.map(() => [] as number[]),
    incoming = cards.map(() => 0);
  for (const e of b.edges) {
    const i = indices.get(e.source)!,
      j = indices.get(e.target)!;
    neighbors[i].push(j);
    incoming[j]++;
  }
  const queue = incoming.flatMap((n, i) => (n === 0 ? [i] : [])),
    depth = cards.map(() => 0);
  for (let k = 0; k < queue.length; k++) {
    const i = queue[k];
    for (const j of neighbors[i]) {
      depth[j] = Math.max(depth[j], depth[i] + 1);
      if (--incoming[j] === 0) queue.push(j);
    }
  }
  const seen = new Set(queue);
  for (let i = 0; i < cards.length; i++) if (!seen.has(i)) queue.push(i);
  const ranks = new Map<number, number>();
  const radius = Math.max(w, h) * (Math.max(6, cards.length - 1) / 5.5);
  queue.forEach((i, k) => {
    const c = cards[i];
    if (fixed.has(c.id)) return;
    const level = depth[i],
      rank = ranks.get(level) ?? 0;
    ranks.set(level, rank + 1);
    c.x = (k % cols) * w;
    c.y = Math.floor(k / cols) * h;
    if (mode === "Horizontal") {
      c.x = k * w;
      c.y = 0;
    }
    if (mode === "Vertical") {
      c.x = 0;
      c.y = k * h;
    }
    if (mode === "Tree") {
      c.x = rank * w;
      c.y = level * h;
    }
    if (mode === "Hierarchical") {
      c.x = level * w;
      c.y = rank * h;
    }
    if (mode === "Radial" && k) {
      const angle = ((k - 1) * 2 * Math.PI) / (cards.length - 1);
      c.x = Math.round(radius * Math.cos(angle));
      c.y = Math.round(radius * Math.sin(angle));
    }
  });
  if (mode === "Force-directed" && cards.length <= 300) {
    for (let pass = 0; pass < 80; pass++) {
      for (let i = 0; i < cards.length; i++)
        for (let j = i + 1; j < cards.length; j++) {
          const a = cards[i],
            b = cards[j],
            x = (a.x - b.x) / w,
            y = (a.y - b.y) / h,
            len = Math.max(Math.hypot(x, y), 0.01);
          const pull = neighbors[i].includes(j) || neighbors[j].includes(i);
          const force =
            (Math.max(1.3 - len, 0) * 0.23 +
              (pull ? -0.033 * (len - 1.3) : 0.018 / len)) /
            len;
          if (!fixed.has(a.id)) {
            a.x += x * w * force;
            a.y += y * h * force;
          }
          if (!fixed.has(b.id)) {
            b.x -= x * w * force;
            b.y -= y * h * force;
          }
        }
    }
  }
  return cards;
}
export function Layout({
  b,
  apply,
  close,
}: {
  b: Board;
  apply: (cards: Card[]) => void;
  close: () => void;
}) {
  const [mode, set] = useState<Mode>("Grid");
  const result = useMemo(() => arrange(b, mode), [b, mode]);
  const fixed = protectedCards(b.cards);
  const x = Math.min(...result.map((c) => c.x)),
    y = Math.min(...result.map((c) => c.y));
  const w = Math.max(...result.map((c) => c.x + c.width)) - x,
    h = Math.max(...result.map((c) => c.y + c.height)) - y;
  const centers = new Map(
    result.map((c) => [c.id, { x: c.x + c.width / 2, y: c.y + c.height / 2 }]),
  );
  return (
    <Dialog title="Preview layout" close={close}>
      <select
        aria-label="Layout"
        value={mode}
        onChange={(e) => set(e.target.value as Mode)}
      >
        {modes.map((k) => (
          <option
            disabled={k === "Force-directed" && result.length > 300}
            key={k}
          >
            {k}
          </option>
        ))}
      </select>
      <svg
        width="100%"
        height="260"
        viewBox={[x - 20, y - 20, w + 40, h + 40].join(" ")}
      >
        {b.edges.map((e) => {
          const a = centers.get(e.source)!,
            c = centers.get(e.target)!;
          return (
            <line
              key={e.id}
              stroke={e.color}
              strokeWidth="5"
              x1={a.x}
              x2={c.x}
              y1={a.y}
              y2={c.y}
            />
          );
        })}
        {result.map((c) => (
          <rect
            key={c.id}
            rx={12}
            x={c.x}
            y={c.y}
            width={c.width}
            height={c.height}
            fill={fixed.has(c.id) ? "var(--muted)" : "var(--accent)"}
            opacity=".75"
          />
        ))}
      </svg>
      <p>
        Locked cards stay in place. Frames and their contents are arranged
        separately.
      </p>
      <button className="primary" onClick={() => apply(result)}>
        Apply layout
      </button>
    </Dialog>
  );
}

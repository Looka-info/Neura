import type Sigma from "sigma";
import type { Note } from "../core/model";

export function growth(graph: Sigma, notes: Note[]) {
  const g = graph.getGraph(),
    index = new Map(notes.map((n, i) => [n.id, i]));
  const original = notes.map((n) => ({ ...g.getNodeAttributes(n.id) }));
  const edges = g
    .edges()
    .map((key) => ({
      key,
      a: index.get(g.source(key))!,
      b: index.get(g.target(key))!,
      attrs: { ...g.getEdgeAttributes(key) },
    }));
  const extent = Math.sqrt(notes.length) * 1.4 + 2;
  const points = notes.map((n, i) => ({
    id: n.id,
    x: Math.cos(i * 2.4) * Math.sqrt(i + 1),
    y: Math.sin(i * 2.4) * Math.sqrt(i + 1),
    vx: 0,
    vy: 0,
    degree: 0,
  }));
  const box = graph.getCustomBBox();
  let count = 0;
  function reveal(next: number) {
    if (!count)
      graph.setCustomBBox({ x: [-extent, extent], y: [-extent, extent] });
    count = next;
    for (const p of points) p.degree = 0;
    for (const { key, a, b } of edges) {
      const hidden = a >= count || b >= count;
      if (!hidden) {
        points[a].degree++;
        points[b].degree++;
      }
      g.mergeEdgeAttributes(key, {
        hidden,
        type: "line",
        size: 0.7,
        color: "#49445f",
      });
    }
    points.forEach((p, i) =>
      g.mergeNodeAttributes(p.id, {
        hidden: i >= count,
        label: "",
        color: "#f5e984",
        size:
          Math.max(2, Math.min(6, 60 / Math.sqrt(notes.length))) +
          Math.sqrt(p.degree) * 1.3,
        x: p.x,
        y: p.y,
      }),
    );
  }
  function step() {
    const stride = Math.max(1, Math.ceil(count / 210));
    for (let i = 0; i < count; i++) {
      const a = points[i];
      a.vx -= a.x * 0.008;
      a.vy -= a.y * 0.008;
      for (let j = i + 1; j < count; j += stride) {
        const b = points[j],
          dx = a.x - b.x,
          dy = a.y - b.y;
        const force = (0.018 * stride) / (0.08 + dx * dx + dy * dy);
        a.vx += dx * force;
        a.vy += dy * force;
        b.vx -= dx * force;
        b.vy -= dy * force;
      }
    }
    for (const { a, b } of edges) {
      if (a >= count || b >= count) continue;
      const u = points[a],
        v = points[b],
        k = 0.055 / Math.sqrt(Math.max(u.degree, v.degree));
      const dx = (v.x - u.x) * k,
        dy = (v.y - u.y) * k;
      u.vx += dx;
      u.vy += dy;
      v.vx -= dx;
      v.vy -= dy;
    }
    for (let i = 0; i < count; i++) {
      const p = points[i];
      p.x += p.vx *= 0.78;
      p.y += p.vy *= 0.78;
      g.mergeNodeAttributes(p.id, { x: p.x, y: p.y });
    }
  }
  function restore() {
    if (!count) return;
    count = 0;
    points.forEach((p, i) => g.replaceNodeAttributes(p.id, original[i]));
    for (const e of edges) g.replaceEdgeAttributes(e.key, e.attrs);
    graph.setCustomBBox(box);
  }
  return { reveal, step, restore };
}

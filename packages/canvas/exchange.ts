import { z } from "zod";
import {
  board,
  card,
  id,
  note,
  type Board,
  type Vault,
  type Note,
} from "../core/model";
import { download } from "../ui";
const node = z.object({
  type: z.enum(["text", "group", "link"]),
  id: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  text: z.string().optional(),
  label: z.string().optional(),
  url: z.string().optional(),
});
const edge = z.object({
  fromNode: z.string(),
  toNode: z.string(),
  label: z.string().optional(),
});
const schema = z.object({
  nodes: z.array(node).max(5000),
  edges: z.array(edge).max(20000).default([]),
});
export function fromCanvas(name: string, raw: unknown) {
  const parsed = schema.parse(raw);
  const b = board(name),
    notes: Note[] = [],
    ids = new Map<string, string>();
  for (const item of parsed.nodes) {
    if (ids.has(item.id)) throw Error("Duplicate node ID");
    const text = item.text ?? item.url ?? "",
      heading = text.match(/^# (.+)\n\n/);
    const n = note(
      item.label || heading?.[1] || text.slice(0, 48) || "Untitled",
      text.slice(heading?.[0].length ?? 0),
      "Imported",
    );
    const c = card(
      n.id,
      item.x,
      item.y,
      item.type === "group" ? "frame" : "note",
    );
    c.width = Math.max(180, item.width);
    c.height = Math.max(75, item.height);
    notes.push(n);
    b.cards.push(c);
    ids.set(item.id, c.id);
  }
  for (const e of parsed.edges) {
    const source = ids.get(e.fromNode),
      target = ids.get(e.toNode);
    if (!source || !target) throw Error("Unknown edge endpoint");
    b.edges.push({
      id: id(),
      source,
      target,
      label: e.label ?? "",
      color: "#a78bfa",
      sourceHandle: "right",
      targetHandle: "left",
    });
  }
  return { b, notes };
}
export function toCanvas(v: Vault, b: Board) {
  const sources = new Map(
    v.notes.filter((n) => !n.trash).map((n) => [n.id, n]),
  );
  const nodes = b.cards
    .filter((c) => sources.has(c.note))
    .map((c) => {
      const n = sources.get(c.note)!;
      return {
        id: c.id,
        x: Math.round(c.x),
        y: Math.round(c.y),
        width: Math.round(c.width),
        height: Math.round(c.height),
        ...(c.kind === "frame"
          ? { type: "group", label: n.title }
          : { type: "text", text: "# " + n.title + "\n\n" + n.body }),
      };
    });
  const ids = new Set(nodes.map((n) => n.id));
  return {
    nodes,
    edges: b.edges
      .filter((e) => ids.has(e.source) && ids.has(e.target))
      .map((e) => ({
        id: e.id,
        fromNode: e.source,
        toNode: e.target,
        label: e.label,
      })),
  };
}
export async function exportDrawing(v: Vault, b: Board, format: "png" | "svg") {
  const { nodes, edges } = toCanvas(v, b);
  const ink = b.ink ?? [];
  if (!nodes.length && !ink.length) throw Error("This canvas is empty.");
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  function include(px: number, py: number) {
    left = Math.min(left, px);
    top = Math.min(top, py);
    right = Math.max(right, px);
    bottom = Math.max(bottom, py);
  }
  for (const n of nodes) {
    include(n.x, n.y);
    include(n.x + n.width, n.y + n.height);
  }
  for (const s of ink) for (const p of s.points) include(p.x, p.y);
  const x = Math.floor(left) - 36,
    y = Math.floor(top) - 36,
    width = Math.ceil(right) - x + 36,
    height = Math.ceil(bottom) - y + 36;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  function append(
    tag: string,
    attrs: Record<string, string | number>,
    text?: string,
  ) {
    const el = document.createElementNS(svg.namespaceURI, tag);
    for (const [key, val] of Object.entries(attrs))
      el.setAttribute(key, String(val));
    if (text) el.textContent = text;
    svg.append(el);
  }
  svg.setAttribute("viewBox", [x, y, width, height].join(" "));
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(height));
  append("rect", { x, y, width, height, fill: "#111218" });
  for (const s of ink) {
    const a = s.points[0],
      z = s.points.at(-1)!;
    const style = {
      fill: "none",
      stroke: s.color,
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    };
    const w = Math.abs(a.x - z.x),
      h = Math.abs(a.y - z.y);
    if (s.type === "rect")
      append("rect", {
        ...style,
        x: Math.min(a.x, z.x),
        y: Math.min(a.y, z.y),
        width: w,
        height: h,
      });
    else if (s.type === "circle")
      append("ellipse", {
        ...style,
        cx: (a.x + z.x) / 2,
        cy: (a.y + z.y) / 2,
        rx: w / 2,
        ry: h / 2,
      });
    else
      append("polyline", {
        ...style,
        points: s.points.map((p) => p.x + "," + p.y).join(" "),
      });
  }
  const counts = new Map(b.cards.map((c) => [c.id, c.comments?.length]));
  const centers = new Map(
    nodes.map((c) => [c.id, { x: c.x + c.width / 2, y: c.y + c.height / 2 }]),
  );
  for (const e of edges) {
    const a = centers.get(e.fromNode)!,
      d = centers.get(e.toNode)!;
    append("line", {
      x1: a.x,
      y1: a.y,
      x2: d.x,
      y2: d.y,
      stroke: "#a78bfa",
      "stroke-width": 2,
    });
  }
  for (const n of nodes.sort(
    (a, b) => Number(b.type === "group") - Number(a.type === "group"),
  )) {
    const chars = Math.max(8, Math.floor((n.width - 32) / 9));
    append("rect", {
      x: n.x,
      y: n.y,
      width: n.width,
      height: n.height,
      rx: 14,
      stroke: "#8376ac",
      fill: n.type === "group" ? "none" : "#1e2029",
    });
    const count = counts.get(n.id);
    if (count)
      append(
        "text",
        {
          x: n.x + n.width - 10,
          y: n.y + n.height - 8,
          "text-anchor": "end",
          fill: "#c4b5fd",
          "font-size": 11,
        },
        count + (count === 1 ? " comment" : " comments"),
      );
    const [title, ...lines] = ("text" in n ? n.text.slice(2) : n.label).split(
      "\n",
    );
    append(
      "text",
      {
        x: n.x + 16,
        y: n.y + 29,
        "font-size": 17,
        "font-family": "sans-serif",
        fill: "#ffffff",
      },
      title.slice(0, chars),
    );
    const body = lines.join(" ").trim();
    for (
      let i = 0;
      i <
      Math.min(
        Math.floor((n.height - (count ? 68 : 48)) / 20),
        Math.ceil(body.length / chars),
      );
      i++
    )
      append(
        "text",
        {
          x: n.x + 16,
          y: n.y + 56 + i * 20,
          "font-size": 14,
          "font-family": "sans-serif",
          fill: "#d3d3dd",
        },
        body.slice(i * chars, (i + 1) * chars),
      );
  }
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
    type: "image/svg+xml",
  });
  if (format === "svg") {
    download(b.title + ".svg", blob);
    return;
  }
  const img = new Image();
  img.src = URL.createObjectURL(blob);
  try {
    await img.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(2, 4096 / Math.max(width, height));
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const png = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) =>
        b ? resolve(b) : reject(Error("PNG encoding failed")),
      ),
    );
    download(b.title + ".png", png);
  } finally {
    URL.revokeObjectURL(img.src);
  }
}

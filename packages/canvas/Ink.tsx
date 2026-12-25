import { useRef, useState } from "react";
import { useReactFlow, ViewportPortal } from "@xyflow/react";
import { type Board, id, colors } from "../core/model";
import { Btn } from "../ui";
import { Pencil, Square, Circle, Minus, Eraser, X } from "lucide-react";
type Stroke = NonNullable<Board["ink"]>[number];
type Dot = Stroke["points"][number];
export function Ink({
  b,
  active,
  stop,
  update,
}: {
  b: Board;
  active: boolean;
  stop: () => void;
  update: (fn: (board: Board) => void) => void;
}) {
  const flow = useReactFlow();
  const [tool, choose] = useState<Stroke["type"] | "erase">("pen"),
    [color, tint] = useState(colors[0]),
    [draft, set] = useState<Stroke>();
  const drawing = useRef<Stroke | undefined>(undefined);
  const point = (e: React.PointerEvent) =>
    flow.screenToFlowPosition({ x: e.clientX, y: e.clientY });
  function extend(p: Dot) {
    const s = drawing.current;
    if (!s || s.points.length >= 8000) return;
    s.points = s.type === "pen" ? [...s.points, p] : [s.points[0], p];
    set({ ...s });
  }
  function render(s: Stroke) {
    const a = s.points[0],
      z = s.points.at(-1)!;
    const x = Math.min(a.x, z.x),
      y = Math.min(a.y, z.y),
      width = Math.abs(a.x - z.x),
      height = Math.abs(a.y - z.y);
    const props = {
      stroke: s.color,
      fill: "none",
      strokeWidth: 3,
      strokeLinecap: "round" as const,
    };
    return (
      <g
        key={s.id}
        style={{
          pointerEvents: active && tool === "erase" ? "stroke" : "none",
        }}
        onPointerDown={(e) => {
          if (!active || tool !== "erase") return;
          e.stopPropagation();
          update((d) => (d.ink = d.ink?.filter((k) => k.id !== s.id)));
        }}
      >
        {s.type === "rect" ? (
          <rect {...props} x={x} y={y} width={width} height={height} />
        ) : s.type === "circle" ? (
          <ellipse
            {...props}
            cx={x + width / 2}
            cy={y + height / 2}
            rx={width / 2}
            ry={height / 2}
          />
        ) : (
          <polyline
            {...props}
            strokeLinejoin="round"
            points={s.points.map((p) => p.x + "," + p.y).join(" ")}
          />
        )}
      </g>
    );
  }
  return (
    <>
      <ViewportPortal>
        <svg
          aria-label="Canvas drawings"
          className="canvas-ink"
          width="1"
          height="1"
        >
          {b.ink?.map(render)}
          {draft && render(draft)}
        </svg>
      </ViewportPortal>
      {active && (
        <>
          {tool !== "erase" && (
            <div
              className="sketch-layer"
              aria-label="Drawing surface"
              onPointerDown={(e) => {
                if (e.button || drawing.current) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                drawing.current = {
                  id: id(),
                  type: tool,
                  color,
                  points: [point(e)],
                };
              }}
              onPointerMove={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId))
                  extend(point(e));
              }}
              onPointerCancel={() => {
                drawing.current = undefined;
                set(undefined);
              }}
              onPointerUp={(e) => {
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                extend(point(e));
                const s = drawing.current;
                if (s) update((d) => (d.ink ??= []).push(s));
                drawing.current = undefined;
                set(undefined);
              }}
            />
          )}
          <header className="floating sketch-tools">
            {(
              [
                ["pen", Pencil],
                ["rect", Square],
                ["circle", Circle],
                ["line", Minus],
                ["erase", Eraser],
              ] as const
            ).map(([key, icon]) => (
              <Btn
                key={key}
                title={"Draw " + key}
                icon={icon}
                className={tool === key ? "active" : ""}
                onClick={() => choose(key)}
              />
            ))}
            {colors.map((c) => (
              <button
                aria-label={"Ink " + c}
                key={c}
                style={{ color: c }}
                className={c === color ? "active" : ""}
                onClick={() => tint(c)}
              >
                ●
              </button>
            ))}
            <Btn title="Finish drawing" icon={X} onClick={stop} />
          </header>
        </>
      )}
    </>
  );
}
export function Bookmarks({
  b,
  close,
  update,
}: {
  b: Board;
  close: () => void;
  update: (fn: (board: Board) => void) => void;
}) {
  const flow = useReactFlow();
  return (
    <>
      <form
        className="capture"
        onSubmit={(e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get("name")).trim();
          if (!name) return;
          const view = flow.getViewport();
          update((d) => (d.bookmarks ??= []).push({ name, id: id(), ...view }));
          e.currentTarget.reset();
        }}
      >
        <input
          required
          name="name"
          placeholder="Name this view"
          aria-label="Bookmark name"
        />
        <button>Save view</button>
      </form>
      {b.bookmarks?.map(({ id, name, ...view }) => (
        <header key={id}>
          <button
            className="grow"
            onClick={() => {
              void flow.setViewport(view, { duration: 230 });
              close();
            }}
          >
            {name} · {Math.round(view.zoom * 100)}%
          </button>
          <Btn
            title="Delete bookmark"
            icon={X}
            onClick={() =>
              update(
                (d) => (d.bookmarks = d.bookmarks?.filter((x) => x.id !== id)),
              )
            }
          />
        </header>
      ))}
    </>
  );
}

import { moveCards, guides, protectedCards } from "./movement";
import { Bookmarks, Ink } from "./Ink";
import { Bookmark, Pencil } from "lucide-react";
import { exportDrawing, toCanvas } from "./exchange";
import { download } from "../ui";
import { Layout } from "./Layout";
import { MindMap } from "./MindMap";
import { flushSync } from "react-dom";
import {
  ReactFlow,
  ReactFlowProvider,
  ViewportPortal,
  Background,
  BackgroundVariant,
  MiniMap,
  ConnectionMode,
  MarkerType,
  useReactFlow,
  useNodesState,
  useEdgesState,
  type Edge,
  type XYPosition,
  type Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useState, useEffect, useRef } from "react";
import {
  MousePointer2,
  Hand,
  Plus,
  Minus,
  StickyNote,
  Type,
  Frame,
  Scan,
  Map,
  Undo2,
  Redo2,
  Settings2,
  FilePlus2,
  List,
  Link2,
  Trash2,
  Maximize2,
  Copy,
  Lock,
  Grid2X2,
  ChevronDown,
  FileText,
  PenLine,
  Star,
} from "lucide-react";
import {
  type Vault,
  type Board,
  type Card,
  type Wire,
  note,
  card,
  id,
  live,
  removeCards,
  openDoc,
  colors,
  edit,
} from "../core/model";
import { change } from "../core/store";
import { Btn, Dialog } from "../ui";
import { Tile, type TileNode } from "./Tile";
import { History } from "./history";
import "./canvas.css";
const nodeTypes = { tile: Tile };
const zoom = { minZoom: 0.1, maxZoom: 4 };
export function Canvas(props: { v: Vault; b: Board }) {
  return (
    <ReactFlowProvider>
      <Desk {...props} />
    </ReactFlowProvider>
  );
}
function Desk({ v, b }: { v: Vault; b: Board }) {
  const [guide, showGuide] = useState<{ x?: number; y?: number }>({});
  const [drawing, draw] = useState(false);
  const flow = useReactFlow<TileNode, Edge>(),
    root = useRef<HTMLDivElement>(null),
    [hist] = useState(() => new History());
  const [nodes, setNodes, onNodesChange] = useNodesState<TileNode>([]),
    [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [pan, setPan] = useState(false),
    [map, setMap] = useState(false),
    [modal, set] = useState(""),
    [editing, start] = useState(""),
    [target, select] = useState(""),
    [scale, scaleTo] = useState(b.view?.zoom ?? 1);
  const clipboard = useRef<Card[]>([]);
  const point = useRef<XYPosition | null>(null);
  const selected = nodes.filter((n) => n.selected).map((n) => n.id),
    wires = edges.filter((e) => e.selected).map((e) => e.id);
  const lookup = (cid: string) => b.cards.find((c) => c.id === cid)!;
  const byId = new globalThis.Map(v.notes.map((n) => [n.id, n]));
  const source = (c: Card) => byId.get(c.note)!;
  const visible = b.cards.filter((c) => !source(c).trash);
  const update = (fn: (board: Board, v: Vault) => void, record = true) =>
    change((d) => {
      const board = d.boards.find((x) => x.id === b.id)!;
      if (record) hist.record(board);
      board.view ??= flow.getViewport();
      fn(board, d);
      board.updated = Date.now();
    });
  const patch = (cid: string, fn: (c: Card) => void) =>
    update((x) => fn(x.cards.find((c) => c.id === cid)!));
  const undo = (redo = false) => update((x) => hist.go(x, redo), false);
  function center() {
    const r = root.current!.getBoundingClientRect();
    return flow.screenToFlowPosition({
      x: r.left + r.width / 2,
      y: r.top + r.height / 2,
    });
  }
  function place(
    kind: Card["kind"],
    pos = point.current ?? center(),
    existing?: string,
    link?: string,
    handle?: string | null,
  ) {
    const n = note(
      kind === "note"
        ? "Untitled"
        : kind === "label"
          ? "Text"
          : kind === "frame"
            ? "Frame"
            : "Sticky note",
      "",
      "Inbox",
      kind === "sticky" ? 9 : 0,
    );
    const c = card(existing ?? n.id, pos.x - 160, pos.y - 100, kind);
    if (kind === "frame") {
      c.width = 520;
      c.height = 400;
    }
    if (kind === "label") c.height = 90;
    if (!point.current)
      while (
        b.cards.some(
          (x) => Math.abs(x.x - c.x) < 24 && Math.abs(x.y - c.y) < 24,
        )
      ) {
        c.x += 36;
        c.y += 36;
      }
    update((x, d) => {
      if (!existing) d.notes.unshift(n);
      x.cards.push(c);
      if (link)
        x.edges.push({
          id: id(),
          source: link,
          sourceHandle: handle,
          target: c.id,
          targetHandle: "left",
          label: "",
          color: colors[0],
        });
    });
    if (!existing) start(c.id);
    dismiss();
  }
  function dismiss() {
    set("");
    point.current = null;
  }
  function menu(key: string, cid: string) {
    select(cid);
    set(key);
  }
  function remove(ids = selected) {
    update((x) => {
      removeCards(x, ids);
      x.edges = x.edges.filter((e) => !wires.includes(e.id));
    });
    dismiss();
  }
  function duplicate(ids = selected) {
    update((x) => {
      const clones = x.cards
        .filter((c) => ids.includes(c.id))
        .map((c) => ({ ...c, id: id(), x: c.x + 42, y: c.y + 52 }));
      x.cards.push(...clones);
    });
    dismiss();
  }
  function action(c: Card, k: string, value = "") {
    switch (k) {
      case "edit":
        start(c.id);
        break;
      case "done":
        start("");
        break;
      case "open":
        change((x) => openDoc(x, c.note));
        break;
      case "menu":
        menu("Card options", c.id);
        break;
      case "resize":
        patch(c.id, (x) => {
          const { x: left, y, width, height } = JSON.parse(value);
          Object.assign(x, {
            x: left,
            y,
            width: Math.round(width),
            height: Math.round(height),
          });
        });
        break;
      case "collapse":
        patch(c.id, (x) => (x.collapsed = !x.collapsed));
        break;
      default:
        change((x) => {
          const n = x.notes.find((n) => n.id === c.note)!;
          if (k === "title") n.title = value;
          else edit(n, value);
        });
    }
  }
  const fixed = protectedCards(visible);
  const signature = JSON.stringify([
    b.cards,
    b.edges,
    visible.map((c) => {
      const n = source(c);
      return [n.title, n.body, n.color, n.icon, n.attachments?.length];
    }),
    editing,
  ]);
  useEffect(() => {
    setNodes((old) =>
      visible.map((c) => ({
        id: c.id,
        type: "tile",
        position: { x: c.x, y: c.y },
        width: c.width,
        height: c.collapsed ? 52 : c.height,
        dragHandle: ".grip",
        selected: old.find((n) => n.id === c.id)?.selected ?? false,
        draggable: !fixed.has(c.id),
        zIndex: c.kind === "frame" ? -2 : 0,
        data: {
          n: source(c),
          c: fixed.has(c.id) ? { ...c, locked: true } : c,
          editing: editing === c.id,
          action: (k: string, s?: string) => action(c, k, s),
        },
      })),
    );
    setEdges((old) =>
      b.edges
        .filter(
          (e) =>
            visible.some((c) => c.id === e.source) &&
            visible.some((c) => c.id === e.target),
        )
        .map((e) => ({
          ...e,
          selected: old.some((x) => x.id === e.id && x.selected),
          style: {
            stroke: e.color,
            strokeWidth: 1.6,
            strokeDasharray: e.dashed ? "6 5" : undefined,
          },
          markerEnd: { type: MarkerType.ArrowClosed, color: e.color },
          labelStyle: { fill: "var(--sub)", fontSize: 12 },
          labelBgStyle: { fill: "var(--canvas)" },
          labelBgPadding: [5, 4],
        })),
    );
  }, [signature]);
  function fit() {
    void flow.fitView({
      padding: 0.105,
      duration: 230,
      nodes: selected.length ? selected.map((id) => ({ id })) : undefined,
      maxZoom: 1.3,
    });
  }
  useEffect(() => {
    if (!b.view && visible.length) {
      const t = setTimeout(
        () => void flow.fitView({ padding: 0.105, maxZoom: 1.3 }),
        80,
      );
      return () => clearTimeout(t);
    }
  }, []);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        modal ||
        document.querySelector("[role=dialog]") ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target as HTMLElement)?.isContentEditable
      )
        return;
      if (
        selected.length &&
        ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(e.key)
      ) {
        const step = e.shiftKey ? 20 : 5;
        e.stopPropagation();
        e.preventDefault();
        update((x) => {
          moveCards(
            x.cards,
            selected,
            step *
              (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")),
            step *
              (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")),
          );
        });
        return;
      }
      if (e.ctrlKey || e.metaKey) {
        if (
          e.key === "c" &&
          selected.length &&
          !window.getSelection()?.toString()
        ) {
          clipboard.current = structuredClone(
            b.cards.filter((c) => selected.includes(c.id)),
          );
        } else if (e.key === "v" && clipboard.current.length) {
          update((x) =>
            x.cards.push(
              ...clipboard.current.map((c) => ({
                ...c,
                id: id(),
                x: c.x + 48,
                y: c.y + 48,
              })),
            ),
          );
        } else if (e.key.toLowerCase() === "z") undo(e.shiftKey);
        else if (e.key === "d") duplicate();
        else return;
      } else
        switch (e.key.toLowerCase()) {
          case "v":
            setPan(false);
            break;
          case "h":
            setPan(true);
            break;
          case "n":
            place("note");
            break;
          case "s":
            place("sticky");
            break;
          case "t":
            place("label");
            break;
          case "d":
            draw(!drawing);
            break;
          case "f":
            place("frame");
            break;
          case "0":
            fit();
            break;
          case "1":
            void flow.zoomTo(1);
            break;
          case "delete":
            remove();
            break;
          case "escape":
            draw(false);
            start("");
            break;
          default:
            return;
        }
      e.preventDefault();
    }
    window.addEventListener("keydown", shortcut, true);
    return () => window.removeEventListener("keydown", shortcut, true);
  });
  function connect(c: Connection) {
    update((x) =>
      x.edges.push({ ...c, id: id(), label: "", color: colors[0] }),
    );
  }
  const current = lookup(target),
    wire = b.edges.find((e) => e.id === target);
  function setWire(values: Partial<Wire>) {
    update((x) =>
      Object.assign(
        x.edges.find((e) => e.id === target)!,
        values,
      ),
    );
  }
  return (
    <div
      className="desk"
      ref={root}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const n = e.dataTransfer.getData("neura/id");
        if (live(v.notes).some((x) => x.id === n))
          place(
            "note",
            flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }),
            n,
          );
      }}
      onDoubleClickCapture={(e) => {
        if ((e.target as HTMLElement).classList.contains("react-flow__pane"))
          place(
            "note",
            flow.screenToFlowPosition({ x: e.clientX, y: e.clientY }),
          );
      }}
    >
      <ReactFlow<TileNode, Edge>
        {...zoom}
        zoomOnDoubleClick={false}
        nodeTypes={nodeTypes}
        nodes={nodes}
        edges={edges}
        onNodesChange={(changes) => {
          if (changes.some((c) => c.type === "dimensions" && c.resizing))
            flushSync(() => onNodesChange(changes));
          else onNodesChange(changes);
        }}
        onEdgesChange={onEdgesChange}
        defaultViewport={b.view}
        onMove={(_, p) => scaleTo(p.zoom)}
        onMoveEnd={(_, view) =>
          change((d) => (d.boards.find((x) => x.id === b.id)!.view = view))
        }
        connectionMode={ConnectionMode.Loose}
        onConnect={connect}
        onReconnect={(old, next) =>
          update((x) =>
            Object.assign(
              x.edges.find((e) => e.id === old.id)!,
              next,
            ),
          )
        }
        onConnectEnd={(e, state) => {
          if (
            !state.isValid &&
            state.fromNode &&
            (e.target as Element)?.classList.contains("react-flow__pane")
          ) {
            const p = "clientX" in e ? e : e.changedTouches[0];
            place(
              "note",
              flow.screenToFlowPosition({ x: p.clientX, y: p.clientY }),
              undefined,
              state.fromNode.id,
              state.fromHandle?.id,
            );
          }
        }}
        onNodeContextMenu={(e, n) => {
          e.preventDefault();
          menu("Card options", n.id);
        }}
        onEdgeDoubleClick={(_, e) => menu("Relationship", e.id)}
        onEdgeContextMenu={(e, w) => {
          e.preventDefault();
          menu("Relationship", w.id);
        }}
        onPaneContextMenu={(e) => {
          e.preventDefault();
          point.current = flow.screenToFlowPosition({
            x: e.clientX,
            y: e.clientY,
          });
          set("Add to canvas");
        }}
        onPaneClick={() => start("")}
        onNodeClick={(_, n) => {
          if (n.id !== editing && editing) start("");
        }}
        onNodeDrag={(_, n, group) => {
          const ids = new Set(group.map((m) => m.id));
          showGuide(
            guides(
              { ...lookup(n.id), ...n.position },
              visible.filter((c) => !ids.has(c.id)),
              flow.getZoom(),
            ),
          );
        }}
        onNodeDragStop={(_, n, group) => {
          showGuide({});
          update((x) => {
            const origin = x.cards.find((c) => c.id === n.id)!;
            moveCards(
              x.cards,
              [n.id, ...group.map((m) => m.id)],
              n.position.x - origin.x,
              n.position.y - origin.y,
            );
          });
        }}
        panOnDrag={pan ? true : [1, 2]}
        selectionOnDrag={!pan}
        nodesDraggable={!pan}
        snapToGrid={v.snap}
        snapGrid={[20, 20]}
        onlyRenderVisibleElements
        deleteKeyCode={null}
        elevateNodesOnSelect={false}
      >
        {v.grid !== "none" && (
          <Background
            variant={
              v.grid === "dots"
                ? BackgroundVariant.Dots
                : BackgroundVariant.Lines
            }
            gap={22}
            color="var(--strong)"
            size={1.1}
          />
        )}
        {map && (
          <MiniMap
            pannable
            zoomable
            nodeColor={(n) => source(lookup(n.id)).color}
          />
        )}
        <ViewportPortal>
          {guide.x !== undefined && (
            <div
              aria-hidden="true"
              className="alignment-guide"
              style={{
                position: "absolute",
                pointerEvents: "none",
                background: "#41dcc8",
                left: guide.x,
                top: -4000 / scale,
                width: 1 / scale,
                height: 8000 / scale,
                transform:
                  "translateY(" +
                  nodes.find((n) => n.dragging)?.position.y +
                  "px)",
              }}
            />
          )}
          {guide.y !== undefined && (
            <div
              aria-hidden="true"
              className="alignment-guide"
              style={{
                position: "absolute",
                pointerEvents: "none",
                background: "#41dcc8",
                top: guide.y,
                left: -4000 / scale,
                height: 1 / scale,
                width: 8000 / scale,
                transform:
                  "translateX(" +
                  nodes.find((n) => n.dragging)?.position.x +
                  "px)",
              }}
            />
          )}
        </ViewportPortal>
        <Ink b={b} active={drawing} stop={() => draw(false)} update={update} />
      </ReactFlow>
      <header className="canvas-head">
        <Btn
          icon={Bookmark}
          title="Canvas bookmarks"
          onClick={() => set("Bookmarks")}
        />
        <input
          aria-label="Canvas title"
          value={b.title}
          onChange={(e) => update((x) => (x.title = e.target.value), false)}
        />
        <Btn
          title="Favorite canvas"
          className={b.favorite ? "star" : ""}
          icon={Star}
          onClick={() => update((x) => (x.favorite = !x.favorite), false)}
        />
        <div className="grow" />
        <Btn
          title="Undo"
          disabled={!hist.past.length}
          icon={Undo2}
          onClick={() => undo()}
        />
        <Btn
          title="Redo"
          disabled={!hist.future.length}
          icon={Redo2}
          onClick={() => undo(true)}
        />
        <Btn
          title="Canvas list"
          icon={List}
          onClick={() => set("Canvas list")}
        />
        <Btn
          title="Canvas settings"
          icon={Settings2}
          onClick={() => set("Canvas settings")}
        />
      </header>
      {selected.length > 1 && (
        <header className="selection floating">
          <button onClick={() => set("Mind map")}>Mind map</button>
          <button
            onClick={() =>
              update((x) => {
                const items = x.cards.filter(
                  (c) => selected.includes(c.id) && !fixed.has(c.id),
                );
                const top = Math.min(...items.map((c) => c.y));
                items.forEach((c) => (c.y = top));
              })
            }
          >
            Align top
          </button>
          <button
            onClick={() =>
              update((x) => {
                const items = x.cards
                  .filter((c) => selected.includes(c.id) && !fixed.has(c.id))
                  .sort((a, b) => a.x - b.x);
                let left = items[0]?.x;
                for (const c of items) {
                  c.x = left;
                  left += c.width + 40;
                }
              })
            }
          >
            Space evenly
          </button>
          <Btn
            icon={Copy}
            title="Duplicate selection"
            onClick={() => duplicate()}
          />
        </header>
      )}
      {!visible.length && !b.ink?.length && !drawing && (
        <div className="hint">Double-click anywhere to create a note</div>
      )}
      <header className="tools floating">
        <Btn
          title="Select (V)"
          icon={MousePointer2}
          className={!pan ? "active" : ""}
          onClick={() => setPan(false)}
        />
        <Btn
          title="Pan (H)"
          icon={Hand}
          className={pan ? "active" : ""}
          onClick={() => setPan(true)}
        />
        <i />
        <Btn
          icon={FilePlus2}
          title="New canvas note (N)"
          onClick={() => place("note")}
        />
        <Btn
          icon={StickyNote}
          title="Sticky note (S)"
          onClick={() => place("sticky")}
        />
        <Btn icon={Type} title="Text (T)" onClick={() => place("label")} />
        <Btn
          icon={Pencil}
          title="Draw (D)"
          className={drawing ? "active" : ""}
          onClick={() => draw(!drawing)}
        />
        <Btn icon={Frame} title="Frame (F)" onClick={() => place("frame")} />
        <i />
        <Btn
          icon={Link2}
          title="Add existing note"
          onClick={() => set("Add existing note")}
        />
      </header>
      <header className="zoom floating">
        <Btn
          icon={Map}
          title="Minimap"
          className={map ? "active" : ""}
          onClick={() => setMap(!map)}
        />
        <Btn title="Zoom out" icon={Minus} onClick={() => flow.zoomOut()} />
        <button onClick={() => flow.zoomTo(1)}>
          {Math.round(scale * 100)}%
        </button>
        <Btn title="Zoom in" icon={Plus} onClick={() => flow.zoomIn()} />
        <Btn title="Zoom to fit (0)" icon={Scan} onClick={fit} />
      </header>
      {modal === "Mind map" ? (
        <MindMap
          b={b}
          notes={v.notes}
          selection={selected}
          close={dismiss}
          apply={(next) => {
            update((x) => {
              x.cards.push(...next.cards);
              x.edges.push(...next.edges);
            });
            dismiss();
            setTimeout(
              () => flow.fitView({ padding: 0.105, maxZoom: 1.3 }),
              120,
            );
          }}
        />
      ) : modal === "Layout" ? (
        <Layout
          b={b}
          close={dismiss}
          apply={(cards) => {
            update((x) => (x.cards = cards));
            dismiss();
            setTimeout(
              () => flow.fitView({ padding: 0.105, maxZoom: 1.3 }),
              100,
            );
          }}
        />
      ) : (
        modal && (
          <Dialog title={modal} close={dismiss}>
            {modal === "Add to canvas" && (
              <>
                {(["note", "sticky", "label", "frame"] as const).map((k) => (
                  <button key={k} onClick={() => place(k)}>
                    New {k}
                  </button>
                ))}
                <button onClick={() => set("Add existing note")}>
                  Add existing note
                </button>
              </>
            )}
            {modal === "Add existing note" &&
              live(v.notes).map((n) => (
                <button
                  className="row"
                  key={n.id}
                  onClick={() => place("note", undefined, n.id)}
                >
                  <FileText />
                  {n.title}
                </button>
              ))}
            {modal === "Canvas list" &&
              visible.map((c) => (
                <button
                  className="row"
                  key={c.id}
                  onClick={() => action(c, "open")}
                >
                  {source(c).title}
                </button>
              ))}
            {modal === "Bookmarks" && (
              <Bookmarks
                b={b}
                close={dismiss}
                update={(fn) => update(fn, false)}
              />
            )}
            {modal === "Canvas settings" && (
              <>
                <label>
                  Background
                  <select
                    value={v.grid}
                    onChange={(e) =>
                      change((d) => (d.grid = e.target.value as Vault["grid"]))
                    }
                  >
                    {["dots", "lines", "none"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
                <button onClick={() => change((d) => (d.snap = !d.snap))}>
                  <Grid2X2 />
                  Snap to grid · {v.snap ? "On" : "Off"}
                </button>
                <button
                  disabled={!b.cards.length}
                  onClick={() => set("Layout")}
                >
                  Arrange cards
                </button>
                <button
                  onClick={() =>
                    download(
                      b.title + ".canvas",
                      JSON.stringify(toCanvas(v, b), null, 2),
                    )
                  }
                >
                  Export JSON Canvas
                </button>
                {(["svg", "png"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    disabled={!visible.length && !b.ink?.length}
                    onClick={() =>
                      exportDrawing(v, b, fmt).catch((e) => alert(String(e)))
                    }
                  >
                    Export simplified {fmt.toUpperCase()}
                  </button>
                ))}
              </>
            )}
            {modal === "Card options" && current && (
              <>
                <form
                  className="capture"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = String(
                      new FormData(e.currentTarget).get("comment"),
                    ).trim();
                    if (text)
                      patch(current.id, (c) =>
                        (c.comments ??= []).push({
                          id: id(),
                          text,
                          created: Date.now(),
                        }),
                      );
                    e.currentTarget.reset();
                  }}
                >
                  <input
                    name="comment"
                    aria-label="Card comment"
                    required
                    placeholder="Add a comment"
                  />
                  <button>Comment</button>
                </form>
                {current.comments?.map((m) => (
                  <header key={m.id}>
                    <p className="grow">{m.text}</p>
                    <Btn
                      icon={Trash2}
                      title="Delete comment"
                      onClick={() =>
                        patch(
                          current.id,
                          (c) =>
                            (c.comments = c.comments?.filter(
                              (x) => x.id !== m.id,
                            )),
                        )
                      }
                    />
                  </header>
                ))}
                <button onClick={() => action(current, "open")}>
                  <Maximize2 />
                  Open document
                </button>
                <button
                  onClick={() => {
                    action(current, "edit");
                    dismiss();
                  }}
                >
                  <PenLine />
                  Edit card
                </button>
                <button onClick={() => duplicate([target])}>
                  <Copy />
                  Duplicate placement
                </button>
                <button
                  onClick={() => {
                    patch(target, (c) => (c.locked = !c.locked));
                    dismiss();
                  }}
                >
                  <Lock />
                  {current.locked ? "Unlock" : "Lock"}
                </button>
                <button
                  onClick={() => {
                    action(current, "collapse");
                    dismiss();
                  }}
                >
                  <ChevronDown />
                  {current.collapsed ? "Expand" : "Collapse"}
                </button>
                <header>
                  {colors.map((color) => (
                    <button
                      key={color}
                      title={color}
                      style={{ color }}
                      onClick={() =>
                        change(
                          (d) =>
                            (d.notes.find((n) => n.id === current.note)!.color =
                              color),
                        )
                      }
                    >
                      ●
                    </button>
                  ))}
                </header>
                <button onClick={() => remove([target])}>
                  <Trash2 />
                  Remove placement
                </button>
              </>
            )}
            {modal === "Relationship" && wire && (
              <>
                <label>
                  Relationship label
                  <input
                    value={wire.label}
                    onChange={(e) => setWire({ label: e.target.value })}
                  />
                </label>
                <select
                  value={wire.type ?? "default"}
                  onChange={(e) =>
                    setWire({ type: e.target.value as Wire["type"] })
                  }
                >
                  <option value="default">Curve</option>
                  <option value="straight">Straight</option>
                  <option value="step">Orthogonal</option>
                </select>
                <button onClick={() => setWire({ dashed: !wire.dashed })}>
                  Dashed · {wire.dashed ? "On" : "Off"}
                </button>
                <header>
                  {colors.map((color) => (
                    <button
                      key={color}
                      style={{ color }}
                      onClick={() => setWire({ color })}
                    >
                      ●
                    </button>
                  ))}
                </header>
                <button
                  onClick={() => {
                    update(
                      (x) => (x.edges = x.edges.filter((e) => e.id !== target)),
                    );
                    dismiss();
                  }}
                >
                  Delete connection
                </button>
              </>
            )}
          </Dialog>
        )
      )}
    </div>
  );
}

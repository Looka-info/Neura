import { Timeline } from "./Timeline";
import { cachedVectors } from "../ai/vectors";
import { chunks } from "../ai/retrieve";
import type { Relationship } from "./network";
import { useEffect, useMemo, useRef, useState } from "react";
import Graph from "graphology";
import Sigma from "sigma";
import { colors, live, openDoc, day, type Vault } from "../core/model";
import { change } from "../core/store";
import { palette, relationships, traverse } from "./network";
import { Btn, download } from "../ui";
import { Download, SlidersHorizontal, RotateCcw } from "lucide-react";
import { normalize } from "../search";
const initial = {
  q: "",
  from: "",
  destination: "",
  depth: 1,
  folder: "",
  tag: "",
  kind: "",
  after: "",
  orphans: true,
  colorBy: "note",
  weight: 1.5,
  size: 7,
  pull: 45,
  push: 40,
};
export default function MapView({ v }: { v: Vault }) {
  const [groups, grouping] = useState<number[]>([]);
  const host = useRef<HTMLDivElement>(null),
    renderer = useRef<Sigma | null>(null);
  const [settings, set] = useState(initial),
    [filters, toggle] = useState(false),
    [fallback, fail] = useState(false),
    [hover, peek] = useState(""),
    [rendered, mark] = useState<Vault["notes"]>();
  const all = useMemo(() => live(v.notes), [v.notes]);
  const byId = useMemo(() => new Map(all.map((n) => [n.id, n])), [all]);
  const [similarity, results] = useState<Relationship[]>([]),
    [notice, report] = useState("");
  const network = useMemo(
    () => [...relationships(v), ...similarity],
    [v, similarity],
  );
  useEffect(() => {
    results([]);
    report("");
    if (settings.kind !== "Similarity") return;
    let active = true;
    const worker = new Worker(
      new URL("./similarity.worker.ts", import.meta.url),
      { type: "module" },
    );
    worker.onerror = () => report("Local similarity unavailable.");
    report("Checking cached embeddings…");
    void cachedVectors(
      chunks(
        v,
        all.map((n) => n.id),
      ),
    )
      .then((models) => {
        if (!active) return;
        const best = [...models].sort((a, b) => b[1].size - a[1].size)[0];
        if (!best || best[1].size < 2) {
          report(
            "Use NORA source search to cache two notes with the same embedding model.",
          );
          return;
        }
        const [model, vectors] = best;
        worker.onmessage = ({ data }) => {
          if (!active) return;
          results(data);
          report(
            "Cached first passages · " +
              model +
              " · " +
              Math.min(300, vectors.size) +
              " of " +
              vectors.size +
              " notes · cosine above 0.80",
          );
        };
        worker.postMessage(new Map([...vectors].slice(0, 300)));
      })
      .catch(() => {
        if (active) report("Cached embeddings unavailable.");
      });
    return () => {
      active = false;
      worker.terminate();
    };
  }, [settings.kind, v, all]);
  const {
    q,
    from,
    destination,
    depth,
    folder,
    tag,
    kind,
    after,
    orphans,
    colorBy,
    weight,
    size,
    pull,
    push,
  } = settings;
  function patch(p: Partial<typeof settings>) {
    set({ ...settings, ...p });
  }
  const { notes, edges, path } = useMemo(() => {
    const filtered = all.filter(
      (n) =>
        normalize(n.title).includes(normalize(q)) &&
        (!folder || n.folder === folder) &&
        (!after || day(new Date(n.updated)) >= after) &&
        (!tag ||
          normalize(n.body).includes("#" + normalize(tag).replace(/^#/, ""))),
    );
    const ids = new Set(filtered.map((n) => n.id));
    const valid = network.filter(
      (e) =>
        (kind ? e.kind === kind : e.kind !== "Similarity") &&
        ids.has(e.source) &&
        ids.has(e.target),
    );
    const { path, seen, neighbors } = traverse(valid, from, depth, destination);
    const notes = filtered.filter(
      (n) => (!from || seen.has(n.id)) && (orphans || neighbors.has(n.id)),
    );
    const allowed = new Set(notes.map((n) => n.id));
    return {
      notes,
      edges: valid.filter(
        (e) => allowed.has(e.source) && allowed.has(e.target),
      ),
      path,
    };
  }, [all, network, settings]);
  useEffect(() => {
    mark(undefined);
    peek("");
    if (!host.current || !notes.length || fallback) return;
    const target = host.current,
      g = new Graph({ multi: true }),
      worker = new Worker(new URL("./layout.worker.ts", import.meta.url), {
        type: "module",
      });
    worker.onerror = () => fail(true);
    worker.onmessage = ({ data }) => {
      const groups: number[] = data.groups;
      grouping(groups);
      const values = new Map<string, number>();
      function color(n: (typeof notes)[number], i: number) {
        if (colorBy === "note") return n.color;
        if (colorBy === "community")
          return groups[i] < 0 ? "#8990a0" : colors[groups[i] % colors.length];
        const value =
          colorBy === "folder"
            ? n.folder
            : n.properties?.find((p) => p.name === colorBy.slice(2))?.value;
        if (!value) return "#8990a0";
        if (!values.has(value)) values.set(value, values.size);
        return colors[values.get(value)! % colors.length];
      }
      const route = new Map(path.map((id, i) => [id, i]));
      notes.forEach((n, i) =>
        g.addNode(n.id, {
          ...(v.pins?.[n.id] ?? data.coords[i]),
          label: n.title,
          size: route.has(n.id) ? size + 3 : size,
          color: route.has(n.id) ? "#f2b54e" : color(n, i),
        }),
      );
      for (const e of edges) {
        const focus =
          route.has(e.source) &&
          route.has(e.target) &&
          Math.abs(route.get(e.source)! - route.get(e.target)!) === 1;
        g.addEdge(e.source, e.target, {
          type: e.kind === "Similarity" ? "line" : "arrow",
          size: focus ? weight + 1.5 : weight,
          color: focus ? "#f2b54e" : palette[e.kind],
        });
      }
      try {
        const graph = (renderer.current = new Sigma(g, target, {
          labelColor: { color: getComputedStyle(target).color },
          labelSize: 13,
          labelRenderedSizeThreshold: 1,
          defaultEdgeType: "arrow",
        }));
        let focus = "";
        graph.setSetting("nodeReducer", (id, attrs) =>
          !focus || id === focus || g.areNeighbors(focus, id)
            ? attrs
            : { ...attrs, color: "#777987", label: "", size: attrs.size * 0.6 },
        );
        graph.setSetting("edgeReducer", (key, attrs) =>
          !focus || g.hasExtremity(key, focus)
            ? attrs
            : { ...attrs, hidden: true },
        );
        graph.on("doubleClickNode", ({ node, event }) => {
          event.preventSigmaDefault();
          change((d) => openDoc(d, node));
        });
        graph.on("enterNode", ({ node }) => {
          focus = node;
          peek(node);
          graph.refresh();
        });
        graph.on("leaveNode", () => {
          focus = "";
          peek("");
          graph.refresh();
        });
        let moving = "",
          start = { x: 0, y: 0 },
          drag = false;
        graph.on("downNode", ({ node, event }) => {
          moving = node;
          start = { x: event.x, y: event.y };
          drag = false;
        });
        graph.on("moveBody", ({ event }) => {
          if (!moving || Math.hypot(event.x - start.x, event.y - start.y) < 4)
            return;
          drag = true;
          if (!graph.getCustomBBox()) graph.setCustomBBox(graph.getBBox());
          const { x, y } = graph.viewportToGraph(event);
          const old = g.getNodeAttributes(moving);
          const dx = x - old.x,
            dy = y - old.y;
          if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
            g.forEachNeighbor(moving, (id, a) => {
              if (id !== moving && !v.pins?.[id] && !a.hidden)
                g.mergeNodeAttributes(id, {
                  x: a.x + dx * 0.28,
                  y: a.y + dy * 0.28,
                });
            });
          }
          g.mergeNodeAttributes(moving, { x, y });
          event.preventSigmaDefault();
          event.original.preventDefault();
        });
        graph.on("upNode", () => finish());
        graph.on("upStage", () => finish());
        function finish() {
          const id = moving;
          moving = "";
          if (!id || !drag) return;
          const { x, y } = g.getNodeAttributes(id);
          change((d) => {
            (d.pins ??= {})[id] = { x, y };
          });
        }
        mark(notes);
      } catch {
        fail(true);
      }
    };
    worker.postMessage({
      cluster: colorBy === "community",
      ids: notes.map((n) => n.id),
      edges: edges.map((e) => [e.source, e.target]),
      pull,
      push,
    });
    return () => {
      worker.terminate();
      renderer.current?.kill();
      renderer.current = null;
    };
  }, [notes, edges, path, v.pins, fallback, size, pull, push, colorBy, weight]);
  function exportView() {
    const graph = renderer.current;
    if (!graph) return;
    const { width, height } = graph.getDimensions(),
      canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(2, 2);
    const css = getComputedStyle(document.documentElement);
    ctx.fillStyle = css.getPropertyValue("--bg").trim();
    ctx.fillRect(0, 0, width, height);
    const g = graph.getGraph();
    const positions = new Map<string, { x: number; y: number }>();
    g.forEachNode(
      (id, a) =>
        !a.hidden &&
        positions.set(id, graph.graphToViewport({ x: a.x, y: a.y })),
    );
    g.forEachEdge((_, attrs, s, t) => {
      if (!positions.has(s) || !positions.has(t)) return;
      const a = positions.get(s)!,
        b = positions.get(t)!;
      ctx.strokeStyle = attrs.color;
      ctx.lineWidth = attrs.size;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    });
    g.forEachNode((id, a) => {
      if (a.hidden) return;
      const p = positions.get(id)!;
      ctx.beginPath();
      ctx.fillStyle = a.color;
      ctx.arc(p.x, p.y, a.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = css.color;
      ctx.font = "13px sans-serif";
      ctx.fillText(a.label, p.x + a.size + 4, p.y + 4);
    });
    canvas.toBlob((b) => {
      if (b) download("Knowledge graph.png", b);
    });
  }
  const options = all.map((n) => (
    <option key={n.id} value={n.id}>
      {n.title}
    </option>
  ));
  const ready = rendered === notes;
  const preview = byId.get(hover);
  return (
    <div className="graph">
      <header>
        <input
          placeholder="Filter graph by title"
          value={q}
          onChange={(e) => patch({ q: e.target.value })}
        />
        <span>
          {notes.length} notes · {edges.length} connections
        </span>
        <Btn
          title="Graph filters"
          icon={SlidersHorizontal}
          onClick={() => toggle(!filters)}
        />
        <Btn
          title="Export graph PNG"
          icon={Download}
          disabled={!ready}
          onClick={exportView}
        />
        <Btn
          title="Reset filters"
          icon={RotateCcw}
          onClick={() => set(initial)}
        />
      </header>
      {filters && (
        <div className="graph-controls">
          <label>
            Focus note
            <select
              value={from}
              onChange={(e) => patch({ from: e.target.value, destination: "" })}
            >
              <option value="">Global graph</option>
              {options}
            </select>
          </label>
          <label>
            Depth
            <input
              type="number"
              min="1"
              max="10"
              value={depth}
              disabled={!from || !!destination}
              onChange={(e) =>
                patch({ depth: Math.max(1, Math.min(10, +e.target.value)) })
              }
            />
          </label>
          <label>
            Path to
            <select
              disabled={!from}
              value={destination}
              onChange={(e) => patch({ destination: e.target.value })}
            >
              <option value="">Neighborhood</option>
              {options}
            </select>
          </label>
          <label>
            Folder
            <select
              value={folder}
              onChange={(e) => patch({ folder: e.target.value })}
            >
              <option value="">All folders</option>
              {[...new Set(all.map((n) => n.folder))].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Relationship
            <select
              value={kind}
              onChange={(e) => patch({ kind: e.target.value })}
            >
              <option value="">All links</option>
              {Object.keys(palette).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Tag
            <input
              value={tag}
              onChange={(e) => patch({ tag: e.target.value })}
            />
          </label>
          <label>
            Modified since
            <input
              type="date"
              value={after}
              onChange={(e) => patch({ after: e.target.value })}
            />
          </label>
          <label>
            Color nodes by
            <select
              value={colorBy}
              onChange={(e) => patch({ colorBy: e.target.value })}
            >
              <option value="note">Note color</option>
              <option value="community">Community</option>
              <option value="folder">Folder</option>
              {[
                ...new Set(
                  all.flatMap((n) => n.properties?.map((p) => p.name) ?? []),
                ),
              ].map((k) => (
                <option key={k} value={"p:" + k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label>
            Line weight
            <input
              type="range"
              min="0.5"
              max="5"
              step="0.5"
              value={weight}
              onChange={(e) => patch({ weight: +e.target.value })}
            />
          </label>
          <label>
            Node size
            <input
              type="range"
              min="3"
              max="18"
              value={size}
              onChange={(e) => patch({ size: +e.target.value })}
            />
          </label>
          <label>
            Attraction
            <input
              disabled={notes.length >= 600 || colorBy === "community"}
              type="range"
              min="5"
              max="85"
              value={pull}
              onChange={(e) => patch({ pull: +e.target.value })}
            />
          </label>
          <label>
            Repulsion
            <input
              disabled={notes.length >= 600 || colorBy === "community"}
              type="range"
              min="5"
              max="80"
              value={push}
              onChange={(e) => patch({ push: +e.target.value })}
            />
          </label>
          <button onClick={() => patch({ orphans: !orphans })}>
            {orphans ? "Hide" : "Show"} orphans
          </button>
          <button
            disabled={!Object.keys(v.pins ?? {}).length}
            onClick={() => change((d) => (d.pins = {}))}
          >
            Unpin all
          </button>
        </div>
      )}
      {ready && colorBy === "community" && (
        <small>
          {new Set(groups.filter((g) => g >= 0)).size} communities ·{" "}
          {groups.filter((g) => g < 0).length} isolated notes
        </small>
      )}
      {notice && <small role="status">{notice}</small>}
      {destination && (
        <p role="status">
          {path.length
            ? path.map((k) => byId.get(k)?.title).join(" → ")
            : "No path in the filtered graph."}
        </p>
      )}
      {!notes.length ? (
        <p>No matching notes.</p>
      ) : fallback ? (
        <section className="page">
          WebGL unavailable. Open a note below.
          {notes.map((n) => (
            <button key={n.id} onClick={() => change((d) => openDoc(d, n.id))}>
              {n.title}
            </button>
          ))}
        </section>
      ) : (
        <div ref={host} className="grow relative" />
      )}
      {ready && renderer.current && notes.length > 1 && (
        <Timeline graph={renderer.current} notes={notes} />
      )}
      {preview && (
        <div className="graph-preview">
          <strong>{preview.title}</strong>
          {colorBy === "community" && (
            <small>
              {groups[notes.indexOf(preview)] >= 0
                ? "Community " + (groups[notes.indexOf(preview)] + 1)
                : "Isolated"}
            </small>
          )}
          <p>{preview.body.slice(0, 200)}</p>
        </div>
      )}
      <header>
        {Object.entries(palette).map(([name, color]) => (
          <span key={name}>
            <b style={{ color }}>●</b> {name}
          </span>
        ))}
        <small>Drag to pin · Double-click to open</small>
      </header>
    </div>
  );
}

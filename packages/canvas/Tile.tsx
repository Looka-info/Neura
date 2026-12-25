import { Media } from "../editor/Media";
import {
  Handle,
  Position,
  NodeResizer,
  useStore,
  type NodeProps,
  type Node,
} from "@xyflow/react";
import {
  MessageSquare,
  Maximize2,
  MoreHorizontal,
  Lock,
  ChevronDown,
} from "lucide-react";
import { memo, type CSSProperties } from "react";
import type { Note, Card } from "../core/model";
import { Btn, Glyph } from "../ui";
export type TileNode = Node<
  {
    n: Note;
    c: Card;
    editing: boolean;
    action: (key: string, value?: string) => void;
  },
  "tile"
>;
function NetworkArt() {
  return (
    <svg viewBox="0 0 320 114" className="art" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <path
          key={i}
          d={
            "M0 " +
            (70 + i * 0.8) +
            " C70 " +
            (115 - i * 4) +
            " 90 " +
            (-70 + i * 6) +
            " 160 55 S259 " +
            (145 - i * 6) +
            " 320 " +
            (33 + i)
          }
          fill="none"
          stroke={i % 4 ? "#b49bff" : "#76ddff"}
          opacity={0.38 + i * 0.012}
          strokeWidth=".95"
        />
      ))}
    </svg>
  );
}
export const Tile = memo(function Tile({
  selected,
  data: { n, c, editing, action },
}: NodeProps<TileNode>) {
  const level = useStore((s) =>
    s.transform[2] < 0.5 ? 0 : s.transform[2] < 0.76 ? 1 : 2,
  );
  const tags = n.body.match(/(?:^|\s)#[\p{L}\d_-]+/gu)?.slice(0, 4);
  const preview = n.body
    .split("\n\nSee [[")[0]
    .replace(/(?:^|\s)#[\p{L}\d_-]+/gu, "")
    .replaceAll("**", "")
    .trim();
  return (
    <div
      className={
        "tile " +
        c.kind +
        (selected ? " chosen" : "") +
        (level === 0 ? " tiny" : "")
      }
      style={{ "--ink": n.color } as CSSProperties}
      onDoubleClick={(e) => {
        e.stopPropagation();
        action("edit");
      }}
    >
      <NodeResizer
        isVisible={!!selected && !c.locked && !c.collapsed}
        minWidth={180}
        minHeight={75}
        color="var(--accent)"
        onResizeEnd={(_, p) => action("resize", JSON.stringify(p))}
      />
      <header
        className="grip"
        onDoubleClick={(e) => {
          e.stopPropagation();
          action("edit");
        }}
      >
        <Glyph i={n.icon} color={n.color} />
        {editing ? (
          <input
            className="nodrag"
            aria-label="Card title"
            value={n.title}
            onChange={(e) => action("title", e.target.value)}
          />
        ) : (
          <b>{n.title || "Untitled"}</b>
        )}
        {c.locked && <Lock />}
        {!!c.comments?.length && (
          <button
            className="nodrag"
            title="Comments"
            onClick={() => action("menu")}
          >
            <MessageSquare /> {c.comments.length}
          </button>
        )}
        <div className="tile-actions nodrag">
          <Btn
            title="Open document"
            icon={Maximize2}
            onClick={() => action("open")}
          />
          <Btn
            title="Card options"
            icon={MoreHorizontal}
            onClick={() => action("menu")}
          />
        </div>
      </header>
      {!c.collapsed &&
        level > 0 &&
        (editing ? (
          <textarea
            autoFocus
            aria-label="Card Markdown"
            className="nodrag nowheel"
            value={n.body}
            onChange={(e) => action("body", e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") action("done");
            }}
          />
        ) : (
          <>
            {n.attachments?.[0] && <Media item={n.attachments[0]} compact />}
            {c.height >= 315 && n.icon === 1 && <NetworkArt />}
            <div
              className="excerpt nodrag nowheel"
              onClick={(e) => {
                e.stopPropagation();
                action("edit");
              }}
            >
              {preview || "Write a note…"}
            </div>
            <footer>
              {tags?.map((t, i) => (
                <span key={i}>{t.trim()}</span>
              ))}
            </footer>
          </>
        ))}
      {c.collapsed && (
        <Btn
          className="expand nodrag"
          title="Expand"
          icon={ChevronDown}
          onClick={() => action("collapse")}
        />
      )}
      {Object.values(Position).map((p) => (
        <Handle id={p} key={p} position={p} type="source" />
      ))}
    </div>
  );
});

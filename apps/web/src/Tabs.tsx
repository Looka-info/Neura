import { useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Columns2,
  FileText,
  House,
  PanelLeft,
  PanelLeftClose,
  Pin,
  Plus,
  Workflow,
  X,
} from "lucide-react";
import {
  type Vault,
  type Doc,
  type Note,
  moveTab,
  pinTab,
  navigate,
  edit,
} from "../../../packages/core/model";
import { change, useStore } from "../../../packages/core/store";
import { Btn } from "../../../packages/ui";
export function Tabs({
  v,
  docs,
  hidden,
  toggle,
  open,
  close,
  search,
}: {
  v: Vault;
  docs: Doc[];
  hidden: boolean;
  toggle: () => void;
  open: (k: string) => void;
  close: (k: string) => void;
  search: () => void;
}) {
  const active = useRef<HTMLButtonElement>(null);
  const dirty = useStore((s) => s.status !== "Saved");
  useEffect(() => {
    active.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [v.active]);
  const first =
    v.notes.find((n) => !n.trash && n.id === v.active) ??
    v.notes.find((n) => !n.trash);
  return (
    <header className="tabs">
      <Btn
        title="Toggle sidebar"
        icon={hidden ? PanelLeft : PanelLeftClose}
        onClick={toggle}
      />
      <Btn
        icon={ChevronLeft}
        title="Back"
        disabled={!v.past?.length}
        onClick={() => change((d) => navigate(d, false))}
      />
      <Btn
        icon={ChevronRight}
        title="Forward"
        disabled={!v.future?.length}
        onClick={() => change((d) => navigate(d, true))}
      />
      <div className="tab-strip">
        {v.tabs.map((k, i) => {
          const d = docs.find((x) => x.id === k),
            I = d ? ("body" in d ? FileText : Workflow) : House,
            pinned = v.pinned?.includes(k),
            title = d?.title ?? k;
          return (
            <div
              key={k}
              className={"tab" + (k === v.active ? " current" : "")}
              draggable
              onDragStart={(e) => e.dataTransfer.setData("neura/tab", k)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const from = e.dataTransfer.getData("neura/tab");
                if (from !== k && v.tabs.includes(from))
                  change((x) => moveTab(x, from, i));
              }}
              onMouseDown={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  close(k);
                }
              }}
            >
              <button
                ref={k === v.active ? active : undefined}
                aria-current={k === v.active ? "page" : undefined}
                title={title + " · Alt + Shift + arrow to reorder"}
                onClick={() => open(k)}
                onKeyDown={(e) => {
                  if (
                    e.altKey &&
                    e.shiftKey &&
                    ["ArrowLeft", "ArrowRight"].includes(e.key)
                  ) {
                    e.preventDefault();
                    e.stopPropagation();
                    change((x) =>
                      moveTab(x, k, i + (e.key === "ArrowLeft" ? -1 : 1)),
                    );
                    requestAnimationFrame(
                      () =>
                        e.target instanceof HTMLElement &&
                        e.target.scrollIntoView({ inline: "nearest" }),
                    );
                  }
                }}
              >
                <I />
                <span>{title || "Untitled"}</span>
                {dirty && k === v.active && (
                  <small aria-label="Unsaved">•</small>
                )}
              </button>
              <Btn
                className={pinned ? "pinned" : "pin"}
                title={pinned ? "Unpin tab" : "Pin tab"}
                icon={Pin}
                onClick={() => change((x) => pinTab(x, k))}
              />
              {!pinned && (
                <Btn title="Close tab" icon={X} onClick={() => close(k)} />
              )}
            </div>
          );
        })}
      </div>
      <Btn icon={Plus} title="Open note" onClick={search} />
      <Btn
        icon={Columns2}
        title={v.split ? "Close split" : "Split view"}
        disabled={!first}
        onClick={() =>
          change((d) => (d.split = d.split ? undefined : first?.id))
        }
      />
    </header>
  );
}
export function SecondPane({ n, notes }: { n: Note; notes: Note[] }) {
  return (
    <section aria-label="Right editor" className="second">
      <header>
        <select
          aria-label="Right document"
          value={n.id}
          onChange={(e) => change((d) => (d.split = e.target.value))}
        >
          {notes.map((x) => (
            <option key={x.id} value={x.id}>
              {x.title || "Untitled"} · {x.folder}
            </option>
          ))}
        </select>
        <Btn
          title="Close right editor"
          icon={X}
          onClick={() => change((d) => (d.split = undefined))}
        />
      </header>
      <textarea
        key={n.id}
        aria-label="Right Markdown"
        value={n.body}
        onChange={(e) =>
          change((d) =>
            edit(
              d.notes.find((x) => x.id === n.id)!,
              e.target.value,
            ),
          )
        }
      />
    </section>
  );
}

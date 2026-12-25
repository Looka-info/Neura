import { journal } from "../../../packages/core/journal";
import { JournalTools, TemplateTools } from "./Journal";
import { firstHit, Snippet } from "../../../packages/editor/Find";
import { jumpTo } from "../../../packages/editor/Links";
import { Activity } from "./Activity";
import { restoreFolder } from "../../../packages/core/folders";
import { Tabs, SecondPane } from "./Tabs";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { Options, Extras, allowed } from "../../../packages/plugins/index";
import { DatabaseView } from "./Database";
import { Reminders } from "./TaskDetails";
import { Folders } from "./Folders";
import { Calendar, Tasks, templates, insertTemplate } from "./Productivity";
import { Nora } from "../../../packages/ai/Nora";
import { Index } from "../../../packages/search";
import { Exchange } from "../../../packages/storage/exchange";
import { lazy, Suspense, useState, useEffect, type ReactNode } from "react";
import {
  CalendarRange,
  CheckSquare,
  Notebook,
  Sparkles,
  Network,
  Search,
  Plus,
  House,
  CalendarDays,
  Star,
  Clock3,
  Trash2,
  Settings2,
  Workflow,
  ChevronDown,
  Database,
  Check,
  Download,
  RotateCcw,
  ArrowRight,
  Inbox,
} from "lucide-react";
import {
  type Vault,
  type Doc,
  live,
  openDoc,
  closeDoc,
  add,
  note,
  board,
} from "../../../packages/core/model";
import { useStore, change, flush } from "../../../packages/core/store";
import { Brand, Btn, Dialog, Glyph, download } from "../../../packages/ui";
import { Document } from "../../../packages/editor/Document";
import { Canvas } from "../../../packages/canvas/Canvas";
import { Welcome } from "./Welcome";
const Graph = lazy(() => import("../../../packages/graph/Graph"));
export function Workspace({ v }: { v: Vault }) {
  const { error, status } = useStore(),
    [modal, set] = useState(""),
    [q, query] = useState(""),
    [hidden, hide] = useState(window.innerWidth < 760),
    [width, resize] = useState(248),
    [fold, folds] = useState<string[]>([]);
  const last = v.closed?.at(-1);
  const [external, notice] = useState("");
  useEffect(() => {
    if (!isTauri()) return;
    let pending = false;
    const check = async () => {
      if (pending || document.hidden) return;
      pending = true;
      try {
        const changed = await invoke<boolean>("changed", { id: v.id });
        notice(
          changed
            ? "External changes detected. Export your current copy before reloading."
            : "",
        );
      } catch (e) {
        notice("Cannot verify vault files. " + String(e));
      } finally {
        pending = false;
      }
    };
    const timer = setInterval(check, 10000);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [v.id]);
  const [ai, nora] = useState<boolean | string>(false);
  const [hits, rank] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    rank([]);
    if (isTauri() && q && !q.includes(":")) {
      void invoke<string[]>("search", {
        id: v.id,
        q: '"' + q.replaceAll('"', '""') + '"',
      })
        .then((r) => {
          if (active) rank(r);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [q, v.id]);
  const [index] = useState(() => new Index());
  const docs: Doc[] = [...v.notes, ...v.boards],
    active = v.active,
    current = docs.find((d) => d.id === active),
    notes = live(v.notes),
    boards = live(v.boards);
  const second = notes.find((n) => n.id === v.split);
  const open = (key: string) => {
      if (window.innerWidth < 760) hide(true);
      change((d) => openDoc(d, key));
      set("");
    },
    create = (d: Doc) => {
      change((x) => add(x, d));
      set("");
    },
    close = (key: string) => {
      change((d) => closeDoc(d, key));
    };
  const daily = () => journal();
  const backup = () =>
    download(v.name + ".neura.json", JSON.stringify(v, null, 2));
  const search = () => {
    query("");
    set("Search");
  };
  useEffect(() => {
    document.documentElement.dataset.theme = v.theme;
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [v.theme]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "F11") {
        e.preventDefault();
        hide(!hidden);
        return;
      }
      if (!(e.ctrlKey || e.metaKey) || modal) return;
      switch (e.key.toLowerCase()) {
        case "k":
        case "p":
          search();
          break;
        case "f":
          if (!e.shiftKey) return;
          search();
          break;
        case "j":
          nora(!ai);
          break;
        case "s":
          void flush();
          break;
        case "n":
          create(e.shiftKey ? board() : note());
          break;
        case "w":
          close(active);
          break;
        case "t":
          if (!e.shiftKey || !last) return;
          open(last);
          break;
        default:
          return;
      }
      e.preventDefault();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const [dragNav, dragging] = useState("");
  if (modal === "Vaults") return <Welcome back={() => set("")} />;
  const row = (d: Doc) => (
    <button
      className={d.id === active ? "row active" : "row"}
      key={d.id}
      draggable
      onDragStart={(e) => e.dataTransfer.setData("neura/id", d.id)}
      onClick={() => open(d.id)}
    >
      {"body" in d ? <Glyph i={d.icon} color={d.color} /> : <Workflow />}
      <span>{d.title || "Untitled"}</span>
    </button>
  );
  const section = (name: string, children: ReactNode, action?: ReactNode) => (
    <div key={name}>
      <header>
        <button
          className="section"
          onClick={() =>
            folds(
              fold.includes(name)
                ? fold.filter((k) => k !== name)
                : [...fold, name],
            )
          }
        >
          <ChevronDown
            style={{ transform: fold.includes(name) ? "rotate(-90deg)" : "" }}
          />
          {name}
        </button>
        {action}
      </header>
      {!fold.includes(name) && children}
    </div>
  );
  const nav = [
    ["Home", House],
    ["Inbox", Inbox],
    ["Daily notes", CalendarDays],
    ["Favorites", Star],
    ["Recent", Clock3],
    ["Knowledge graph", Network],
    ["Tasks", CheckSquare],
    ["Calendar", CalendarRange],
    ["Database", Database],
  ] as const;
  const orderedNav = [...nav].sort((a, b) =>
    (v.navOrder?.indexOf(a[0]) ?? -1) < 0
      ? (v.navOrder?.indexOf(b[0]) ?? -1) < 0
        ? 0
        : 1
      : (v.navOrder?.indexOf(b[0]) ?? -1) < 0
        ? -1
        : v.navOrder!.indexOf(a[0]) - v.navOrder!.indexOf(b[0]),
  );

  function reorderNav(target: string) {
    if (!dragNav || dragNav === target) return;
    const keys: string[] = orderedNav.map(([key]) => key);
    const from = keys.indexOf(dragNav),
      to = keys.indexOf(target);
    if (from < 0 || to < 0) return;
    keys.splice(to, 0, ...keys.splice(from, 1));
    change((d) => {
      d.navOrder = keys;
    });
  }
  const recent = live(docs).sort((a, b) => b.updated - a.updated);
  const listing =
    active === "Trash"
      ? docs.filter(
          (d) =>
            d.trash && !v.deletedFolders?.some((g) => g.ids.includes(d.id)),
        )
      : active === "Favorites"
        ? recent.filter((d) => d.favorite)
        : active === "Inbox"
          ? notes.filter((n) => n.folder === "Inbox")
          : active === "Home"
            ? recent.slice(0, 8)
            : recent;
  return (
    <main
      className={
        allowed(v.extensions, "serif", "typography") ? "shell serif" : "shell"
      }
    >
      {!hidden && (
        <aside style={{ width }}>
          <Brand />
          <button
            className="vault"
            onClick={async () => {
              if (await flush()) set("Vaults");
            }}
          >
            <Database />
            <span>{v.name}</span>
            <ChevronDown />
          </button>
          <header>
            <button className="primary grow" onClick={() => create(note())}>
              <Plus />
              New note
            </button>
            <Btn title="Search (Ctrl K)" icon={Search} onClick={search} />
          </header>
          <div className="scroll">
            {orderedNav.map(([k, I]) => (
              <button
                key={k}
                className={active === k ? "row active" : "row"}
                draggable
                onDragStart={(e) => {
                  dragging(k);
                  e.dataTransfer.setData("text/plain", k);
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  reorderNav(k);
                  dragging("");
                }}
                onDragEnd={() => dragging("")}
                onKeyDown={(e) => {
                  if (
                    e.altKey &&
                    e.shiftKey &&
                    ["ArrowUp", "ArrowDown"].includes(e.key)
                  ) {
                    e.preventDefault();
                    const keys = orderedNav.map(([key]) => key),
                      i = keys.indexOf(k),
                      j = Math.max(
                        0,
                        Math.min(
                          keys.length - 1,
                          i + (e.key === "ArrowUp" ? -1 : 1),
                        ),
                      );
                    const from = keys[i];
                    keys.splice(j, 0, ...keys.splice(i, 1));
                    change((d) => {
                      d.navOrder = keys;
                    });
                    document
                      .querySelector<HTMLButtonElement>(
                        '[data-nav="' + from + '"]',
                      )
                      ?.focus();
                  }
                }}
                data-nav={k}
                onClick={() => (k === "Daily notes" ? daily() : open(k))}
              >
                <I />
                {k}
              </button>
            ))}
            <button
              className={ai ? "row active" : "row"}
              onClick={() => nora(!ai)}
            >
              <Sparkles />
              NORA Assistant
            </button>
            {section(
              "Canvases",
              boards.map(row),
              <Btn
                icon={Plus}
                title="New canvas"
                onClick={() => create(board())}
              />,
            )}
            {section("Files", <Folders v={v} notes={notes} row={row} />)}
          </div>
          <button className="row" onClick={() => open("Trash")}>
            <Trash2 />
            Trash
          </button>
          <button className="row" onClick={() => set("Settings")}>
            <Settings2 />
            Settings
          </button>
          <div
            className="resize"
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                resize(Math.min(380, Math.max(200, e.clientX)));
            }}
          />
        </aside>
      )}
      <section className="work">
        <Tabs
          v={v}
          docs={docs}
          hidden={hidden}
          toggle={() => hide(!hidden)}
          open={open}
          close={close}
          search={search}
        />
        {external && (
          <header role="alert">
            {external}
            <button onClick={backup}>Export</button>
            <button
              disabled={status !== "Saved"}
              onClick={() => location.reload()}
            >
              Reload
            </button>
          </header>
        )}
        {error && (
          <header role="alert">
            {error}
            <button onClick={() => flush()}>Retry</button>
            <button onClick={backup}>Export</button>
          </header>
        )}
        <Reminders notes={notes} />
        <div className="panes">
          <div className="content">
            {active === "Database" ? (
              <DatabaseView v={v} />
            ) : active === "Tasks" ? (
              <Tasks notes={notes} />
            ) : active === "Calendar" ? (
              <Calendar notes={notes} />
            ) : active === "Knowledge graph" ? (
              <Suspense fallback="Loading graph…">
                <Graph v={v} />
              </Suspense>
            ) : current && "cards" in current ? (
              <Canvas key={active} v={v} b={current} />
            ) : current && "body" in current ? (
              <Document
                key={active}
                n={current}
                v={v}
                extra={<JournalTools key={active} v={v} n={current} />}
              />
            ) : (
              <section className="page">
                <h1>{active === "Home" ? "Welcome to " + v.name : active}</h1>
                {active === "Home" && (
                  <>
                    <form
                      className="capture"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const data = new FormData(e.currentTarget);
                        create(note(String(data.get("idea"))));
                      }}
                    >
                      <input
                        required
                        name="idea"
                        placeholder="Capture an idea…"
                      />
                      <Btn icon={ArrowRight} title="Capture" />
                    </form>
                    <header>
                      <button onClick={() => create(note())}>
                        <Plus />
                        New note
                      </button>
                      <button onClick={() => create(board())}>
                        <Workflow />
                        Create canvas
                      </button>
                      <button onClick={daily}>
                        <CalendarDays />
                        Today
                      </button>
                      <button onClick={() => set("Templates")}>
                        <Notebook />
                        Templates
                      </button>
                    </header>
                    <h3>Continue working</h3>
                  </>
                )}
                {active === "Trash" &&
                  v.deletedFolders?.map((g) => (
                    <button
                      className="row"
                      key={g.id}
                      onClick={() => change((d) => restoreFolder(d, g.id))}
                    >
                      <RotateCcw />
                      Restore folder {g.path} ({g.ids.length} notes)
                    </button>
                  ))}
                {listing.map((d) =>
                  d.trash ? (
                    <button
                      className="row"
                      key={d.id}
                      onClick={() =>
                        change((x) => {
                          [...x.notes, ...x.boards].find(
                            (y) => y.id === d.id,
                          )!.trash = false;
                        })
                      }
                    >
                      <RotateCcw />
                      Restore {d.title}
                    </button>
                  ) : (
                    row(d)
                  ),
                )}
                {!listing.length &&
                  !(active === "Trash" && v.deletedFolders?.length) && (
                    <p>
                      {active === "Trash"
                        ? "Trash is empty."
                        : "No notes here yet."}
                    </p>
                  )}
                {active === "Home" && (
                  <Activity v={v} open={open} brief={ai ? undefined : nora} />
                )}
              </section>
            )}
          </div>
          {second && <SecondPane n={second} notes={notes} />}
        </div>
        <footer>
          <Extras v={v} />
          {current && "body" in current && (
            <span>
              {current.body.match(/\S+/g)?.length ?? 0} words ·{" "}
              {current.body.length} characters
            </span>
          )}
          <div className="grow" />
          {status === "Saved" && <Check />}
          {status} locally
        </footer>
      </section>
      {ai && (
        <Nora
          initial={typeof ai === "string" ? ai : ""}
          v={v}
          close={() => nora(false)}
        />
      )}
      {modal === "Templates" && (
        <Dialog title="New from template" close={() => set("")}>
          <TemplateTools v={v} close={() => set("")} />
          {Object.keys(templates).map((k) => (
            <button
              key={k}
              onClick={() => {
                insertTemplate(k);
                set("");
              }}
            >
              {k}
            </button>
          ))}
        </Dialog>
      )}
      {modal === "Search" && (
        <Dialog title="Search and commands" close={() => set("")}>
          <input
            placeholder="Find notes or canvases…"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
          {["New note", "New canvas", "Settings"]
            .filter((k) => k.toLowerCase().includes(q.toLowerCase()))
            .map((k) => (
              <button
                key={k}
                className="row"
                onClick={() =>
                  k === "Settings"
                    ? set(k)
                    : create(k === "New note" ? note() : board())
                }
              >
                <Plus />
                {k}
              </button>
            ))}
          {q && (
            <button
              onClick={() =>
                change((d) => (d.saved = [...new Set([...d.saved, q])]))
              }
            >
              Save search
            </button>
          )}
          {!q &&
            v.saved.map((s) => (
              <button key={s} onClick={() => query(s)}>
                {s}
              </button>
            ))}
          {boards
            .filter((b) => b.title.toLowerCase().includes(q.toLowerCase()))
            .map(row)}
          {[
            ...new Set([
              ...hits.flatMap((id) => notes.filter((n) => n.id === id)),
              ...index.sync(notes).find(notes, q),
            ]),
          ]
            .slice(0, 200)
            .map((n) => {
              const hit = firstHit(n.body, q),
                titleHit = firstHit(n.title, q);
              if (!hit && !titleHit) return row(n);
              return (
                <button
                  key={n.id}
                  className="row"
                  onClick={() => {
                    if (!hit) {
                      open(n.id);
                      return;
                    }
                    set("");
                    if (window.innerWidth < 760) hide(true);
                    requestAnimationFrame(() =>
                      jumpTo(n.id, hit.start, hit.end),
                    );
                  }}
                >
                  <Glyph i={n.icon} color={n.color} />
                  <span style={{ whiteSpace: "normal" }}>
                    {titleHit ? (
                      <Snippet text={n.title} {...titleHit} />
                    ) : (
                      <span>{n.title}</span>
                    )}
                    {hit && <Snippet text={n.body} {...hit} />}
                  </span>
                </button>
              );
            })}
        </Dialog>
      )}
      {modal === "Settings" && (
        <Dialog title="Settings" close={() => set("")}>
          <label>
            Theme
            <select
              value={v.theme}
              onChange={(e) =>
                change((x) => (x.theme = e.target.value as Vault["theme"]))
              }
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
            </select>
          </label>
          <label>
            Writing size · {v.size}px
            <input
              type="range"
              min="12"
              max="26"
              value={v.size}
              onChange={(e) => change((x) => (x.size = +e.target.value))}
            />
          </label>
          <p>
            Browser data can be cleared or evicted. Export a backup regularly.
            Backups include trash and history.
          </p>
          <button className="primary" onClick={backup}>
            <Download />
            Export vault backup
          </button>
          <Exchange v={v} />
          <Options v={v} />
        </Dialog>
      )}
    </main>
  );
}

import { Find } from "./Find";
import math from "remark-math";
import katex from "rehype-katex";
import "katex/dist/katex.min.css";
import { Block } from "./Block";
import { Attach, Media, attach } from "./Media";
import { Source } from "./Source";
import { Links, follow } from "./Links";
import { Embed } from "./Embed";
import { wiki } from "../search";
import { useLayoutEffect, useRef, lazy, Suspense, useState } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import {
  Search,
  PanelRight,
  PenLine,
  BookOpen,
  Code,
  Download,
  Star,
  Trash2,
  History,
} from "lucide-react";
import { type Vault, type Note, edit, trash } from "../core/model";
import { change, useStore } from "../core/store";
import { Btn, Dialog, download } from "../ui";
function safeTitle(s: string) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}
const Rich = lazy(() => import("./Rich"));
export function Preview({ body, n, v }: { body: string; n: Note; v: Vault }) {
  return (
    <div className="prose">
      <Markdown
        remarkPlugins={[gfm, math, wiki]}
        rehypePlugins={[[katex, { trust: false, maxSize: 20, maxExpand: 500 }]]}
        skipHtml
        components={{
          pre: Block,
          img: ({ alt }) => <span>[Image · {alt}]</span>,
          a: ({ children, href }) =>
            href?.startsWith("neura-embed/") ? (
              <Embed refText={safeTitle(href.slice(12))} v={v} source={n} />
            ) : href?.startsWith("neura/") ? (
              <button
                className="wiki"
                onClick={() =>
                  follow(
                    ...(safeTitle(href.slice(6)).split("#", 2) as [
                      string,
                      string?,
                    ]),
                  )
                }
              >
                {children}
              </button>
            ) : href?.startsWith("https://") ? (
              <a target="_blank" rel="noreferrer" href={href}>
                {children}
              </a>
            ) : (
              <span>{children}</span>
            ),
        }}
      >
        {body}
      </Markdown>
    </div>
  );
}
export function Document({
  n,
  v,
  extra,
}: {
  n: Note;
  v: Vault;
  extra?: React.ReactNode;
}) {
  const [find, finding] = useState(false);
  const [panel, side] = useState(false),
    [rich, mode] = useState(false);
  const [read, toggle] = useState(false),
    [history, show] = useState(false);
  const article = useRef<HTMLElement>(null);
  const jump = useStore((s) => s.jump);
  useLayoutEffect(() => {
    if (!jump || jump.vault !== v.id || jump.id !== n.id) return;
    if (read || rich) {
      toggle(false);
      mode(false);
      return;
    }
    const input = article.current?.querySelector<HTMLTextAreaElement>(
      'textarea[aria-label="Markdown"]',
    );
    if (!input) return;
    const offset = (pos: number) =>
      n.body.slice(0, pos).replace(/\r\n/g, "\n").length;
    input.focus();
    input.setSelectionRange(offset(jump.start), offset(jump.end));
    const mirror = input.cloneNode(false) as HTMLTextAreaElement;
    mirror.removeAttribute("aria-label");
    mirror.style.cssText =
      "position:absolute;visibility:hidden;min-height:0;height:0;width:" +
      input.offsetWidth +
      "px";
    mirror.value = input.value.slice(0, offset(jump.start)) + " ";
    input.after(mirror);
    input.scrollTop = Math.max(0, mirror.scrollHeight - input.clientHeight / 2);
    mirror.remove();
    input.scrollIntoView({ block: "nearest" });
    useStore.setState({ jump: undefined });
  }, [jump, n.id, n.body, v.id, read, rich]);
  const patch = (fn: (n: Note) => void) =>
    change((d) => fn(d.notes.find((x) => x.id === n.id)!));
  return (
    <div className="flex h-full overflow-auto">
      {find && <Find n={n} close={() => finding(false)} />}
      <article
        ref={article}
        onKeyDown={(e) => {
          if (
            (e.ctrlKey || e.metaKey) &&
            !e.shiftKey &&
            e.key.toLowerCase() === "f" &&
            !rich
          ) {
            e.preventDefault();
            finding(true);
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          const file = e.dataTransfer.files[0];
          if (file) {
            e.preventDefault();
            void attach(file, n);
          }
        }}
        onPaste={(e) => {
          const file = e.clipboardData.files[0];
          if (file) {
            e.preventDefault();
            void attach(file, n);
          }
        }}
        className="page document"
        style={{ fontSize: v.size }}
      >
        <header>
          <span>{n.folder}</span>
          <Attach n={n} />
          {!rich && (
            <Btn
              title="Find in note"
              icon={Search}
              onClick={() => finding(true)}
            />
          )}
          <div className="grow" />
          <Btn
            title="Links and properties"
            icon={PanelRight}
            className={panel ? "active" : ""}
            onClick={() => side(!panel)}
          />
          <Btn
            title="Rich text draft"
            icon={PenLine}
            className={rich ? "active" : ""}
            onClick={() => {
              mode(!rich);
              toggle(false);
            }}
          />
          <Btn
            icon={read ? Code : BookOpen}
            title={read ? "Markdown source" : "Reading mode"}
            onClick={() => {
              mode(false);
              toggle(!read);
            }}
          />
          <Btn
            icon={History}
            title="Version history"
            onClick={() => show(true)}
          />
          <Btn
            icon={Download}
            title="Export Markdown"
            onClick={() => download(n.title + ".md", n.body)}
          />
          <Btn
            title="Favorite"
            className={n.favorite ? "active" : ""}
            icon={Star}
            onClick={() => patch((x) => (x.favorite = !x.favorite))}
          />
          <Btn
            title="Move to trash"
            icon={Trash2}
            onClick={() =>
              change((d) =>
                trash(
                  d,
                  d.notes.find((x) => x.id === n.id)!,
                ),
              )
            }
          />
        </header>
        <input
          aria-label="Title"
          className="title"
          value={n.title}
          placeholder="Untitled"
          onChange={(e) => patch((x) => (x.title = e.target.value))}
        />
        {extra}
        {n.attachments?.map((item) => (
          <Media noteId={n.id} key={item.id} item={item} />
        ))}
        {rich ? (
          <Suspense fallback="Loading editor…">
            <Rich
              body={n.body}
              save={(s) => {
                patch((x) => edit(x, s));
                mode(false);
              }}
            />
          </Suspense>
        ) : read ? (
          <Preview body={n.body} n={n} v={v} />
        ) : (
          <Source
            body={n.body}
            v={v}
            save={(body) => patch((x) => edit(x, body))}
          />
        )}
        {history && (
          <Dialog title="Version history" close={() => show(false)}>
            {!n.history.length && <p>No previous versions yet.</p>}
            {n.history.map((h) => (
              <details key={h.time}>
                <summary>{new Date(h.time).toLocaleString()}</summary>
                <pre>{h.body}</pre>
                <button
                  onClick={() => {
                    patch((x) => {
                      x.history.unshift({ time: Date.now(), body: x.body });
                      x.body = h.body;
                    });
                    show(false);
                  }}
                >
                  Restore
                </button>
              </details>
            ))}
          </Dialog>
        )}
      </article>
      {panel && <Links v={v} n={n} />}
    </div>
  );
}

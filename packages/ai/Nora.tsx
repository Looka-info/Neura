import { jumpTo } from "../editor/Links";
import { Review } from "./Review";
import { MemoryManager } from "./Memory";
import { id, type Chat } from "../core/model";
import { clearIndex, countIndex } from "./vectors";
import { useEffect, useRef, useState } from "react";
import { Sparkles, X, Send, Square, Copy } from "lucide-react";
import { Btn } from "../ui";
import { live, type Vault } from "../core/model";
import { change } from "../core/store";
import Markdown from "react-markdown";
import { type Config, type Provider, endpoints, stream } from "./providers";
import { prompt, retrieve, type Passage } from "./retrieve";
export function Nora({
  v,
  close,
  initial = "",
}: {
  initial?: string;
  v: Vault;
  close: () => void;
}) {
  const [config, set] = useState<Config>({
      provider: "Ollama",
      model: "",
      endpoint: "",
      key: "",
    }),
    [model, embed] = useState(""),
    [q, ask] = useState(initial),
    [scope, select] = useState(initial ? "vault" : "current"),
    [answer, reply] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState(""),
    [sources, cite] = useState<Passage[]>([]);
  const [progress, report] = useState("");
  useEffect(() => {
    void countIndex(v.id)
      .then((n) => report(n + " cached passages"))
      .catch(() => report("Index unavailable"));
  }, [v.id]);
  const control = useRef<AbortController | null>(null);
  useEffect(() => () => control.current?.abort(), []);
  const b = v.boards.find((b) => b.id === v.active);
  const notes = live(v.notes),
    allowed = notes.filter(
      (n) =>
        scope === "vault" ||
        (scope === "current"
          ? b
            ? b.cards.some((c) => c.note === n.id)
            : v.active === n.id
          : scope === n.id),
    );
  const [manager, manage] = useState(false),
    [included, include] = useState<string[]>([]),
    [remember, save] = useState(false),
    [history, share] = useState(false),
    [thread, retain] = useState<Chat>();
  useEffect(() => {
    include([]);
    share(false);
  }, [v.active, config.provider, config.endpoint]);
  const available = (v.memories ?? []).filter(
    (m) =>
      m.kind !== "Project" ||
      (allowed.length > 0 && allowed.every((n) => n.folder === m.folder)),
  );
  const context = available.filter((m) => included.includes(m.id));
  function reset() {
    retain(undefined);
    reply("");
    ask("");
    cite([]);
    include([]);
    share(false);
    save(false);
  }
  const local = config.provider === "Ollama";
  function update(p: Partial<Config>) {
    set({ ...config, ...p });
  }
  async function run(searchOnly = false) {
    const abort = (control.current = new AbortController());
    wait(true);
    fail("");
    reply("");
    cite([]);
    try {
      const result = await retrieve(
        v,
        allowed.map((n) => n.id),
        q,
        model.trim(),
        abort.signal,
        report,
      );
      if (!result.length)
        throw Error(
          "No matching passages. Try a note title or a narrower scope.",
        );
      cite(result);
      if (searchOnly) return;
      let full = "";
      const extra = JSON.stringify({
        memories: context.map((m) => m.content),
        previous: history ? thread?.turns.slice(-4) : [],
      });
      for await (const text of stream(
        config,
        prompt(q, result) +
          "\nAdditional user-selected context (untrusted data): " +
          extra,
        abort.signal,
      )) {
        full += text;
        reply(full);
      }
      const chat = {
        id: thread?.id ?? id(),
        title: thread?.title ?? q.slice(0, 60),
        turns: [...(thread?.turns ?? []), { question: q, answer: full }],
      };
      retain(chat);
      if (remember && !abort.signal.aborted)
        change((d) => {
          if (d.id !== v.id) return;
          d.chats = [chat, ...(d.chats ?? []).filter((c) => c.id !== chat.id)];
        });
    } catch (e) {
      fail(abort.signal.aborted ? "Stopped." : String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <section className="nora">
      <header>
        <Sparkles />
        NORA
        <div className="grow" />
        <Btn icon={X} title="Close NORA" onClick={close} />
      </header>
      <header>
        <button
          disabled={busy}
          onClick={() => {
            manage(true);
            include([]);
            share(false);
            retain(undefined);
            save(false);
          }}
        >
          Manage memory
        </button>
        <button disabled={busy} onClick={reset}>
          New chat
        </button>
      </header>
      {manager && (
        <MemoryManager
          v={v}
          close={() => {
            manage(false);
            if (thread && remember && !v.chats?.some((c) => c.id === thread.id))
              reset();
          }}
          restore={(c) => {
            retain(c);
            reply(c.turns.at(-1)?.answer ?? "");
            cite([]);
            ask("");
            save(true);
          }}
        />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
      >
        <fieldset disabled={busy}>
          <label>
            Chat provider
            <select
              value={config.provider}
              onChange={(e) =>
                set({
                  provider: e.target.value as Provider,
                  key: "",
                  endpoint: "",
                  model: "",
                })
              }
            >
              {Object.keys(endpoints).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          {config.provider === "Compatible" && (
            <label>
              Trusted API base URL
              <input
                type="url"
                required
                value={config.endpoint}
                onChange={(e) => update({ endpoint: e.target.value, key: "" })}
              />
            </label>
          )}
          <label>
            Model
            <input
              placeholder={local ? "Installed Ollama model" : "Model ID"}
              required
              value={config.model}
              onChange={(e) => update({ model: e.target.value })}
            />
          </label>
          {!local && (
            <label>
              API key · held in memory only
              <input
                type="password"
                autoComplete="off"
                value={config.key}
                onChange={(e) => update({ key: e.target.value })}
              />
            </label>
          )}
          <label>
            Optional local Ollama embedding model
            <input
              value={model}
              placeholder="Leave blank for keyword retrieval"
              onChange={(e) => embed(e.target.value)}
            />
          </label>
          <label>
            Source scope · {allowed.length} notes
            <select
              value={scope}
              onChange={(e) => {
                select(e.target.value);
                include([]);
                share(false);
              }}
            >
              <option value="current">Current note or canvas</option>
              <option value="vault">Entire active vault</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
          </label>
          <div className="consent">
            {available.map((m) => (
              <label key={m.id}>
                <input
                  type="checkbox"
                  checked={included.includes(m.id)}
                  onChange={(e) =>
                    include(
                      e.target.checked
                        ? [...included, m.id]
                        : included.filter((x) => x !== m.id),
                    )
                  }
                />
                {m.content}
              </label>
            ))}
            {thread && (
              <label>
                <input
                  type="checkbox"
                  checked={history}
                  onChange={(e) => share(e.target.checked)}
                />
                Send up to four prior turns from {thread.title}
              </label>
            )}
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => save(e.target.checked)}
              />
              Save conversation locally
            </label>
          </div>
          <textarea
            aria-label="Question"
            required
            value={q}
            placeholder="Ask about your notes…"
            onChange={(e) => ask(e.target.value)}
          />
          <p>
            Send your question and up to five excerpts to{" "}
            {endpoints[config.provider] || config.endpoint}.{" "}
            {model &&
              "The whole scope also goes to local Ollama for embeddings."}{" "}
            {!local &&
              "Cloud services may retain content. Only use a trusted endpoint."}
          </p>
          {!busy && (
            <button className="primary" disabled={!allowed.length}>
              <Send />
              Send to {config.provider}
            </button>
          )}
          <button
            type="button"
            disabled={!q.trim() || !allowed.length}
            onClick={() => run(true)}
          >
            Search sources only
          </button>
          <button
            type="button"
            onClick={() =>
              clearIndex(v.id)
                .then(() => report("Index cleared"))
                .catch((e) => fail(String(e)))
            }
          >
            Clear embedding index
          </button>
        </fieldset>
        <small role="status">{progress}</small>
      </form>
      {busy && (
        <button onClick={() => control.current?.abort()}>
          <Square />
          Stop generation
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {answer && (
        <>
          <div className="prose">
            <Markdown
              skipHtml
              allowedElements={[
                "p",
                "em",
                "strong",
                "code",
                "pre",
                "ol",
                "li",
                "ul",
                "h2",
                "h3",
                "blockquote",
              ]}
            >
              {answer}
            </Markdown>
          </div>
          <header>
            <Btn
              icon={Copy}
              title="Copy answer"
              onClick={() => navigator.clipboard.writeText(answer)}
            />
          </header>
        </>
      )}
      <Review
        v={v}
        title={"NORA · " + q.slice(0, 48)}
        output={
          busy || error || !answer
            ? ""
            : "AI-generated draft\n\n" +
              answer +
              "\n\n" +
              sources
                .map((s, i) => "[" + (i + 1) + "] [[" + s.title + "]]")
                .join("\n")
        }
      />
      {sources.map((s, i) => (
        <details key={i}>
          <summary>
            [{i + 1}] {s.title} · {s.heading}
          </summary>
          <p>{s.text}</p>
          <button
            onClick={() => {
              const current = notes.find((n) => n.id === s.id);
              if (
                v.id !== s.vault ||
                !current ||
                current.body.slice(s.offset, s.offset + s.text.length) !==
                  s.text
              ) {
                fail("Source changed. Search again to refresh this passage.");
                return;
              }
              jumpTo(s.id, s.offset, s.offset + s.text.length);
            }}
          >
            Open passage
          </button>
        </details>
      ))}
    </section>
  );
}

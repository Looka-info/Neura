import { useEffect, useRef, useState } from "react";
import { type Vault, add, note } from "../core/model";
import { change, useStore } from "../core/store";
import { definition, response, type Definition } from "./contract";
import { Dialog } from "../ui";
export function ImportExtensions({ v }: { v: Vault }) {
  const [error, fail] = useState("");
  return (
    <>
      <h3>Local extensions</h3>
      <label>
        Import extension JSON
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = "";
            try {
              if (file.size > 32000) throw Error("Maximum size is 32 KB.");
              const plugin = definition.parse(JSON.parse(await file.text()));
              if (useStore.getState().v?.id !== v.id) return;
              if (v.plugins?.some((x) => x.id === plugin.id))
                throw Error("Remove the previous version first.");
              change((d) => {
                d.extensions = d.extensions.filter((k) => k !== plugin.id);
                (d.plugins ??= []).push(plugin);
              });
              fail("");
            } catch (e) {
              fail(
                e instanceof SyntaxError
                  ? "Invalid JSON"
                  : String(e).slice(0, 220),
              );
            }
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      {v.plugins?.map((m) => (
        <section key={m.id}>
          <strong>
            {m.name} · {m.version}
          </strong>
          <p>
            {m.description} · {m.author}
          </p>
          <header>
            <button
              onClick={() =>
                change(
                  (d) =>
                    (d.extensions = d.extensions.includes(m.id)
                      ? d.extensions.filter((k) => k !== m.id)
                      : [...d.extensions, m.id]),
                )
              }
            >
              {v.extensions.includes(m.id) ? "Disable" : "Allow"}{" "}
              {m.permissions[0]}
            </button>
            <button
              onClick={() =>
                change((d) => {
                  d.extensions = d.extensions.filter((k) => k !== m.id);
                  d.plugins = d.plugins?.filter((p) => p.id !== m.id);
                })
              }
            >
              Remove extension
            </button>
          </header>
        </section>
      ))}
    </>
  );
}
export function Commands({ v }: { v: Vault }) {
  const [open, show] = useState(false),
    [result, set] = useState<{ plugin: Definition; text: string }>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const worker = useRef<Worker | null>(null);
  const options = v.plugins?.filter((p) => v.extensions.includes(p.id)) ?? [];
  const source = v.notes.find((n) => !n.trash && n.id === v.active);
  useEffect(() => () => worker.current?.terminate(), []);
  if (!options.length) return null;
  function run(plugin: Definition) {
    set(undefined);
    fail("");
    wait(true);
    const current = (worker.current = new Worker(
      new URL("./commands.worker.ts", import.meta.url),
      { type: "module" },
    ));
    const timer = setTimeout(() => finish(null), 5000);
    function finish(data: unknown) {
      clearTimeout(timer);
      current.terminate();
      if (worker.current !== current) return;
      wait(false);
      const reply = response.safeParse(data);
      if (reply.success) set({ plugin, text: reply.data.text });
      else fail("Command failed. Check the document size or retry.");
    }
    current.onmessage = (e) => finish(e.data);
    current.onerror = () => finish(null);
    current.postMessage({
      plugin,
      body: plugin.permissions.includes("activeText")
        ? (source?.body ?? "")
        : "",
    });
  }
  return (
    <>
      <button onClick={() => show(true)}>Extensions</button>
      {open && (
        <Dialog
          title="Extension commands"
          close={() => {
            show(false);
            set(undefined);
            worker.current?.terminate();
            worker.current = null;
            wait(false);
          }}
        >
          {options.map((x) => (
            <button
              key={x.id}
              disabled={
                busy || (!source && x.permissions.includes("activeText"))
              }
              onClick={() => run(x)}
            >
              {x.name}
            </button>
          ))}
          {error && <p role="alert">{error}</p>}
          {result && (
            <>
              <pre>{result.text}</pre>
              {result.plugin.operation.type === "template" && (
                <button
                  className="primary"
                  onClick={() => {
                    change((d) =>
                      add(d, note(result.plugin.name, result.text)),
                    );
                    show(false);
                    set(undefined);
                  }}
                >
                  Create from template
                </button>
              )}
            </>
          )}
        </Dialog>
      )}
    </>
  );
}

import { isTauri, invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import {
  Plus,
  ArrowUpRight,
  FolderOpen,
  ArrowRight,
  LockKeyhole,
  Orbit,
  ChevronLeft,
  Database,
} from "lucide-react";
import { Brand } from "../../../packages/ui";
import { storage } from "../../../packages/storage";
import { mount } from "../../../packages/core/store";
import { id, schema, vault, type Vault } from "../../../packages/core/model";
import { demo } from "./demo";
export function Welcome({ back }: { back?: () => void }) {
  const [location, locate] = useState<{ id: string; path: string }>();
  async function pick(newId?: string) {
    wait(true);
    fail("");
    try {
      const result = await invoke<{ id: string; path: string } | null>(
        "pick_location",
        { newId: newId ?? null },
      );
      if (!result) return;
      if (newId) locate(result);
      else {
        mount(await storage.read(result.id));
        back?.();
      }
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  const [rows, set] = useState<{ id: string; name: string }[]>([]),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [draft, setup] = useState<Vault | undefined>(() => {
      const mode = new URLSearchParams(window.location.search).get("start");
      return mode === "demo"
        ? demo()
        : mode === "create"
          ? vault("My vault")
          : undefined;
    });
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("start"))
      history.replaceState(null, "", window.location.pathname);
  }, []);
  useEffect(() => {
    storage
      .list()
      .then(set)
      .catch((e) => fail(String(e)));
  }, []);
  async function run(f: () => Promise<void>) {
    wait(true);
    fail("");
    try {
      await f();
      back?.();
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <main className="welcome">
      <div className="stars" />
      <Brand />
      <section>
        {draft ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await storage.write(draft, 0);
                mount({ data: draft, id: draft.id, name: draft.name, rev: 1 });
              });
            }}
          >
            <button type="button" onClick={() => setup(undefined)}>
              <ChevronLeft />
              Back
            </button>
            <h2>Set up your vault</h2>
            <label>
              Vault name
              <input
                autoFocus
                required
                pattern=".*\S.*"
                value={draft.name}
                onChange={(e) => setup({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Appearance
              <select
                value={draft.theme}
                onChange={(e) =>
                  setup({ ...draft, theme: e.target.value as Vault["theme"] })
                }
              >
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </label>
            <label>
              Writing size · {draft.size}px
              <input
                type="range"
                min="12"
                max="26"
                value={draft.size}
                onChange={(e) => setup({ ...draft, size: +e.target.value })}
              />
            </label>
            {isTauri() && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => pick(draft.id)}
                >
                  <FolderOpen />
                  Choose storage folder
                </button>
                <small style={{ overflowWrap: "anywhere" }}>
                  {location?.id === draft.id
                    ? location.path
                    : "Default application data folder"}
                </small>
              </>
            )}
            <p>AI starts off. You can configure it later.</p>
            <button disabled={busy} className="primary">
              Open workspace
              <ArrowRight />
            </button>
          </form>
        ) : (
          <>
            {back && (
              <button onClick={back}>
                <ChevronLeft />
                Return to workspace
              </button>
            )}
            <h1>
              {rows.length ? "Your vaults" : "Your mind,"}
              {!rows.length && (
                <>
                  <br />
                  <em>made visible.</em>
                </>
              )}
            </h1>
            {!rows.length && (
              <p>
                A private space to capture ideas, connect notes and think on an
                infinite canvas.
              </p>
            )}
            <div className="vaults">
              {rows.map((r) => (
                <button
                  key={r.id}
                  disabled={busy}
                  onClick={() =>
                    run(async () => mount(await storage.read(r.id)))
                  }
                >
                  <Database />
                  {r.name}
                  <ArrowRight />
                </button>
              ))}
            </div>
            <button
              className="primary"
              onClick={() => setup(vault("My vault"))}
            >
              <Plus />
              Create a vault
              <ArrowRight />
            </button>
            <button
              className="option"
              onClick={() => document.getElementById("restore")?.click()}
            >
              <FolderOpen />
              Open a vault backup
            </button>
            {isTauri() && (
              <button disabled={busy} className="option" onClick={() => pick()}>
                <FolderOpen />
                Open desktop vault folder
              </button>
            )}
            <input
              hidden
              type="file"
              id="restore"
              accept=".json"
              onChange={async (e) => {
                try {
                  const file = e.target.files?.[0];
                  if (file) {
                    const v = schema.parse(JSON.parse(await file.text()));
                    setup({
                      ...v,
                      id: id(),
                      extensions: [],
                      actions: v.actions?.map((a) => ({
                        ...a,
                        undo: undefined,
                      })),
                      name: v.name + " (restored)",
                    });
                  }
                } catch {
                  fail("Invalid NEURA JSON backup. Choose another file.");
                }
                e.target.value = "";
              }}
            />
            <button className="option" onClick={() => setup(demo())}>
              <Orbit />
              Explore the demo vault
              <ArrowUpRight />
            </button>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </section>
      <footer>
        <LockKeyhole />
        Local-first · No account required
      </footer>
    </main>
  );
}

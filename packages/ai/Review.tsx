import { useState } from "react";
import { type Vault } from "../core/model";
import { change } from "../core/store";
import { Dialog } from "../ui";
import { decide, propose, undo, type Proposal } from "./proposals";
export function Review({
  v,
  output,
  title,
}: {
  v: Vault;
  output: string;
  title: string;
}) {
  const [pending, set] = useState<Proposal>(),
    [log, show] = useState(false),
    [error, fail] = useState("");
  function attempt(fn: () => void) {
    try {
      fn();
      fail("");
    } catch (e) {
      fail(e instanceof Error ? e.message : "Cannot apply this action");
    }
  }
  function finish(ok: boolean) {
    if (!pending) return;
    attempt(() => {
      change((d) => decide(d, pending, ok));
      set(undefined);
    });
  }
  return (
    <>
      {output && (
        <>
          <button
            onClick={() =>
              attempt(() => set(propose(v, "Create", title, output)))
            }
          >
            Save draft
          </button>
          {v.notes.some((n) => n.id === v.active && !n.trash) && (
            <header>
              {(["Append", "Replace"] as const).map((action) => (
                <button
                  key={action}
                  onClick={() =>
                    attempt(() => set(propose(v, action, title, output)))
                  }
                >
                  Preview {action.toLowerCase()}
                </button>
              ))}
            </header>
          )}
        </>
      )}
      <button onClick={() => show(true)}>Action history</button>
      {!pending && !log && error && <p role="alert">{error}</p>}
      {pending && (
        <Dialog
          title={pending.action + " · " + pending.title}
          close={() => finish(false)}
        >
          {pending.action !== "Create" && (
            <>
              <h3>Before</h3>
              <pre>{pending.before}</pre>
            </>
          )}
          <h3>After · AI-generated</h3>
          <pre>{pending.after}</pre>
          {error && <p role="alert">{error}</p>}
          <header>
            <button className="primary" onClick={() => finish(true)}>
              Approve change
            </button>
            <button onClick={() => finish(false)}>Reject</button>
          </header>
        </Dialog>
      )}
      {log && (
        <Dialog
          title="Action history"
          close={() => {
            show(false);
            fail("");
          }}
        >
          <p>
            The last 50 decisions are kept in this vault. Undo is available for
            up to five recent decisions while the note remains unchanged.
          </p>
          {error && <p role="alert">{error}</p>}
          {v.actions?.map((a) => (
            <section key={a.id}>
              <h3>
                {a.action} · {a.title}
              </h3>
              <small>
                {a.outcome} · {new Date(a.time).toLocaleString()}
              </small>
              {a.undo && (
                <button
                  onClick={() => attempt(() => change((d) => undo(d, a.id)))}
                >
                  Undo {a.action.toLowerCase()}
                </button>
              )}
            </section>
          ))}
        </Dialog>
      )}
    </>
  );
}

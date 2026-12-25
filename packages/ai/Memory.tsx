import { useState } from "react";
import { Dialog, download } from "../ui";
import { change } from "../core/store";
import { id, type Vault, type Memory, type Chat } from "../core/model";
export function MemoryManager({
  v,
  close,
  restore,
}: {
  v: Vault;
  close: () => void;
  restore: (chat: Chat) => void;
}) {
  const [draft, edit] = useState<Memory>(),
    [filter, search] = useState("");
  const items = v.memories ?? [],
    chats = v.chats ?? [];
  const match = (text: string) =>
    text.toLowerCase().includes(filter.toLowerCase());
  return (
    <Dialog title="NORA memory" close={close}>
      <p>
        Stored in this vault and included in backups. Only checked memories and
        explicitly included conversation turns go to a provider.
      </p>
      <input
        aria-label="Search history and memory"
        value={filter}
        onChange={(e) => search(e.target.value)}
        placeholder="Search saved context…"
      />
      <header>
        <button
          onClick={() =>
            edit({ id: id(), kind: "Preference", content: "", folder: "" })
          }
        >
          New memory
        </button>
        <button
          onClick={() =>
            download("nora.json", JSON.stringify({ items, chats }, null, 2))
          }
        >
          Export history
        </button>
      </header>
      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            change(
              (d) =>
                (d.memories = [
                  draft,
                  ...items.filter((x) => x.id !== draft.id),
                ]),
            );
            edit(undefined);
          }}
        >
          <label>
            Memory type
            <select
              value={draft.kind}
              onChange={(e) =>
                edit({ ...draft, kind: e.target.value as Memory["kind"] })
              }
            >
              {["Preference", "Project", "Episode", "Fact"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          {draft.kind === "Project" && (
            <label>
              Project folder
              <input
                required
                value={draft.folder}
                onChange={(e) => edit({ ...draft, folder: e.target.value })}
              />
            </label>
          )}
          <label>
            Memory text
            <textarea
              maxLength={3000}
              required
              value={draft.content}
              onChange={(e) => edit({ ...draft, content: e.target.value })}
            />
          </label>
          <button className="primary">Save memory</button>
        </form>
      )}
      {items
        .filter((x) => match(x.content))
        .map((x) => (
          <section key={x.id}>
            <h3>
              {x.kind} {x.kind === "Project" && x.folder}
            </h3>
            <p>{x.content}</p>
            <header>
              <button onClick={() => edit(x)}>Edit memory</button>
              <button
                onClick={() => {
                  change(
                    (d) => (d.memories = items.filter((m) => m.id !== x.id)),
                  );
                  edit(undefined);
                }}
              >
                Delete memory
              </button>
            </header>
          </section>
        ))}
      <h3>Saved conversations</h3>
      {chats
        .filter((c) => match(c.title + JSON.stringify(c.turns)))
        .map((c) => (
          <details key={c.id}>
            <summary>{c.title}</summary>
            <label>
              Conversation name
              <input
                value={c.title}
                onChange={(e) =>
                  change(
                    (d) =>
                      (d.chats!.find((x) => x.id === c.id)!.title =
                        e.target.value),
                  )
                }
              />
            </label>
            {c.turns.map((t, i) => (
              <section key={i}>
                <strong>{t.question}</strong>
                <p>{t.answer}</p>
              </section>
            ))}
            <header>
              <button
                onClick={() => {
                  restore(c);
                  close();
                }}
              >
                Resume
              </button>
              <button
                onClick={() =>
                  change((d) => (d.chats = chats.filter((x) => x.id !== c.id)))
                }
              >
                Delete conversation
              </button>
            </header>
          </details>
        ))}
    </Dialog>
  );
}

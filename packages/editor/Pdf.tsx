import { useState } from "react";
import { Dialog } from "../ui";
import { change } from "../core/store";
import { edit } from "../core/model";
import type { MediaFile } from "./Media";
export function Pdf({ item, noteId }: { item: MediaFile; noteId: string }) {
  const [text, set] = useState(""),
    [busy, wait] = useState(false),
    [error, fail] = useState("");
  return (
    <>
      <button
        disabled={busy}
        onClick={async () => {
          wait(true);
          fail("");
          try {
            const { extract } = await import("./extractPdf");
            set(await extract(item.data));
          } catch (e) {
            fail(String(e));
          } finally {
            wait(false);
          }
        }}
      >
        {busy ? "Reading pages…" : "Extract PDF text"}
      </button>
      {error && <p role="alert">{error}</p>}
      {text && (
        <Dialog title="Review PDF text" close={() => set("")}>
          <p>
            Appended text becomes searchable and eligible for NORA retrieval.
            Review formatting and remove anything private.
          </p>
          <textarea
            rows={12}
            aria-label="Extracted text"
            value={text}
            onChange={(e) => set(e.target.value)}
          />
          <button
            className="primary"
            onClick={() => {
              change((v) => {
                const n = v.notes.find((n) => n.id === noteId && !n.trash);
                if (n) edit(n, n.body + (n.body ? "\n\n" : "") + text);
              });
              set("");
            }}
          >
            Append to note
          </button>
        </Dialog>
      )}
    </>
  );
}

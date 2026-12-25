import { readMedia, accept } from "../editor/Media";
import { useState } from "react";
import { fromCanvas } from "../canvas/exchange";
import { zipSync, strToU8 } from "fflate";
import { download } from "../ui";
import { change } from "../core/store";
import { live, note, type Vault, type Note } from "../core/model";
const clean = (s: string) => s.replace(/[^\p{L}0-9 _-]/gu, "_").slice(0, 96);
export function archive(v: Vault) {
  const files: Record<string, Uint8Array> = {
    "backup.neura.json": strToU8(JSON.stringify(v, null, 2)),
  };
  for (const n of live(v.notes))
    files[
      "Notes/" + clean(n.folder) + "/" + clean(n.title) + "-" + n.id + ".md"
    ] = strToU8(n.body);
  for (const n of live(v.notes))
    for (const f of n.attachments ?? []) {
      const ext = f.type.split("/")[1];
      files["Attachments/" + n.id + "/" + f.id + "." + ext] = Uint8Array.from(
        atob(f.data),
        (s) => s.charCodeAt(0),
      );
    }
  for (const b of live(v.boards))
    files["Canvases/" + b.id + ".json"] = strToU8(
      JSON.stringify({ version: 1, ...b }, null, 2),
    );
  return new Blob([new Uint8Array(zipSync(files))], {
    type: "application/zip",
  });
}
export function Exchange({ v }: { v: Vault }) {
  const [report, set] = useState("");
  async function load(files: File[]) {
    let acceptedBoards = 0;
    const accepted: Note[] = [],
      skip: string[] = [];
    for (const f of files) {
      if (accept.split(",").includes(f.type)) {
        try {
          const n = note(f.name, "", "Imported");
          n.attachments = [await readMedia(f)];
          accepted.push(n);
        } catch {
          skip.push(f.name);
        }
        continue;
      }
      if (f.name.endsWith(".canvas") && f.size <= 5000000) {
        try {
          const { b, notes } = fromCanvas(
            f.name.slice(0, -7),
            JSON.parse(await f.text()),
          );
          change((d) => {
            d.boards.push(b);
            d.notes.push(...notes);
          });
          acceptedBoards++;
        } catch {
          skip.push(f.name);
        }
        continue;
      }
      if (!/\.(md|markdown|txt)$/i.test(f.name) || f.size > 5000000) {
        skip.push(f.name);
        continue;
      }
      try {
        accepted.push(
          note(
            f.name.replace(/\.[^.]+$/, ""),
            new TextDecoder("utf8", { fatal: true, ignoreBOM: true }).decode(
              await f.arrayBuffer(),
            ),
            f.webkitRelativePath.split("/").slice(1, -1).join("/") ||
              "Imported",
          ),
        );
      } catch {
        skip.push(f.name);
      }
    }
    change((d) => d.notes.unshift(...accepted));
    set(
      "Imported " +
        accepted.length +
        " notes, " +
        acceptedBoards +
        " canvases. Skipped " +
        skip.length +
        " files. " +
        skip.slice(0, 10).join(", "),
    );
  }
  return (
    <>
      <button onClick={() => download(v.name + ".zip", archive(v))}>
        Export Markdown vault ZIP
      </button>
      <label>
        Import Markdown or text / JSON Canvas
        <input
          type="file"
          multiple
          accept={".md,.markdown,.txt,.canvas," + accept}
          onChange={(e) => load(Array.from(e.target.files ?? []))}
        />
      </label>
      <label>
        Import folder
        <input
          type="file"
          multiple
          {...{ webkitdirectory: "" }}
          onChange={(e) => load(Array.from(e.target.files ?? []))}
        />
      </label>
      <p role="status">{report}</p>
    </>
  );
}

import { Pdf } from "./Pdf";
import { useRef } from "react";
import { Paperclip, Download } from "lucide-react";
import { Btn, download } from "../ui";
import { type Note, id } from "../core/model";
import { change, useStore } from "../core/store";
export type MediaFile = NonNullable<Note["attachments"]>[number];
export const accept =
  "image/png,image/jpeg,image/webp,image/gif,application/pdf,video/mp4,video/webm,audio/mpeg,audio/wav,audio/ogg";
export async function readMedia(file: File): Promise<MediaFile> {
  if (!accept.split(",").includes(file.type) || file.size > 12 * 1024 * 1024)
    throw Error(
      "Choose a supported image, PDF, video or audio file up to 12 MiB.",
    );
  const data = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1]);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
  return {
    id: id(),
    name: file.name,
    type: file.type as MediaFile["type"],
    data,
  };
}
export async function attach(file: File, n: Note) {
  const vault = useStore.getState().v?.id;
  try {
    const item = await readMedia(file);
    if (useStore.getState().v?.id !== vault) return;
    change((d) => {
      const target = d.notes.find((x) => x.id === n.id);
      if (target) {
        (target.attachments ??= []).push(item);
        target.updated = Date.now();
      }
    });
  } catch (e) {
    alert(String(e));
  }
}
export function Attach({ n }: { n: Note }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        type="file"
        hidden
        ref={input}
        aria-label="Choose attachment"
        accept={accept}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void attach(f, n);
          e.target.value = "";
        }}
      />
      <Btn
        title="Attach file"
        icon={Paperclip}
        onClick={() => input.current?.click()}
      />
    </>
  );
}
export function Media({
  item,
  compact = false,
  noteId,
}: {
  item: MediaFile;
  compact?: boolean;
  noteId?: string;
}) {
  const src = "data:" + item.type + ";base64," + item.data;
  return (
    <figure className={"media nodrag nowheel" + (compact ? " compact" : "")}>
      {item.type.startsWith("image/") ? (
        <img src={src} alt={item.name} />
      ) : item.type.startsWith("video/") ? (
        <video src={src} controls preload="metadata" />
      ) : item.type.startsWith("audio/") ? (
        <audio src={src} controls preload="metadata" />
      ) : null}
      {(!compact || item.type === "application/pdf") && (
        <button
          title="Download attachment"
          onClick={() =>
            download(
              item.name,
              new Blob(
                [Uint8Array.from(atob(item.data), (x) => x.charCodeAt(0))],
                { type: item.type },
              ),
            )
          }
        >
          <Download />
          <span>{item.name}</span>
        </button>
      )}
      {item.type === "application/pdf" && noteId && (
        <Pdf item={item} noteId={noteId} />
      )}
    </figure>
  );
}

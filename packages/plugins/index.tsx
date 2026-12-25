import { ImportExtensions, Commands } from "./Commands";
import { z } from "zod";
import { useState, useEffect } from "react";
import { change } from "../core/store";
import type { Vault } from "../core/model";
const permission = z.enum(["activeText", "clock", "typography"]);
type Permission = z.infer<typeof permission>;
export const manifest = z.strictObject({
  id: z.string().regex(/^[a-z-]+$/),
  name: z.string(),
  author: z.string(),
  version: z.string(),
  minimum: z.string(),
  description: z.string(),
  permissions: z.array(permission),
});
const builtIn = (
  id: string,
  name: string,
  description: string,
  cap: Permission,
) =>
  manifest.parse({
    id,
    name,
    author: "NEURA",
    description,
    permissions: [cap],
    version: "0.1.0",
    minimum: "0.1.0",
  });
export const bundled = [
  builtIn(
    "counter",
    "Word counter",
    "Count unique words in the open document",
    "activeText",
  ),
  builtIn("timer", "Pomodoro", "Time a 25-minute focus session", "clock"),
  builtIn(
    "serif",
    "Book style",
    "Use a serif typeface for documents",
    "typography",
  ),
];
export function allowed(ids: string[], id: string, p: Permission) {
  return (
    ids.includes(id) &&
    !!bundled.find((m) => m.id === id)?.permissions.includes(p)
  );
}
export function Options({ v }: { v: Vault }) {
  return (
    <>
      <ImportExtensions v={v} />
      <h3>Bundled extensions</h3>
      {bundled.map((m) => (
        <button
          className="row"
          key={m.id}
          title={m.description}
          onClick={() =>
            change(
              (d) =>
                (d.extensions = d.extensions.includes(m.id)
                  ? d.extensions.filter((k) => k !== m.id)
                  : [...d.extensions, m.id]),
            )
          }
        >
          {m.name} · {m.permissions[0]}
          <small>{v.extensions.includes(m.id) ? "Enabled" : "Off"}</small>
        </button>
      ))}
    </>
  );
}
function Timer() {
  const [end, set] = useState(0),
    [now, tick] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const i = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(i);
  }, [end]);
  const left = Math.ceil((end - now) / 1000);
  return (
    <button
      onClick={() => {
        tick(Date.now());
        set(end ? 0 : Date.now() + 1500000);
      }}
    >
      {!end
        ? "Start focus timer"
        : left > 0
          ? "Stop · " +
            Math.floor(left / 60) +
            ":" +
            String(left % 60).padStart(2, "0")
          : "Session complete · reset"}
    </button>
  );
}
export function Extras({ v }: { v: Vault }) {
  const n = v.notes.find((n) => !n.trash && n.id === v.active);
  return (
    <>
      {allowed(v.extensions, "counter", "activeText") && n && (
        <span>
          {new Set(n.body.toLowerCase().match(/[\p{L}\d]+/gu)).size} unique
          words
        </span>
      )}
      <Commands v={v} />
      {allowed(v.extensions, "timer", "clock") && <Timer />}
    </>
  );
}

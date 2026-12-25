import { useState } from "react";
import { type Note, type Property, propertyTypes } from "../core/model";
import { change } from "../core/store";
import { Dialog } from "../ui";
export function Properties({ n, notes }: { n: Note; notes: Note[] }) {
  const [draft, set] = useState<Property>(),
    [at, index] = useState(-1);
  const items = n.properties ?? [];
  function save(item?: Property) {
    change((v) => {
      const target = v.notes.find((x) => x.id === n.id)!;
      const list = (target.properties ??= []);
      if (!item) list.splice(at, 1);
      else if (at === -1) list.push(item);
      else list[at] = item;
      target.updated = Date.now();
    });
    set(undefined);
  }
  const choices =
    draft?.type === "Boolean"
      ? ["true", "false"]
      : draft?.type === "Status"
        ? ["Planned", "In progress", "Done", "Blocked"]
        : null;
  const conflict =
    draft &&
    [
      ...items.filter((_, i) => i !== at).map((p) => p.name),
      "Title",
      "Folder",
      "Updated",
      "Created",
    ].some((k) => k.toLowerCase() === draft.name.trim().toLowerCase());
  return (
    <>
      {items.map((p, i) => (
        <button
          className="row"
          key={p.name}
          onClick={() => {
            set(p);
            index(i);
          }}
        >
          <span>
            {p.name} ·{" "}
            {p.type === "Relation"
              ? (notes.find((x) => x.id === p.value)?.title ?? "Missing note")
              : p.value}
          </span>
        </button>
      ))}
      <button
        onClick={() => {
          index(-1);
          set({ name: "", type: "Text", value: "" });
        }}
      >
        + Add property
      </button>
      {draft && (
        <Dialog title="Note property" close={() => set(undefined)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save({ ...draft, name: draft.name.trim() });
            }}
          >
            <label>
              Property name
              <input
                required
                value={draft.name}
                onChange={(e) => set({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Property type
              <select
                value={draft.type}
                onChange={(e) =>
                  set({
                    ...draft,
                    type: e.target.value as Property["type"],
                    value: "",
                  })
                }
              >
                {propertyTypes.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <label>
              Property value
              {choices || draft.type === "Relation" ? (
                <select
                  required
                  value={draft.value}
                  onChange={(e) => set({ ...draft, value: e.target.value })}
                >
                  <option value="">Choose…</option>
                  {choices
                    ? choices.map((k) => <option key={k}>{k}</option>)
                    : notes
                        .filter((x) => x.id !== n.id)
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.title}
                          </option>
                        ))}
                </select>
              ) : (
                <input
                  required
                  type={
                    draft.type === "Rating"
                      ? "number"
                      : ["Number", "Date", "URL"].includes(draft.type)
                        ? draft.type.toLowerCase()
                        : "text"
                  }
                  min={draft.type === "Rating" ? 1 : undefined}
                  max={draft.type === "Rating" ? 5 : undefined}
                  step={draft.type === "Number" ? "any" : undefined}
                  placeholder={
                    draft.type === "Multi-select"
                      ? "Comma-separated values"
                      : ""
                  }
                  value={draft.value}
                  onChange={(e) => set({ ...draft, value: e.target.value })}
                />
              )}
            </label>
            {conflict && <p role="alert">Choose a unique property name.</p>}
            <button
              className="primary"
              disabled={conflict || !draft.name.trim()}
            >
              Save property
            </button>
            {at >= 0 && (
              <button type="button" onClick={() => save()}>
                Remove property
              </button>
            )}
          </form>
        </Dialog>
      )}
    </>
  );
}

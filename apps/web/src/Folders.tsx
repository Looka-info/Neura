import {
  duplicateFolder,
  deleteFolder,
  within,
} from "../../../packages/core/folders";
import { useState, type ReactNode } from "react";
import {
  Book,
  Star,
  Briefcase,
  Heart,
  Folder,
  FolderOpen,
  MoreHorizontal,
  Plus,
} from "lucide-react";
import {
  colors,
  add,
  note,
  type Note,
  type Vault,
} from "../../../packages/core/model";
import { change } from "../../../packages/core/store";
import { Btn, Dialog } from "../../../packages/ui";
const path = (s: string) =>
  s
    .split("/")
    .map((k) => k.trim())
    .filter(Boolean)
    .join("/") || "Inbox";
export function Folders({
  v,
  notes,
  row,
}: {
  v: Vault;
  notes: Note[];
  row: (n: Note) => ReactNode;
}) {
  const [expanded, toggle] = useState<string[]>([]),
    [folder, set] = useState<string>(),
    [name, rename] = useState("");
  const [batch, choose] = useState<string[]>([]);
  const icons = { Folder, Book, Star, Work: Briefcase, Heart };
  const [bulk, setBulk] = useState(false);
  const targets = folder ? [folder] : batch;
  const roots = batch.filter(
    (f) => !batch.some((parent) => parent !== f && within(f, parent)),
  );
  function decorate(props: Partial<NonNullable<Vault["decorations"]>[number]>) {
    change((d) => {
      const list = (d.decorations ??= []);
      for (const key of targets) {
        const old = list.find((a) => a.path === key);
        if (old) Object.assign(old, props);
        else list.push({ path: key, ...props });
      }
    });
  }
  const styles = new Map(v.decorations?.map((a) => [a.path, a]));
  const styleFor = (key: string) => styles.get(key);
  const activeIcon = (icon: string) =>
    targets.every((key) => (styleFor(key)?.icon ?? "Folder") === icon);
  const activeColor = (color: string) =>
    targets.every((key) => styleFor(key)?.color === color);
  const appearance = (
    <div>
      <small>Folder icon</small>
      <header>
        {(Object.keys(icons) as (keyof typeof icons)[]).map((icon) => (
          <Btn
            key={icon}
            aria-pressed={activeIcon(icon)}
            style={{
              outline: activeIcon(icon) ? "1px solid var(--accent)" : undefined,
            }}
            title={"Use " + icon + " icon"}
            icon={icons[icon]}
            onClick={() => decorate({ icon })}
          />
        ))}
      </header>
      <small>Folder color</small>
      <header>
        {colors.map((color) => (
          <button
            key={color}
            aria-pressed={activeColor(color)}
            aria-label={"Folder color " + color}
            style={{ color, fontSize: 20, padding: "2px 5px" }}
            onClick={() => decorate({ color })}
          >
            {activeColor(color) ? "◉" : "●"}
          </button>
        ))}
      </header>
      <button
        onClick={() =>
          change((d) => {
            for (const a of d.decorations ?? [])
              if (targets.includes(a.path)) {
                delete a.icon;
                delete a.color;
              }
          })
        }
      >
        Reset appearance
      </button>
    </div>
  );
  const all = [...new Set([...v.folders, ...notes.map((n) => path(n.folder))])];
  function select(f: string) {
    choose([]);
    set(f);
    rename(f);
  }
  function siblings(parent: string) {
    const names = [
      ...new Set(
        all
          .filter((f) => f.startsWith(parent))
          .map((f) => f.slice(parent.length).split("/")[0])
          .filter(Boolean),
      ),
    ].sort(
      (a, b) =>
        (styleFor(parent + a)?.rank ?? Infinity) -
          (styleFor(parent + b)?.rank ?? Infinity) ||
        (a < b ? -1 : a > b ? 1 : 0),
    );
    return names;
  }
  const parentPath = folder?.slice(0, folder.lastIndexOf("/") + 1) ?? "";
  const peers = siblings(parentPath).map((name) => parentPath + name);
  const index = peers.indexOf(folder ?? "");
  function reorder(by: number) {
    const keys = [...peers];
    keys.splice(index, 1);
    keys.splice(index + by, 0, folder!);
    change((d) => {
      const list = (d.decorations ??= []);
      keys.forEach((path, rank) => {
        const item = list.find((a) => a.path === path);
        if (item) item.rank = rank;
        else list.push({ path, rank });
      });
    });
  }
  function tree(parent: string, level = 0): ReactNode {
    const names = siblings(parent);
    return names.map((k) => {
      const key = parent + k;
      const open = expanded.includes(key),
        own = notes.filter((n) => path(n.folder) === key);
      const style = styleFor(key);
      const I =
        style?.icon && style.icon !== "Folder"
          ? icons[style.icon]
          : open
            ? FolderOpen
            : Folder;
      return (
        <div
          key={key}
          className="folder"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.stopPropagation();
            e.preventDefault();
            const id = e.dataTransfer.getData("neura/id");
            if (notes.some((n) => n.id === id))
              change((d) => (d.notes.find((n) => n.id === id)!.folder = key));
          }}
        >
          <div className="folder-row">
            <button
              aria-expanded={open}
              aria-pressed={batch.includes(key)}
              className="row"
              onClick={(event) => {
                if (event.ctrlKey || event.metaKey || batch.length) {
                  choose(
                    batch.includes(key)
                      ? batch.filter((f) => f !== key)
                      : [...batch, key],
                  );
                  return;
                }
                toggle(
                  open ? expanded.filter((s) => s !== key) : [...expanded, key],
                );
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                select(key);
              }}
            >
              <I color={style?.color} />
              <span style={{ color: style?.color }}>
                {batch.includes(key) ? "✓ " : ""}
                {k}
              </span>
              <small>{own.length}</small>
            </button>
            <Btn
              title={"Manage " + key}
              icon={MoreHorizontal}
              onClick={() => select(key)}
            />
          </div>
          {open && (
            <div className="nested">
              {level < 24 && tree(key + "/", level + 1)}
              {own.map(row)}
            </div>
          )}
        </div>
      );
    });
  }
  return (
    <>
      {batch.length > 0 && (
        <header>
          <button onClick={() => setBulk(true)}>
            Manage {batch.length} selected
          </button>
          <button onClick={() => choose([])}>Clear</button>
        </header>
      )}
      {tree("")}
      <button className="subtle" onClick={() => select("")}>
        <Plus />
        New folder
      </button>
      {bulk && (
        <Dialog title="Selected folders" close={() => setBulk(false)}>
          <p>{batch.join(", ")}</p>
          {appearance}
          <button
            onClick={() => {
              change((d) => {
                for (const key of roots) duplicateFolder(d, key);
              });
              choose([]);
              setBulk(false);
            }}
          >
            Duplicate selected folders
          </button>
          <details>
            <summary>Delete selected folders</summary>
            <p>
              All nested notes will move to Trash. Restore each root folder
              separately.
            </p>
            <button
              onClick={() => {
                change((d) => {
                  for (const key of roots) deleteFolder(d, key);
                });
                choose([]);
                setBulk(false);
              }}
            >
              Move selected folders to trash
            </button>
          </details>
        </Dialog>
      )}
      {folder !== undefined && (
        <Dialog
          title={folder ? "Manage folder" : "New folder"}
          close={() => set(undefined)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              change((d) => {
                const result = path(name);
                function move(s: string) {
                  const value = path(s);
                  return folder &&
                    (value === folder || value.startsWith(folder + "/"))
                    ? result + value.slice(folder.length)
                    : s;
                }
                for (const a of d.decorations ?? []) a.path = move(a.path);
                d.folders = [...new Set([...d.folders.map(move), result])];
                for (const n of d.notes)
                  if (!n.trash) n.folder = move(n.folder);
              });
              set(undefined);
            }}
          >
            <label>
              Folder path
              <input
                required
                placeholder="Projects/Research"
                value={name}
                onChange={(e) => rename(e.target.value)}
              />
            </label>
            <button className="primary" disabled={!name.trim()}>
              {folder ? "Move or rename" : "Create folder"}
            </button>
          </form>
          {folder && (
            <>
              {appearance}
              {peers.length > 1 && (
                <header>
                  <button disabled={index <= 0} onClick={() => reorder(-1)}>
                    Move up
                  </button>
                  <button
                    disabled={index < 0 || index === peers.length - 1}
                    onClick={() => reorder(1)}
                  >
                    Move down
                  </button>
                </header>
              )}
              <button
                onClick={() => {
                  change((d) => add(d, note("Untitled", "", folder)));
                  set(undefined);
                }}
              >
                Add note here
              </button>
              <button onClick={() => selectChild(folder)}>Add subfolder</button>
              <button
                onClick={() => {
                  change((d) => {
                    duplicateFolder(d, folder);
                  });
                  set(undefined);
                }}
              >
                Duplicate folder
              </button>
              <details>
                <summary>Delete folder</summary>
                <p>
                  Move {folder}, its subfolders and{" "}
                  {notes.filter((n) => within(n.folder, folder)).length} notes
                  to Trash? Linked canvas cards will be hidden until restored.
                </p>
                <button
                  onClick={() => {
                    change((d) => deleteFolder(d, folder));
                    set(undefined);
                  }}
                >
                  Move folder to trash
                </button>
              </details>
            </>
          )}
        </Dialog>
      )}
    </>
  );
  function selectChild(parent: string) {
    set("");
    rename(parent + "/");
  }
}

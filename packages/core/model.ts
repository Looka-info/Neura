import { definition } from "../plugins/contract";
import { z } from "zod";
export const id = () => crypto.randomUUID();
export const day = (d = new Date()) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
const base = {
  id: z.uuid(),
  title: z.string(),
  updated: z.number(),
  created: z.number(),
  favorite: z.boolean().optional(),
  trash: z.boolean().optional(),
};
export const propertyTypes = [
  "Text",
  "Number",
  "Boolean",
  "Date",
  "URL",
  "Select",
  "Multi-select",
  "Relation",
  "Rating",
  "Status",
] as const;
const property = z.object({
  name: z.string(),
  type: z.enum(propertyTypes),
  value: z.string(),
});
export type Property = z.infer<typeof property>;
const savedView = z.object({
  name: z.string(),
  mode: z.enum(["Table", "Gallery", "Board", "Calendar", "Timeline"]),
  filter: z.string(),
  sort: z.string(),
  group: z.string(),
  date: z.string(),
});
export type SavedView = z.infer<typeof savedView>;
const noteSchema = z.object({
  journalDate: z.iso.date().optional(),
  reviewKey: z.string().optional(),
  ...base,
  attachments: z
    .array(
      z.object({
        id: z.uuid(),
        name: z.string(),
        type: z.enum([
          "image/png",
          "image/jpeg",
          "image/webp",
          "image/gif",
          "application/pdf",
          "video/mp4",
          "video/webm",
          "audio/mpeg",
          "audio/wav",
          "audio/ogg",
        ]),
        data: z
          .string()
          .max(16777216)
          .regex(/^[a-zA-Z0-9+/]*={0,2}$/),
      }),
    )
    .optional(),
  body: z.string(),
  folder: z.string(),
  properties: z.array(property).optional(),
  color: z.string(),
  icon: z.number().int().nonnegative(),
  history: z.array(z.object({ time: z.number(), body: z.string() })),
});
const point = { x: z.number(), y: z.number() };
const cardSchema = z.object({
  ...point,
  id: z.uuid(),
  note: z.uuid(),
  width: z.number().min(180),
  height: z.number().min(46),
  kind: z.enum(["note", "sticky", "label", "frame"]),
  locked: z.boolean().optional(),
  collapsed: z.boolean().optional(),
  comments: z
    .array(z.object({ id: z.uuid(), text: z.string(), created: z.number() }))
    .optional(),
});
const wireSchema = z.object({
  id: z.uuid(),
  source: z.uuid(),
  target: z.uuid(),
  sourceHandle: z.string().nullish(),
  targetHandle: z.string().nullish(),
  label: z.string(),
  color: z.string(),
  dashed: z.boolean().optional(),
  type: z.enum(["default", "straight", "step"]).optional(),
});
export const boardSchema = z.object({
  ...base,
  cards: z.array(cardSchema),
  edges: z.array(wireSchema),
  ink: z
    .array(
      z.object({
        id: z.uuid(),
        type: z.enum(["pen", "rect", "circle", "line"]),
        color: z.string().regex(/^#[a-fA-F0-9]{6}$/),
        points: z.array(z.object(point)).min(1).max(8000),
      }),
    )
    .optional(),
  bookmarks: z
    .array(
      z.object({
        ...point,
        id: z.uuid(),
        name: z.string(),
        zoom: z.number().min(0.1).max(4),
      }),
    )
    .optional(),
  view: z.object({ ...point, zoom: z.number().positive() }).optional(),
});
const memory = z.object({
  id: z.uuid(),
  kind: z.enum(["Project", "Preference", "Episode", "Fact"]),
  folder: z.string(),
  content: z.string().max(3000),
});
const chat = z.object({
  id: z.uuid(),
  title: z.string(),
  turns: z.array(z.object({ question: z.string(), answer: z.string() })),
});
export type Memory = z.infer<typeof memory>;
export type Chat = z.infer<typeof chat>;
const decoration = z.object({
  rank: z.number().int().nonnegative().optional(),
  path: z.string(),
  color: z
    .string()
    .regex(/^#[a-fA-F0-9]{6}$/)
    .optional(),
  icon: z.enum(["Folder", "Book", "Star", "Work", "Heart"]).optional(),
});
export const schema = z
  .object({
    version: z.literal(1),
    templates: z
      .array(
        z.object({
          name: z.string().trim().min(1),
          body: z.string(),
          folder: z.string().trim().min(1),
        }),
      )
      .optional(),
    journal: z
      .object({
        pattern: z.string().includes("{{date}}"),
        body: z.string(),
        habits: z.array(z.string().trim().min(1)),
      })
      .optional(),
    plugins: z.array(definition).optional(),
    memories: z.array(memory).optional(),
    chats: z.array(chat).optional(),
    id: z.uuid(),
    name: z.string(),
    notes: z.array(noteSchema),
    boards: z.array(boardSchema),
    tabs: z.array(z.string()),
    navOrder: z.array(z.string()).optional(),
    split: z.uuid().optional(),
    pinned: z.array(z.string()).optional(),
    past: z.array(z.string()).optional(),
    future: z.array(z.string()).optional(),
    closed: z.array(z.string()).optional(),
    active: z.string(),
    theme: z.enum(["dark", "light"]),
    size: z.number().min(12).max(26),
    grid: z.enum(["dots", "lines", "none"]),
    snap: z.boolean(),
    saved: z.array(z.string()),
    views: z.array(savedView).optional(),
    pins: z.record(z.uuid(), z.object(point)).optional(),
    actions: z
      .array(
        z.object({
          id: z.uuid(),
          target: z.uuid(),
          time: z.number(),
          title: z.string(),
          action: z.enum(["Create", "Replace", "Append"]),
          outcome: z.enum(["Applied", "Rejected", "Undone"]),
          undo: z
            .object({
              before: z.string(),
              after: z.string(),
              updated: z.number(),
            })
            .optional(),
        }),
      )
      .max(50)
      .optional(),
    extensions: z.array(z.string()).default([]),
    folders: z.array(z.string()).default([]),
    decorations: z.array(decoration).optional(),
    deletedFolders: z
      .array(
        z.object({
          id: z.uuid(),
          path: z.string(),
          decorations: z.array(decoration).optional(),
          folders: z.array(z.string()),
          ids: z.array(z.uuid()),
        }),
      )
      .optional(),
  })
  .superRefine((v, ctx) => {
    const ids = new Set(v.notes.map((n) => n.id));
    if (
      ids.size !== v.notes.length ||
      new Set([...ids, ...v.boards.map((b) => b.id)]).size !==
        ids.size + v.boards.length
    )
      ctx.addIssue({ code: "custom", message: "Duplicate document ID" });
    for (const b of v.boards) {
      const cards = new Set(b.cards.map((c) => c.id));
      if (
        cards.size !== b.cards.length ||
        b.cards.some((c) => !ids.has(c.note)) ||
        b.edges.some((e) => !cards.has(e.source) || !cards.has(e.target))
      )
        ctx.addIssue({ code: "custom", message: "Broken canvas references" });
    }
  });
export type Vault = z.infer<typeof schema>;
export type Note = z.infer<typeof noteSchema>;
export type Board = z.infer<typeof boardSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Wire = z.infer<typeof wireSchema>;
export type Doc = Note | Board;
export const colors = [
  "#ad92ff",
  "#60d3ed",
  "#f6bc65",
  "#69d9b0",
  "#f584ab",
  "#839dff",
];
const baseDoc = (title: string) => ({
  id: id(),
  title,
  created: Date.now(),
  updated: Date.now(),
});
export const note = (
  title = "Untitled",
  body = "",
  folder = "Inbox",
  i = 0,
): Note => ({
  ...baseDoc(title),
  body,
  folder,
  history: [],
  icon: i,
  color: colors[i % colors.length],
});
export const board = (title = "Untitled canvas"): Board => ({
  ...baseDoc(title),
  cards: [],
  edges: [],
});
export const card = (
  note: string,
  x: number,
  y: number,
  kind: Card["kind"] = "note",
): Card => ({ id: id(), note, x, y, kind, width: 320, height: 220 });
export const vault = (name: string): Vault => ({
  version: 1,
  id: id(),
  name,
  notes: [],
  boards: [],
  active: "Home",
  tabs: ["Home"],
  size: 16,
  theme: "dark",
  grid: "dots",
  snap: false,
  saved: [],
  extensions: [],
  folders: [],
});
export function openDoc(v: Vault, key: string) {
  if (v.active !== key) {
    v.past = [...(v.past ?? []), v.active].slice(-80);
    v.future = [];
  }
  v.closed = v.closed?.filter((x) => x !== key);
  v.active = key;
  if (!v.tabs.includes(key)) v.tabs.push(key);
}
export function closeDoc(v: Vault, key: string) {
  if (v.pinned?.includes(key) || !v.tabs.includes(key)) return;
  v.closed = [...(v.closed ?? []), key].slice(-30);
  const i = v.tabs.indexOf(key);
  v.tabs = v.tabs.filter((k) => k !== key);
  if (v.active === key) openDoc(v, v.tabs[Math.max(0, i - 1)] ?? "Home");
}
export function edit(n: Note, body: string) {
  if (n.body && (!n.history.length || Date.now() - n.history[0].time > 60000)) {
    n.history.unshift({ time: Date.now(), body: n.body });
    n.history.length = Math.min(n.history.length, 20);
  }
  n.body = body;
  n.updated = Date.now();
}
export function removeCards(b: Board, ids: string[]) {
  b.cards = b.cards.filter((c) => !ids.includes(c.id));
  b.edges = b.edges.filter(
    (e) => !ids.includes(e.source) && !ids.includes(e.target),
  );
}
export function trash(v: Vault, d: Doc) {
  d.trash = true;
  v.pinned = v.pinned?.filter((x) => x !== d.id);
  if (v.split === d.id) v.split = undefined;
  closeDoc(v, d.id);
  for (const k of ["past", "future", "closed"] as const)
    v[k] = v[k]?.filter((x) => x !== d.id);
}
export const live = <T extends Doc>(items: T[]) =>
  items.filter((d) => !d.trash);
export function add(v: Vault, d: Doc) {
  if ("body" in d) v.notes.unshift(d);
  else v.boards.unshift(d);
  openDoc(v, d.id);
}

export function moveTab(v: Vault, key: string, to: number) {
  const from = v.tabs.indexOf(key);
  if (
    from < 0 ||
    to < 0 ||
    to >= v.tabs.length ||
    !!v.pinned?.includes(key) !== !!v.pinned?.includes(v.tabs[to])
  )
    return;
  v.tabs.splice(from, 1);
  v.tabs.splice(to, 0, key);
}
export function pinTab(v: Vault, key: string) {
  if (!v.tabs.includes(key)) return;
  const pinned = (v.pinned ??= []);
  const index = pinned.indexOf(key);
  if (index < 0) pinned.push(key);
  else pinned.splice(index, 1);
  v.tabs = [
    ...v.tabs.filter((k) => pinned.includes(k)),
    ...v.tabs.filter((k) => !pinned.includes(k)),
  ];
}
export function navigate(v: Vault, forward: boolean) {
  const from = forward ? v.future : v.past;
  const key = from?.pop();
  if (!key) return;
  const to = forward ? (v.past ??= []) : (v.future ??= []);
  to.push(v.active);
  v.active = key;
  if (!v.tabs.includes(key)) v.tabs.push(key);
  v.closed = v.closed?.filter((x) => x !== key);
}

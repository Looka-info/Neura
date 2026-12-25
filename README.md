# NEURA

[Open NEURA online](https://looka-info.github.io/Neura/)

NEURA is an AGPL-3.0-only local-first Markdown workspace for web and desktop. This is a development preview. Keep independent backups of important work.

![AI Research Lab in the working application](docs/user-guide/canvas.png)

## Install with npm

Requires Node.js 20 or newer. Install the browser app and run it locally.

~~~sh
npm install -g https://github.com/Looka-info/Neura/releases/download/v0.1.0/looka-info-neura-0.1.0.tgz
neura
~~~

The launcher opens http://127.0.0.1:4173/ in your browser. Press Ctrl+C to stop. Use neura --no-open to start without opening a window. Use neura --port 4174 to change the port.

Vaults belong to the browser profile and site address, including the port. Keep the same address to reopen your data. Export a vault backup before changing browsers, switching from the hosted site or clearing site data. This package serves the browser edition locally. Native filesystem integration requires the desktop edition.

## Run from source

Use Node 24 and pnpm 10.34.10. Run `corepack enable` if needed, or prefix each pnpm command with `corepack`. From the repository root run `pnpm install --frozen-lockfile` then `pnpm dev`. Open http://localhost:5173. Start the desktop app using pnpm dev:desktop with the prerequisites in [Development](docs/development/README.md).

Choose **Explore the demo vault** and **Open workspace** to try three canvases and thirty notes. The demo always creates a new vault. Browser and desktop vaults have separate storage. Use Settings → Export vault backup to move between them.

| Area | Current implementation | Remaining examples |
|---|---|---|
| Storage | Dexie, incremental browser transactions, journaled Markdown files on desktop, SQLite FTS5, revisions and JSON backups | Removable-drive recovery and multi-process coordination |
| Canvas | Shared placements, shapes, ink, comments, bookmarks, links, layouts and undo | Advanced frames and keyboard parity |
| Documents | Markdown, reviewed TipTap drafts, math, code, diagrams, PDF text review, wiki links and search | Full fidelity rich editing, OCR and rich embeds |
| Graph | Local and global graphs, path highlights, filters, worker layout and PNG export | Large graph performance |
| NORA | Scoped memory, saved conversations, vector cache, approved map proposals and streaming | Live provider verification and general tool approval |
| Planning | Journal, recurrence, in-app reminders, note properties and five database views | Background notifications and advanced rollover |
| Extensions | Three built-ins and a constrained worker for JSON extensions | Richer contribution points |
| Distribution | Web build, unsigned Windows x64 preview | Signed releases, Linux and macOS verification |

Read the [user guide](docs/user-guide/README.md), [architecture](docs/architecture/README.md), [development guide](docs/development/README.md), [extension contract](docs/api/plugins.md), [privacy notes](SECURITY.md).
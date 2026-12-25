# Using NEURA

![Welcome](welcome.png)

Create a blank vault, restore a JSON backup into a new vault or start the demo. Choose a theme and writing size. Click the vault name to switch. Vault names need not be unique. Wait for **Saved locally** before closing. The browser uses origin-specific IndexedDB and clearing site data can erase it. The production web app caches its assets after the first successful online load. Development mode requires Vite.

## Write and connect

Ctrl+N creates a note where the browser permits that shortcut. The source field autosaves Markdown. Start a line with / to insert a snippet, or type [[ and choose a title. Ctrl+B, Ctrl+I and Ctrl+L wrap a selection. Reading mode renders supported Markdown. The pen opens a temporary rich draft. Inspect the proposed Markdown and apply it before navigating away. Unapplied drafts are not saved. Unsupported HTML and remote images do not render.

Open Links and properties for backlinks, unresolved targets, folder and outline. Use Rename and update links for linked notes. Plain title edits do not rewrite references. Reference resolution uses unique titles. Duplicate names, nested Markdown and aliases need manual review. Use Ctrl+K to find notes, including tag:ai, folder:Research, is:favorite, has:task or quoted phrases.

## Arrange a canvas

Use the plus next to Canvases. Double-click blank space to write a note. Drag a title to move, select to resize, and drag between edge handles to connect. Double-click the line for its relationship settings. Right-click a card to open, lock, collapse or remove the placement. Other placements share its source. Drag from an expanded folder or use Add existing note. Select with V, pan with H or Space and drag. Press 0 to fit, 1 for 100%, Ctrl+Z to undo layout operations and Ctrl+Shift+Z to redo. Undo history ends on leaving the board. Canvas settings includes preview layouts, simplified SVG and PNG diagrams and JSON Canvas export. Simplified diagrams omit styling and truncate long text.

![Knowledge graph](graph.png)

Double-click a graph node to open it. Purple denotes wiki links and cyan denotes visual connections. Use Search as a keyboard alternative. Tasks originate from Markdown list checkboxes. Due dates use @due(YYYY-MM-DD). Calendar opens or creates a daily note. Templates are on Home.

## NORA

AI starts off. For local use start your own Ollama service on localhost port 11434 with an installed chat model. Open NORA with Ctrl+J, enter its exact model name and choose a scope. Leave the embedding model blank for lexical retrieval. Supplying an installed embedding model sends the scope to local Ollama for each request. Select a cloud provider or an OpenAI-compatible base URL only if you trust it. Browser origin permissions, local network rules and CORS can prevent access. Allow only your own origin on a trusted gateway. Keys remain in panel memory. Closing the panel loses unsaved conversations. The provider receives the question and up to five passages when you press Send. Inspect each numbered excerpt before relying on answers. Generated citations can be wrong. No live service was used in automated verification.

## Backups and troubleshooting

Settings exports JSON including trash, history and preferences. Restore from the vault switcher with Open a vault backup. For ZIP archives extract backup.neura.json first. The Markdown tree is an additional human-readable copy. Plain file import creates new records and can duplicate notes. Import accepts UTF-8 Markdown, text and basic .canvas text, link and group nodes up to 5 MB per file. Unsupported node types skip that canvas. Relationships between imported placements and external files are not reconstructed.

If a conflict appears, export the unsaved copy before reloading. Restore it under a new name, compare and merge manually. For a damaged desktop index quit NEURA, copy the whole vault elsewhere, move index.sqlite outside the vault and reopen to rebuild. If a source is missing restore the file from the matching backup. Do not remove workspace.json. Use the history clock for sampled source versions or Trash for deleted notes. Keep backups outside browser storage.
## Recovery, media and semantic search update

The desktop save journal is pending.json in the vault directory. Interrupted writes resume on reopening if the files still match the previous or intended versions. If recovery reports an external edit, close NEURA, make a copy of the entire directory and keep the outside version separately. Compare the conflicting file with the previous and next entries in the journal. Restore the matching previous content only after securing the external version, then reopen to replay and merge your outside changes manually. Do not delete the journal as a shortcut. This is not a guarantee against power loss or concurrent writers.

Use the paperclip, paste or drop to add an image, PDF, video or audio file up to 12 MiB. Files are stored with the note record, included in JSON backups and extracted under Attachments in ZIP exports. A bare Markdown download excludes attachments. PDF text extraction is available from the attached document. Only the first attachment is shown in a canvas card.

In NORA enter an embedding model, source scope and question, then choose Search sources only. Local Ollama embeds the query and uncached passages. Without an embedding model this performs keyword retrieval. Cached vectors are local to the browser or WebView profile, scoped by vault, model, document, offset and content digest. They are excluded from backups. Use Clear embedding index to remove all models for this vault. A changed model uses a separate cache. Never assume vectors are anonymous.

Select 2 to 32 canvas placements and choose Mind map. Review the source list before sending to local Ollama. The app validates the returned relationships and previews the proposal. Close to reject, or add the map and use Undo to remove its placements and edges together. Existing documents remain unchanged.

## Planning and saved context

Open Tasks and choose Details to add a start, due date, reminder, project, priority, status or repeat rule. Markdown stores metadata such as @repeat(weekly) and @due(2026-12-31). Checking a repeating item in Tasks schedules one successor. Edits directly in Markdown do not create successors. Dates use local time and reminders appear only while the workspace is open. Dismiss removes the reminder from its source.

Use Links and properties in a note to add a field. Relations use note IDs. Database offers Table, Gallery, Board, Calendar and Timeline. Choose the grouping field for Board and the date field for Calendar or Timeline. Save view remembers the filter and presentation. Reusing a name replaces that configuration. The most recently saved configuration opens first.

![Database](database.png)

NORA → Manage memory lets you add facts, preferences, episodes or folder-specific project context. Select individual memories to send them. Saving a conversation and sending up to four prior turns are separate options. Saving includes earlier turns of the current conversation. Use New chat to reset the thread. Saved context is plaintext. It is included in vault backups and can also be exported separately. Deletion does not affect previous backups or information already sent to providers.

![Memory controls with test fixtures](memory.png)

## Reading mode and PDFs

Use dollar delimiters for math. Mark fenced code with js, ts, javascript, typescript, python, css, json or rust. Mermaid supports a restricted subset of flowcharts, sequences, classes, states, entity relationships and pie diagrams. Unsupported blocks fall back to source. Assets are bundled locally.

Attach a selectable-text PDF in the document toolbar. Choose Extract PDF text, review or edit the draft, then append to the note. The extractor reads locally and accepts up to 250 pages and one million extracted characters within the attachment size limit. PDF reading order and line breaks may differ. There is no OCR. Only the appended Markdown becomes searchable.

![Offline reading mode](rendering.png)

## Portable desktop folders

Choose storage folder during desktop setup to create a UUID-named vault directory under a folder you select. The default remains app data. To reopen a portable vault use Open desktop vault folder and select the UUID directory containing workspace.json, Notes and Canvases. Use a trusted local directory. Do not point the picker at an arbitrary folder of Markdown files. Import those from Settings instead. Close NEURA before moving a vault and preserve its UUID directory name and all metadata. If another copy is already registered, use a JSON backup restore for a new independent ID. Desktop paths are tracked locally in Vaults/locations.json.

## Review NORA changes

After generation, choose Save draft to create a note, or Preview append or Preview replace for the active document. Check the target title, current text and generated Markdown. Reject to leave the source alone. Approve change commits the proposal. A changed source requires a new review. These actions are initiated by the user. The model has no unrestricted command execution.

Action history keeps up to 50 decisions in each vault and stores text snapshots for undo for the latest five decisions. Undo checks the current content first. Undoing a new unused draft moves it to trash. The history and snapshots are plaintext and included in backups. Restoring a backup disables undo for its previous decisions. Canvas proposal undo remains in the current canvas session.

## Split editor and canvas additions
Use Split view in the tab strip to edit Markdown alongside the current page. Choose a note in Right document. The left pane remains the primary tab and the NORA current-note scope. Alt+Shift+Left or Right moves a focused tab within its pinned or unpinned group. Pin a tab to protect it from closing. Use the navigation arrows for history and Ctrl+Shift+T to restore recently closed tabs where available.

![Two note panes](split.png)

On a canvas, press D for the pen, line, rectangle, ellipse and eraser palette. Finish drawing before editing cards. Canvas bookmarks store the visible position and scale by name. Right-click a card to add a placement-specific comment. Full vault backups preserve strokes, bookmarks and comments. Simplified drawing exports and JSON Canvas exchange omit those additions.

## Graph inspection

Use Graph filters to choose a focus note and a neighborhood depth. Selecting a destination highlights a shortest path through the filtered graph. Traversal follows links in either direction. Use the relationship filter to distinguish wiki references, canvas edges, typed note relations and approved AI links. Filter by folder, modified date, title or tag. Adjust node size at any scale. Force controls apply below 600 visible notes, where the worker calculates a force layout. Larger sets start with a spiral layout.

Drag a node to save its position and choose Unpin all to remove stored positions. Hover to read a preview and double-click to open the document. Export graph PNG draws a simplified version of the current view with all visible labels and straight edges. Filter choices are temporary.

## Working with folders

Right-click a folder or use its menu button to add a child folder, rename or move the tree, duplicate its contents, or move the tree to Trash. Duplicate creates new note identities with unique titles, and rewrites unambiguous wiki targets and typed relations within the copied set. External links keep their original targets. Canvas placements stay with the original sources. Trash hides linked cards without removing their placement records. Restoring a folder brings the original source IDs back. A numeric suffix prevents merging into an existing folder with the same name. An individual note already in Trash before the operation remains separate.

## Folder organization
Open a folder's menu to change its icon or color. Move up and Move down change the order within its parent. Ctrl-click or Command-click a folder to start selecting several folders, then click additional folders. Choose Manage selected to style, duplicate, or trash the selection. Selecting both a parent and its child processes that subtree once. Restore each deleted root from Trash.

## Drawing and alignment
Drag a card near the edge or center of another card to display a guide. Grid snapping is a separate canvas setting. Dragging or nudging a frame moves fully enclosed cards. A locked frame prevents enclosed cards from moving or resizing. Containment is based on geometry. Automatic layouts arrange unlocked cards independently.

Canvas settings offers simplified PNG and SVG exports. They include ink, shapes, and comment counts, including drawings without cards. Comment text is private to the vault and is excluded from these images. Export a vault backup to preserve editable content.

## Home and daily briefing
Home shows unfinished tasks, favorite canvases, and links between uniquely named notes ordered by source edit time. The weekly count covers the last seven days. Draft daily briefing with NORA prepares a question with summary counts and selects the current vault for retrieval. Review the question, provider, and scope before sending. Opening a draft makes no model request.

## Navigation and references

Drag the main sidebar destinations or focus a destination and press Alt+Shift+Up or Down. The order is saved per vault. Use Ctrl+F in the Markdown editor to find literal text. Ctrl+K opens vault search. Try property:status=active or type:pdf.

In reading mode, [[Project#Scope]] selects the Scope heading. [[Project#^milestone]] selects a paragraph ending in ^milestone. Prefix a link with ! to preview plain text. Previews stop at circular references and are limited to 1,800 characters.

## Journal and templates

Choose Daily notes and open Journal options. Set the title pattern, Markdown and habits for new days. Include {{date}} in the title. Select a standalone open task to move it from yesterday. Weekly and monthly reviews capture a snapshot of entries at creation time. Home → Templates lets you save a template with a destination folder and variables.

## Graph and retrieval

Open Graph filters and choose Community under Color nodes by. Groups reflect visible links. Pinned nodes retain their positions. Colors repeat after six groups. The Similarity relationship uses cached first passages of up to 300 notes from one model in the active vault. The graph displays selected pairs above 0.80 cosine similarity. These connections are temporary and do not modify notes.

NORA can include neighboring passages from the same note within the five-excerpt limit. Expand a numbered source and choose Open passage to select its text. If the passage has changed, run the search again.

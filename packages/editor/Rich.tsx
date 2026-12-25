import { EditorContent, useEditor } from "@tiptap/react";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Italic,
  Heading2,
  List,
  Quote,
  Code,
  Undo2,
  Redo2,
} from "lucide-react";
import { Btn } from "../ui";
import { useState } from "react";
export default function Rich({
  body,
  save,
}: {
  body: string;
  save: (s: string) => void;
}) {
  const [base] = useState(body);
  const [draft, set] = useState<string>();
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      Markdown,
    ],
    content: body,
    contentType: "markdown",
    onUpdate: ({ editor }) => set(editor.getMarkdown()),
    editorProps: { attributes: { "aria-label": "Rich text" } },
  });
  if (!editor) return null;
  return (
    <div className="prose">
      <header>
        {(
          [
            [Bold, "Bold", () => editor.chain().focus().toggleBold().run()],
            [
              Italic,
              "Italic",
              () => editor.chain().focus().toggleItalic().run(),
            ],
            [
              Heading2,
              "Heading",
              () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            ],
            [
              List,
              "List",
              () => editor.chain().focus().toggleBulletList().run(),
            ],
            [
              Quote,
              "Quote",
              () => editor.chain().focus().toggleBlockquote().run(),
            ],
            [
              Code,
              "Code block",
              () => editor.chain().focus().toggleCodeBlock().run(),
            ],
            [Undo2, "Undo", () => editor.commands.undo()],
            [Redo2, "Redo", () => editor.commands.redo()],
          ] as const
        ).map(([I, title, fn]) => (
          <Btn key={title} icon={I} title={title} onClick={fn} />
        ))}
      </header>
      <EditorContent editor={editor} />
      {draft !== undefined && (
        <details open>
          <summary>
            Review serialized Markdown before replacing the source
          </summary>
          <p>
            Formatting and unsupported syntax may change. Leaving this view
            discards unapplied edits.
          </p>
          <pre>{draft}</pre>
          {base !== body && (
            <p role="alert">
              The source changed in another pane. Copy this draft before
              reopening the editor.
            </p>
          )}
          <button
            className="primary"
            disabled={base !== body}
            onClick={() => {
              save(draft);
              set(undefined);
            }}
          >
            Apply Markdown
          </button>
        </details>
      )}
    </div>
  );
}

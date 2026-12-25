import { useState, useEffect, type ReactNode, isValidElement } from "react";
export function Block({ children }: { children?: ReactNode }) {
  const child = isValidElement<{ className?: string; children?: string }>(
    children,
  )
    ? children.props
    : null;
  const lang = child?.className?.match(/language-([\w-]+)/)?.[1] ?? "";
  const text =
    typeof child?.children === "string" ? child.children.trimEnd() : "";
  const [render, set] = useState<ReactNode>(null);
  useEffect(() => {
    let disposed = false;
    set(null);
    async function draw() {
      if (!text || text.length > 18000) return;
      if (lang === "mermaid") {
        if (
          !/^\s*(graph|flowchart|sequenceDiagram|classDiagram|stateDiagram-v2|erDiagram|pie)\b/.test(
            text,
          ) ||
          /%%\{|[<>](?![-=])|\b(click|href|linkStyle|style|classDef|image|icon)\b|https?:|data:|url\s*\(/i.test(
            text
              .replaceAll("-->", "")
              .replaceAll("->>", "")
              .replaceAll("==>", ""),
          ) ||
          text.split("\n").length > 150
        )
          return;
        const { default: mermaid } = await import("mermaid");
        if (disposed) return;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          htmlLabels: false,
          theme: "neutral",
          maxEdges: 250,
          suppressErrorRendering: true,
          flowchart: { htmlLabels: false },
        });
        const { svg } = await mermaid.render(
          "diagram" + crypto.randomUUID().replaceAll("-", ""),
          text,
        );
        if (!disposed)
          set(
            <figure className="diagram">
              <img
                alt="Mermaid diagram"
                src={
                  "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg)
                }
              />
              <details>
                <summary>Diagram source</summary>
                <pre>{text}</pre>
              </details>
            </figure>,
          );
        return;
      }
      if (
        ![
          "js",
          "ts",
          "javascript",
          "typescript",
          "python",
          "json",
          "css",
          "rust",
        ].includes(lang)
      )
        return;
      const { highlight } = await import("./highlight");
      const rows = await highlight(text, lang);
      if (!disposed)
        set(
          <pre className="highlight">
            <code>
              {rows.map((line, i) => (
                <div key={i}>
                  {line.length
                    ? line.map((part, j) => (
                        <span key={j} style={{ color: part.color }}>
                          {part.content}
                        </span>
                      ))
                    : " "}
                </div>
              ))}
            </code>
          </pre>,
        );
    }
    void draw().catch(() => {
      if (!disposed) set(null);
    });
    return () => {
      disposed = true;
    };
  }, [lang, text]);
  return render ?? <pre>{children}</pre>;
}

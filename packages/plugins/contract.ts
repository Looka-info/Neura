import { z } from "zod";
const text = z.string().trim().min(1).max(100);
export const definition = z
  .strictObject({
    id: text.regex(/^local-[a-z0-9-]+$/),
    name: text,
    author: text,
    version: text,
    minimum: z.literal("0.1.0"),
    description: text,
    permissions: z.array(z.enum(["activeText", "template"])).max(2),
    operation: z.discriminatedUnion("type", [
      z.strictObject({ type: z.literal("count"), phrase: text }),
      z.strictObject({ type: z.literal("outline") }),
      z.strictObject({
        type: z.literal("template"),
        markdown: z.string().max(12000),
      }),
    ]),
  })
  .refine(
    (x) =>
      x.permissions.length === 1 &&
      x.permissions[0] ===
        (x.operation.type === "template" ? "template" : "activeText"),
    "Permission mismatch",
  );
export type Definition = z.infer<typeof definition>;
export const response = z.strictObject({ text: z.string().max(20000) });
export function execute(input: unknown) {
  const request = z
    .strictObject({ plugin: definition, body: z.string().max(1000000) })
    .parse(input);
  const op = request.plugin.operation;
  if (op.type === "template") return { text: op.markdown };
  if (op.type === "outline")
    return {
      text:
        request.body
          .split(/\r?\n/)
          .filter((s) => /^#{1,6} /.test(s))
          .join("\n")
          .slice(0, 20000) || "No headings found.",
    };
  return {
    text:
      String(
        request.body.toLowerCase().split(op.phrase.toLowerCase()).length - 1,
      ) +
      " occurrences of " +
      op.phrase,
  };
}

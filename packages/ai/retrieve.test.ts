import { it, expect, vi, afterEach } from "vitest";
import { vault, note } from "../core/model";
import { retrieve, prompt } from "./retrieve";
import { stream, type Provider } from "./providers";
const signal = new AbortController().signal;
afterEach(() => vi.unstubAllGlobals());
it("fuses deterministic vectors within a single authorized scope", async () => {
  const v = vault("Research"),
    a = note("A", "## Water\nBlue ocean"),
    b = note("B", "## Mountains\nSnow"),
    c = note("Private", "classified"),
    d = note("Deleted", "tombstone");
  d.trash = true;
  v.notes = [a, b, c, d];
  const mock = vi.fn(async () =>
    Response.json({
      embeddings: [
        [1, 0],
        [1, 0],
        [0, 1],
      ],
    }),
  );
  vi.stubGlobal("fetch", mock);
  const result = await retrieve(v, [a.id, b.id, d.id], "sea", "local", signal);
  expect(result[0].id).toBe(a.id);
  expect(result[0].heading).toBe("Water");
  expect(JSON.stringify(mock.mock.calls) + prompt("sea", result)).not.toMatch(
    /classified|tombstone/,
  );
  expect(result.every((r) => r.vault === v.id)).toBe(true);
});
it.each([
  "OpenAI",
  "Anthropic",
  "Gemini",
  "Compatible",
  "Ollama",
] as Provider[])("streams %s text", async (provider) => {
  const text = JSON.stringify({
    message: provider === "Ollama" ? { content: "text" } : undefined,
    choices: ["OpenAI", "Compatible"].includes(provider)
      ? [{ delta: { content: "text" } }]
      : undefined,
    delta: provider === "Anthropic" ? { text: "text" } : undefined,
    candidates:
      provider === "Gemini"
        ? [{ content: { parts: [{ text: "text" }] } }]
        : undefined,
  });
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response((provider === "Ollama" ? "" : "data: ") + text + "\n"),
  );
  const result = [];
  for await (const token of stream(
    { provider, model: "test", endpoint: "https://example.org", key: "" },
    "test",
    signal,
  ))
    result.push(token);
  expect(result).toEqual(["text"]);
});

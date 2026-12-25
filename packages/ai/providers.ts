import { z } from "zod";
export const endpoints = {
  Ollama: "http://localhost:11434",
  OpenAI: "https://api.openai.com/v1",
  Anthropic: "https://api.anthropic.com/v1",
  Gemini: "https://generativelanguage.googleapis.com/v1beta",
  Compatible: "",
};
export type Provider = keyof typeof endpoints;
export type Config = {
  provider: Provider;
  model: string;
  key: string;
  endpoint: string;
};
function base(c: Config) {
  const url = new URL(
    c.provider === "Compatible" ? c.endpoint : endpoints[c.provider],
  );
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(url.hostname)
    )
  )
    throw Error("Choose HTTPS or a local server");
  if (url.username || url.password || url.search || url.hash)
    throw Error("Use a base URL without credentials or query parameters");
  return url.href.replace(/\/$/, "");
}
async function send(
  url: string,
  payload: unknown,
  headers: Record<string, string>,
  signal: AbortSignal,
) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    signal,
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    body: JSON.stringify(payload),
  });
  if (!res.ok)
    throw Error(
      res.status === 401 || res.status === 403
        ? "Provider rejected credentials"
        : res.status === 429
          ? "Rate limited. Try again later."
          : "Provider returned HTTP " + res.status,
    );
  return res;
}
export async function* stream(c: Config, prompt: string, signal: AbortSignal) {
  const { provider: p, model, key } = c;
  const messages = [{ role: "user", content: prompt }];
  let path = "/chat/completions",
    body: unknown = { model, messages, stream: true },
    headers: Record<string, string> = {};
  if (p === "Ollama") path = "/api/chat";
  else if (p === "Gemini") {
    path =
      "/models/" + encodeURIComponent(model) + ":streamGenerateContent?alt=sse";
    headers["x-goog-api-key"] = key;
    body = { contents: [{ parts: [{ text: prompt }] }] };
  } else if (p === "Anthropic") {
    path = "/messages";
    headers = {
      "anthropic-version": "2023-06-01",
      "x-api-key": key,
      "anthropic-dangerous-direct-browser-access": "true",
    };
    body = { model, messages, max_tokens: 2048, stream: true };
  } else if (key) headers.Authorization = "Bearer " + key;
  const res = await send(base(c) + path, body, headers, signal);
  if (!res.body) throw Error("Provider returned no stream");
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "",
    received = false;
  try {
    while (true) {
      const { done, value } = await reader.read();
      buf += value ?? "";
      const lines = buf.split(/\r?\n/);
      buf = done ? "" : lines.pop()!;
      for (const l of lines) {
        if (!l.trim() || (p !== "Ollama" && !l.startsWith("data:"))) continue;
        const payload = l.replace(/^data:\s*/, "").trim();
        if (!payload || payload === "[DONE]") continue;
        const obj = JSON.parse(payload);
        if (obj.error) throw Error("Provider reported a generation error");
        const text =
          obj.message?.content ??
          obj.choices?.[0]?.delta?.content ??
          obj.delta?.text ??
          obj.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === "string" && text) {
          received = true;
          yield text;
        }
      }
      if (done) break;
    }
  } finally {
    await reader.cancel();
  }
  if (!received)
    throw Error("No response text. Check model and provider settings.");
}
export async function embed(
  input: string[],
  model: string,
  signal: AbortSignal,
) {
  const response = await send(
    endpoints.Ollama + "/api/embed",
    { model, input },
    {},
    signal,
  );
  const result = z
    .object({
      embeddings: z.array(z.array(z.number()).min(1)).length(input.length),
    })
    .parse(await response.json());
  return result.embeddings;
}

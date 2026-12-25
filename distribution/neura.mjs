#!/usr/bin/env node
import { createServer } from "node:http";
import { readFileSync, readdirSync, createReadStream, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, extname } from "node:path";
import { spawn } from "node:child_process";
const args = process.argv.slice(2);
if (args.includes("--help")) {
  console.log("neura [--port 4173] [--no-open]");
  process.exit(0);
}
if (args.includes("--version")) {
  console.log(
    JSON.parse(readFileSync(new URL("package.json", import.meta.url))).version,
  );
  process.exit(0);
}
const port = Number(
  args.includes("--port") ? args[args.indexOf("--port") + 1] : 4173,
);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("Choose a port from 1 to 65535.");
  process.exit(1);
}
const host = "127.0.0.1",
  address = host + ":" + port,
  url = "http://" + address + "/";
const root = fileURLToPath(new URL("./dist/", import.meta.url));
const files = new Set(
  readdirSync(root, { recursive: true }).map((p) => p.replaceAll("\\", "/")),
);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".png": "image/png",
  ".json": "application/json",
};
const server = createServer((req, res) => {
  if (req.headers.host !== address || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(403).end();
    return;
  }
  let name;
  try {
    name = decodeURIComponent(req.url.split("?")[0].slice(1)) || "index.html";
  } catch {
    res.writeHead(400).end();
    return;
  }
  const path = join(root, name);
  if (
    !files.has(name) ||
    !statSync(path, { throwIfNoEntry: false })?.isFile()
  ) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type": mime[extname(name)] || "application/octet-stream",
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
  });
  if (req.method === "HEAD") res.end();
  else
    createReadStream(path)
      .on("error", () => res.destroy())
      .pipe(res);
});
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? "Port in use. Stop the existing server or use --port with a different number."
      : e.message,
  );
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log("NEURA " + url + "  •  Ctrl+C to stop");
  if (args.includes("--no-open")) return;
  const [cmd, ...params] =
    process.platform === "win32"
      ? ["rundll32.exe", "url.dll,FileProtocolHandler", url]
      : [process.platform === "darwin" ? "open" : "xdg-open", url];
  spawn(cmd, params, { detached: true, stdio: "ignore", windowsHide: true })
    .on("error", () => console.log("Open " + url))
    .unref();
});

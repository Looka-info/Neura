import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  root: "apps/web",
  plugins: [
    react(),
    tailwind(),
    {
      name: "neura-offline",
      apply: "build",
      writeBundle() {
        const root = "apps/web/dist/";
        if (process.env.NEURA_PAGES === "1") {
          writeFileSync(
            root + "app.webmanifest",
            readFileSync(root + "app.webmanifest", "utf8").replace(
              '"start_url":"./"',
              '"start_url":"./app.html"',
            ),
          );
          writeFileSync(root + "app.html", readFileSync(root + "index.html"));
          writeFileSync(
            root + "index.html",
            readFileSync("apps/web/landing.html"),
          );
          writeFileSync(
            root + "landing.woff2",
            readFileSync(
              "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
            ),
          );
        }
        const assets = readdirSync(root, {
          recursive: true,
          withFileTypes: true,
        })
          .filter((x) => x.isFile())
          .map(
            (x) =>
              x.parentPath.replaceAll("\\", "/").replace(/\/$/, "") +
              "/" +
              x.name,
          )
          .map((p) => p.slice(root.length))
          .filter((p) => p !== "sw.js");
        const hash = createHash("sha256");
        for (const p of assets) hash.update(readFileSync(root + p));
        writeFileSync(
          root + "sw.js",
          `const base=new URL(self.registration.scope).pathname,prefix='neura-static-'+base+'-',key=prefix+'${hash.digest("hex").slice(0, 16)}',files=${JSON.stringify(assets)}.map(a=>base+a)
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k);await self.clients.claim()})()))
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin)return
const path=u.pathname===base?base+'index.html':u.pathname
if(files.includes(path))e.respondWith(caches.open(key).then(async c=>(await c.match(path))||fetch(e.request)))})
`,
        );
      },
    },
  ],
  server: { port: 5173, strictPort: true },
});

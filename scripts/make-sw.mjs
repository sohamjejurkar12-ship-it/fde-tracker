// Run after `vite build`: writes the offline service worker into dist/public.
import { readdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";

const root = "dist/public";
rmSync(join(root, "__manus__"), { recursive: true, force: true });
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]));
const files = walk(root).filter((f) => !f.endsWith("sw.js") && !f.endsWith(".gitkeep"));
const hash = createHash("sha256");
files.forEach((f) => hash.update(f).update(readFileSync(f)));
const urls = files.map((f) => "/" + relative(root, f).split(sep).join("/"));

writeFileSync(join(root, "sw.js"), `const CACHE = "fde-${hash.digest("hex").slice(0, 12)}";
const FILES = ${JSON.stringify(urls)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("fde-") && k !== CACHE && k !== "fde-fonts").map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (new URL(req.url).pathname.startsWith("/__/")) return;
  const url = new URL(req.url);
  if (url.hostname.startsWith("fonts.g")) {
    e.respondWith(caches.open("fde-fonts").then(async (c) => (await c.match(req)) || fetch(req).then((r) => { c.put(req, r.clone()); return r; })));
  } else if (url.origin === location.origin) {
    const key = req.mode === "navigate" ? "/index.html" : req;
    e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(key, { ignoreSearch: true, ignoreVary: true })) || fetch(req)));
  }
});
`);

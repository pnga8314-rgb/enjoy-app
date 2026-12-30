// Giữ một bản trong máy để mở được khi mất mạng. Có mạng thì luôn lấy bản mới trước.
const BOX = "enjoy-1", FILES = ["./", "enjoy.bin", "manifest.webmanifest", "icon-180.png", "icon-512.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), root = new URL("./", self.registration.scope);
  if (e.request.method !== "GET" || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  const name = u.pathname.slice(root.pathname.length) || "./", key = name === "index.html" ? "./" : name;
  if (!FILES.includes(key)) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), old = await box.match(key);
    const net = fetch(e.request, { cache: "no-cache" }).then(async r => { if (r.ok) await box.put(key, r.clone()); return r; });
    if (!old) return net;
    net.catch(() => {});
    return Promise.race([net.then(r => r.ok ? r : old, () => old), new Promise(ok => setTimeout(() => ok(old), 6000))]);
  })());
});

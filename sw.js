const CACHE = "sparkchat-v2";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin || new URL(e.request.url).pathname.startsWith("/api/")) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        if (res.ok) e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)));
        return res;
      })
      .catch(async () => (await caches.match(e.request)) ?? Response.error()),
  );
});

self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data.json(); } catch {}
  e.waitUntil((async () => {
    // Stay quiet if the chat is already on screen. iOS insists every push shows something.
    const apple = /iPhone|iPad|Macintosh/.test(self.navigator.userAgent);
    const open = await self.clients.matchAll({ type: "window" });
    if (!apple && !data.test && open.some((c) => c.visibilityState === "visible")) return;
    await self.registration.showNotification(data.title || "SparkChat", {
      body: data.body || "Something sparkly is waiting ✨", icon: "/icon-192.png", badge: "/icon-192.png",
      tag: data.tag, renotify: Boolean(data.tag), vibrate: [80, 50, 120], data: { url: data.url || "/chat" },
    });
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "/chat", location.origin).href;
  e.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const same = open.find((c) => c.url === url);
    return same ? same.focus() : self.clients.openWindow(url);
  })());
});

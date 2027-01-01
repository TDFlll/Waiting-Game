const SW_VERSION = "2027.01.01-common-navigation-2";
const CACHE_PREFIX = "waiting-game-assets-";
const TEMP_PREFIX = "waiting-game-temp-";
const ACTIVE_CACHE = CACHE_PREFIX + SW_VERSION;
const SCOPE = self.registration.scope;
const CORE_URLS = [
  "./", "index.html", "offline.html", "offline-manager.js",
  "offline-manifest.json", "manifest.webmanifest", "icons/icon.svg",
  "icons/maskable.svg", "assets/lolo-takuen-banner.png",
  "icons/apple-touch-icon.png", "icons/icon-192.png", "icons/icon-512.png"
];
let queue = Promise.resolve();

function normalizeRequestUrl(input) {
  const url = new URL(typeof input === "string" ? input : input.url, SCOPE);
  url.hash = "";
  return url.href;
}
function inScope(input) {
  const url = new URL(normalizeRequestUrl(input));
  const scope = new URL(SCOPE);
  return url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
}
function valid(response) { return !!response && response.ok; }
async function cachedResponse(request) {
  const key = normalizeRequestUrl(request);
  if (!inScope(key)) return undefined;
  const active = await caches.open(ACTIVE_CACHE);
  const hit = await active.match(key);
  if (valid(hit)) return hit;
  // If migration was interrupted (e.g. quota exhausted), retain newest legacy fallback.
  const keys = (await caches.keys()).filter(k => k.startsWith(CACHE_PREFIX) && k !== ACTIVE_CACHE).reverse();
  for (const name of keys) {
    const cached = await (await caches.open(name)).match(key);
    if (valid(cached)) return cached;
  }
}
async function currentAllowed(cache) {
  const res = await cache.match(normalizeRequestUrl("offline-manifest.json"));
  if (!valid(res)) throw new Error("Offline manifest unavailable");
  const m = await res.json();
  if (!Array.isArray(m.items)) throw new Error("Invalid offline manifest");
  return new Set(CORE_URLS.concat(m.core || [], m.items.flatMap(i => [i.url, ...(i.files || [])])).map(normalizeRequestUrl).filter(inScope));
}
async function migrateLegacyCaches() {
  const active = await caches.open(ACTIVE_CACHE);
  const allowed = await currentAllowed(active);
  const oldNames = (await caches.keys()).filter(k => k.startsWith(CACHE_PREFIX) && k !== ACTIVE_CACHE).reverse();
  for (const name of oldNames) {
    const old = await caches.open(name);
    const requests = await old.keys();
    // Never delete a cache containing another site's paths.
    const owned = requests.every(inScope);
    try {
      for (const request of requests) {
        const key = normalizeRequestUrl(request);
        if (!allowed.has(key) || valid(await active.match(key))) continue;
        const response = await old.match(request);
        if (valid(response)) await active.put(key, response.clone());
      }
      if (owned) await caches.delete(name);
    } catch (error) {
      // Old saved games remain available if migration fails. Do not discard them.
      console.warn("Offline cache migration deferred", name, error);
      // Do not migrate any older cache ahead of a newer one that failed to copy.
      break;
    }
  }
}
function tell(client, data) { if (client) client.postMessage(data); }
async function cacheAllAtomically(urls, client, requestId) {
  const unique = [...new Set(urls.map(normalizeRequestUrl))];
  const active = await caches.open(ACTIVE_CACHE);
  const allowed = await currentAllowed(active);
  if (unique.some(url => !allowed.has(url))) {
    // A newer manifest may have been fetched since worker installation; refresh it first.
    const latest = await fetch(normalizeRequestUrl("offline-manifest.json"), {cache:"no-store",credentials:"same-origin"});
    if (!valid(latest)) throw new Error("オフライン情報の取得に失敗しました");
    await active.put(normalizeRequestUrl("offline-manifest.json"), latest.clone());
    const refreshed = await currentAllowed(active);
    if (unique.some(url => !refreshed.has(url))) throw new Error("保存対象にないURLです");
  }
  const tempName = TEMP_PREFIX + SW_VERSION + "-" + requestId;
  const fresh = await caches.open(tempName);
  let done = 0;
  try {
    for (const url of unique) {
      const response = await fetch(url, {cache:"reload",credentials:"same-origin"});
      if (!valid(response)) throw new Error(new URL(url).pathname + " " + response.status);
      await fresh.put(url, response.clone());
      tell(client, {type:"CACHE_PROGRESS",requestId,done:++done,total:unique.length,url});
    }
    for (const url of unique) {
      const response = await fresh.match(url);
      if (!valid(response)) throw new Error(new URL(url).pathname + " missing");
      await active.put(url, response);
    }
    return {done,total:unique.length};
  } finally { await caches.delete(tempName); }
}
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(ACTIVE_CACHE);
    await cache.addAll(CORE_URLS.map(url => new Request(normalizeRequestUrl(url), {cache:"reload"})));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    try { await migrateLegacyCaches(); } catch(error) { console.warn("Offline migration deferred",error); }
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  const data = event.data || {};
  if (data.type === "CACHE_URLS" && Array.isArray(data.urls) && /^[a-zA-Z0-9-]+$/.test(data.requestId || "")) {
    const client = event.source;
    const job = queue.then(async () => {
      try {
        const result = await cacheAllAtomically(data.urls, client, data.requestId);
        tell(client, {type:"CACHE_DONE",requestId:data.requestId,...result});
      } catch(error) {
        tell(client, {type:"CACHE_ERROR",requestId:data.requestId,message:String(error.message || error)});
      }
    });
    queue = job.catch(() => {});
    event.waitUntil(job);
  }
  if (data.type === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !inScope(request.url)) return;
  const url = new URL(request.url);
  const isManifest = url.pathname.endsWith("/offline-manifest.json");
  const key = isManifest ? normalizeRequestUrl("offline-manifest.json") : normalizeRequestUrl(request);
  event.respondWith((async () => {
    // Always prefer a fresh network response; only successful responses enter the cache.
    try {
      const response = await fetch(request, {cache:"no-store"});
      if (valid(response)) {
        try { await (await caches.open(ACTIVE_CACHE)).put(key, response.clone()); } catch(e) { /* storage quota must not block online play */ }
        return response;
      }
      const old = await cachedResponse(key);
      return old || response;
    } catch(error) {
      const old = await cachedResponse(key);
      if (old) return old;
      if (request.mode === "navigate") return (await cachedResponse("offline.html")) || Response.error();
      return Response.error();
    }
  })());
});

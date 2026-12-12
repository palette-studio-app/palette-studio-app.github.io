/* Palette Studio service worker — offline shell and tool pages. */
const VERSION = "palette-studio-2026-12-12T20:18:35.615Z";
const ASSETS = [
  "/",
  "/tools/",
  "/library/",
  "/404.html",
  "/styles/tokens.css",
  "/styles/site.css",
  "/styles/tools.css",
  "/styles/editorial.css",
  "/color.js",
  "/palette.js",
  "/js/data.js",
  "/js/studio-core.js",
  "/js/shell.mjs",
  "/js/tool-meta.mjs",
  "/js/tool-page.mjs",
  "/js/home.mjs",
  "/js/tools-index.mjs",
  "/js/library.mjs",
  "/js/pwa.js",
  "/js/db.mjs",
  "/js/tools/common.mjs",
  "/js/tools/palette.mjs",
  "/js/tools/color.mjs",
  "/js/tools/gradient.mjs",
  "/js/tools/image.mjs",
  "/js/tools/a11y.mjs",
  "/js/tools/design.mjs",
  "/js/color-name-data.mjs",
  "/favicon.svg",
  "/site.webmanifest",
  "/og-image.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/tools/color-palette-generator/",
  "/tools/explore-palettes/",
  "/tools/ai-palette-generator/",
  "/tools/color-harmony/",
  "/tools/palette-variations/",
  "/tools/random-color/",
  "/tools/text-palette/",
  "/tools/image-palette/",
  "/tools/color-picker/",
  "/tools/color-converter/",
  "/tools/shades-generator/",
  "/tools/tints-generator/",
  "/tools/tones-generator/",
  "/tools/color-mixer/",
  "/tools/color-names/",
  "/tools/color-meaning/",
  "/tools/similar-colors/",
  "/tools/color-wheel/",
  "/tools/gradient-generator/",
  "/tools/gradient-explorer/",
  "/tools/gradient-palette/",
  "/tools/mesh-gradient/",
  "/tools/random-gradient/",
  "/tools/image-color-picker/",
  "/tools/image-converter/",
  "/tools/photo-editor/",
  "/tools/svg-recolor/",
  "/tools/collage-maker/",
  "/tools/image-compressor/",
  "/tools/image-resizer/",
  "/tools/contrast-checker/",
  "/tools/color-blindness-simulator/",
  "/tools/palette-accessibility/",
  "/tools/accessible-color-generator/",
  "/tools/palette-visualizer/",
  "/tools/tailwind-colors/",
  "/tools/css-variables/",
  "/tools/design-tokens/",
  "/tools/fonts-explorer/",
  "/tools/font-pairing/"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.allSettled(ASSETS.map((url) => cache.add(new Request(url, { cache: "reload" }))))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;

  const networkFirst = request.mode === "navigate" || request.destination === "script" || request.destination === "style";
  if (networkFirst) {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const hit = await caches.match(request);
          if (hit) return hit;
          if (request.mode === "navigate") return (await caches.match("/")) || new Response("Offline", { status: 503 });
          return new Response("", { status: 504 });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) return hit;
      return fetch(request).then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

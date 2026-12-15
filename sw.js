/* Service worker da Tropa dos Manda Chuva — cache versionado.
   Para publicar uma versao nova, troque CACHE_NAME (ex.: tmc-v2). */
var CACHE_PREFIX = "tmc:" + self.registration.scope + ":v";
var CACHE_NAME = CACHE_PREFIX + "20";

var PRECACHE_URLS = [
  "./radar/", "./radar/index.html", "./radar/radar.css", "./radar/radar.js", "./radar/anton.ttf",
  "./radar/Manda-Chuva.svg", "./radar/ShareX.jpg", "./radar/TikTok.jpg", "./radar/Reels.jpg",
  "./",
  "./index.html",
  "./conteudo.html",
  "./ferramentas.html",
  "./videos.html",
  "./gerador.html",
  "./marca.html",
  "./central.html",
  "./ambient.js",
  "./jogo-responsavel.html",
  "./artigos/5-sinais-de-que-a-sua-tropa-e-das-boas.html",
  "./artigos/primeiro-emprego-7-habitos-que-fazem-diferenca.html",
  "./artigos/como-pedir-aumento-sem-travar.html",
  "./styles.css",
  "./app.js",
  "./conteudo.js",
  "./ferramentas.js",
  "./gerador.js",
  "./icon.svg",
  "./media/og-cover.jpg",
  "./brand/logo-mark.svg",
  "./brand/logo-horizontal-light.svg",
  "./brand/logo-horizontal-dark.svg",
  "./brand/logo-mark-mono.svg",
  "./manifest.webmanifest",
  "./bet.css",
  "./bet.js",
  "./vendor/three.module.min.js",
  "./tropa.html",
  "./assets/video/hero-poster.jpg",
  "./assets/games/provider-pgsoft.png",
  "./assets/games/provider-pragmatic-play.png",
  "./assets/games/rich-wilde-and-the-tome-of-dead.png",
  "./assets/games/myth-of-dead.png",
  "./assets/games/book-of-dead-go-collect.png",
  "./assets/games/fate-of-dead-blitzways.png",
  "./assets/games/fortune-tiger.webp",
  "./assets/games/mermaid-riches.webp",
  "./assets/games/mystic-potion.webp",
  "./assets/games/diner-delights.webp",
  "./hub.css",
  "./hub.js",
  "./fx3d.js",
  "./landing.html",
  "./landing.css",
  "./assets/img/gemini-casino-keyart.jpg",
  "./assets/bbb/bbb5-icon.png",
  "./assets/bbb/bbb5-logo.png",
  "./assets/games/gates-of-olympus.png",
  "./assets/games/sweet-bonanza.png",
  "./assets/games/sugar-rush.png",
  "./assets/games/big-bass-bonanza.png",
  "./assets/games/book-of-dead.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        return Promise.allSettled(
          PRECACHE_URLS.map(function (url) {
            return cache.add(url);
          })
        );
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys.map(function (key) {
            if (key !== CACHE_NAME && (key.startsWith(CACHE_PREFIX) || /^tmc-v[0-9]+$/.test(key))) return caches.delete(key);
            return undefined;
          })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET" || request.headers.has("range") || request.destination === "video") return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Não reativar um destino antigo a partir do cache offline.
  if (url.pathname === new URL("./config.js", self.registration.scope).pathname) {
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }

  event.respondWith(
    caches.match(request, { cacheName: CACHE_NAME, ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;

      return fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy);
            });
          }
          return response;
        })
        .catch(function () {
          if (request.mode === "navigate") {
            return caches.match("./index.html", { cacheName: CACHE_NAME });
          }
          return new Response("", { status: 504, statusText: "Offline" });
        });
    })
  );
});

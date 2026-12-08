/* ==========================================================
   TipQR
   Service Worker
   v2 — precache do app shell + runtime cache
========================================================== */

const VERSION = "tipqr-v14";

/* ==========================================================
   Permite que a página force esta versão a assumir o controle
   imediatamente, sem esperar todas as abas antigas fecharem
========================================================== */

self.addEventListener("message", event => {

    if (event.data === "SKIP_WAITING") {

        self.skipWaiting();

    }

});

const SHELL = [

    "./",
    "./index.html",
    "./manifest.json",

    "./css/core.css",
    "./css/theme.css",
    "./css/layout.css",
    "./css/animations.css",
    "./css/responsive.css",

    "./core/app.js",
    "./core/config.js",
    "./core/storage.js",
    "./core/events.js",
    "./core/helpers.js",
    "./core/animations.js",
    "./core/ui.js",
    "./core/router.js",

    "./assets/logo/logo.png",
    "./assets/logo/icon-192.png",
    "./assets/logo/icon-512.png",
    "./assets/logo/favicon.png",
    "./assets/images/avatar.png",
    "./assets/mascot/boas-vindas.png",
    "./assets/mascot/avaliar.png",
    "./assets/mascot/reconhecer.png",
    "./assets/mascot/pix.png",
    "./assets/mascot/obrigado.png",
    "./assets/mascot/dashboard.png"

];

/* ==========================================================
   Instalação — precache do essencial (não falha o SW inteiro
   se algum arquivo individual não puder ser buscado)
========================================================== */

self.addEventListener("install", event => {

    event.waitUntil(

        caches.open(VERSION).then(cache =>

            Promise.all(

                SHELL.map(url =>

                    cache.add(url).catch(error => {

                        console.warn("SW: falha ao pré-cachear", url, error);

                    })

                )

            )

        ).then(() => self.skipWaiting())

    );

});

/* ==========================================================
   Ativação — remove caches antigos
========================================================== */

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys().then(keys =>

            Promise.all(

                keys

                .filter(key => key !== VERSION)

                .map(key => caches.delete(key))

            )

        ).then(() => self.clients.claim())

    );

});

/* ==========================================================
   Fetch — network-first para navegação/HTML/JS (sempre pega
   a versão mais nova quando online), cache-first para o resto
   (CSS, imagens, fontes), com fallback offline em ambos os casos
========================================================== */

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") {
        return;
    }

    const url = new URL(request.url);

    if (url.origin !== location.origin) {
        return;
    }

    /* chamadas de API nunca passam pelo cache — sempre rede,
       sempre dado fresco (avaliações, perfil, etc) */

    if (url.pathname.startsWith("/api/")) {
        return;
    }

    const isCode =
        request.mode === "navigate" ||
        url.pathname.endsWith(".html") ||
        url.pathname.endsWith(".js");

    if (isCode) {

        event.respondWith(networkFirst(request));

    } else {

        event.respondWith(cacheFirst(request));

    }

});

async function networkFirst(request) {

    try {

        const response = await fetch(request);

        const cache = await caches.open(VERSION);

        cache.put(request, response.clone());

        return response;

    }

    catch (error) {

        const cached = await caches.match(request);

        return cached || caches.match("./index.html");

    }

}

async function cacheFirst(request) {

    const cached = await caches.match(request);

    if (cached) {
        return cached;
    }

    try {

        const response = await fetch(request);

        const cache = await caches.open(VERSION);

        cache.put(request, response.clone());

        return response;

    }

    catch (error) {

        return cached;

    }

}

/* ==========================================================
   TipQR
   Service Worker
   v3 — cache limpo sem query string, apenas respostas ok,
   stale-while-revalidate para CSS/imagens e pré-cache de telas.
========================================================== */

const VERSION = "tipqr-v16";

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

    "./services/cloud.service.js",
    "./services/pix.service.js",
    "./services/profile.service.js",
    "./services/rating.service.js",
    "./services/reputation.service.js",
    "./services/session.service.js",
    "./services/storage.service.js",
    "./services/tip.service.js",

    "./pages/splash/splash.html",
    "./pages/home/home.html",
    "./pages/rating/rating.html",
    "./pages/recognize/recognize.html",
    "./pages/pix/pix.html",
    "./pages/thanks/thanks.html",
    "./pages/dashboard/dashboard.html",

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

/* Normaliza a chave de cache sem query string (?timestamp) */

function cacheKeyFor(request) {

    const url = new URL(request.url);

    return `${url.origin}${url.pathname}`;

}

self.addEventListener("fetch", event => {

    const request = event.request;

    if (request.method !== "GET") {

        return;

    }

    const url = new URL(request.url);

    if (url.origin !== location.origin) {

        return;

    }

    if (url.pathname.startsWith("/api/")) {

        return;

    }

    const isCode =
        request.mode === "navigate" ||
        url.pathname.endsWith(".html") ||
        url.pathname.endsWith(".js");

    if (isCode) {

        event.respondWith(networkFirst(request));

    }

    else {

        event.respondWith(staleWhileRevalidate(request));

    }

});

async function networkFirst(request) {

    const key = cacheKeyFor(request);

    try {

        const response = await fetch(request);

        if (response && response.ok) {

            const cache = await caches.open(VERSION);

            cache.put(key, response.clone());

        }

        return response;

    }

    catch (error) {

        const cached = await caches.match(key);

        return cached || caches.match("./index.html");

    }

}

async function staleWhileRevalidate(request) {

    const key = cacheKeyFor(request);

    const cache = await caches.open(VERSION);

    const cached = await cache.match(key);

    const fetchPromise = fetch(request)

        .then(response => {

            if (response && response.ok) {

                cache.put(key, response.clone());

            }

            return response;

        })

        .catch(() => cached);

    return cached || fetchPromise;

}

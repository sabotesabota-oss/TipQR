/* ==========================================================
   TipQR
   app.js
   Inicialização da Aplicação
========================================================== */

/* ==========================================================
   Core
========================================================== */

import "./config.js";
import "./storage.js";
import "./events.js";
import "./helpers.js";
import "./animations.js";
import "./ui.js";
import "./router.js";
import CloudService from "../services/cloud.service.js";

/* ==========================================================
   Inicialização
========================================================== */

window.addEventListener("DOMContentLoaded", init);

/* ==========================================================
   App
========================================================== */

async function init() {

    console.clear();

    console.log(
        `%c${TipQR.Config.APP.NAME} v${TipQR.Config.APP.VERSION}`,
        "color:#00C853;font-size:14px;font-weight:bold;"
    );

    console.log("Inicializando aplicação...");

    await registerServiceWorker();

    await TipQR.Router.init();

    CloudService.flushOutbox();

    console.log("Aplicação iniciada.");

}

/* ==========================================================
   Service Worker
========================================================== */

const FLOW_PAGES_NO_RELOAD = new Set(["rating", "recognize", "pix"]);

async function registerServiceWorker() {

    if (window.TipQR?.Config?.NETWORK?.IS_NATIVE) {

        console.log("Ambiente APK detectado: Service Worker desativado.");

        return;

    }

    if (!("serviceWorker" in navigator)) {

        console.warn("Service Worker não suportado.");

        return;

    }

    try {

        const registration = await navigator.serviceWorker.register(

            "./sw.js"

        );

        console.log("✔ Service Worker registrado.");

        if (registration.waiting) {

            registration.waiting.postMessage("SKIP_WAITING");

        }

        registration.addEventListener("updatefound", () => {

            const newWorker = registration.installing;

            if (!newWorker) return;

            newWorker.addEventListener("statechange", () => {

                if (

                    newWorker.state === "installed" &&
                    navigator.serviceWorker.controller

                ) {

                    newWorker.postMessage("SKIP_WAITING");

                }

            });

        });

        /* Recarrega apenas se o usuário não estiver no meio de
           uma avaliação ou pagamento PIX */

        let refreshed = false;

        let pendingReload = false;

        navigator.serviceWorker.addEventListener(

            "controllerchange",

            () => {

                if (refreshed) return;

                if (FLOW_PAGES_NO_RELOAD.has(TipQR.Router.current)) {

                    pendingReload = true;

                    return;

                }

                refreshed = true;

                window.location.reload();

            }

        );

        window.addEventListener("tipqr:route-changed", () => {

            if (pendingReload && !refreshed && !FLOW_PAGES_NO_RELOAD.has(TipQR.Router.current)) {

                refreshed = true;

                window.location.reload();

            }

        });

        setInterval(() => registration.update(), 60000);

    }

    catch (error) {

        console.error("Erro ao registrar Service Worker.", error);

    }

}

/* ==========================================================
   Eventos Globais
========================================================== */

window.addEventListener("online", () => {

    console.log("Conectado à internet.");

    CloudService.flushOutbox();

});

window.addEventListener("offline", () => {

    console.log("Modo Offline.");

});

/* ==========================================================
   Debug Global
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Debug = {

    info() {

        console.table({

            Aplicação: TipQR.Config.APP.NAME,

            Versão: TipQR.Config.APP.VERSION,

            Página: TipQR.Router.current

        });

    }

};

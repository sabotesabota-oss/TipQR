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

    console.log("Aplicação iniciada.");

}

/* ==========================================================
   Service Worker
========================================================== */

async function registerServiceWorker() {

    if (!("serviceWorker" in navigator)) {

        console.warn("Service Worker não suportado.");

        return;

    }

    try {

        const registration = await navigator.serviceWorker.register(

            "./sw.js"

        );

        console.log("✔ Service Worker registrado.");

        /* Verifica se já existe uma versão nova esperando */

        if (registration.waiting) {

            registration.waiting.postMessage("SKIP_WAITING");

        }

        /* Assim que uma nova versão for instalada, avisa ela
           pra assumir imediatamente (sem esperar todas as abas
           fecharem) */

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

        /* Recarrega automaticamente (uma única vez) quando o novo
           Service Worker assumir o controle, garantindo que o
           usuário nunca fique preso numa versão antiga em cache */

        let refreshed = false;

        navigator.serviceWorker.addEventListener(

            "controllerchange",

            () => {

                if (refreshed) return;

                refreshed = true;

                window.location.reload();

            }

        );

        /* Checa por atualizações periodicamente */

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
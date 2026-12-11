/* ==========================================================
   TipQR
   config.js
   Configurações Globais
========================================================== */

window.TipQR = window.TipQR || {};

/* Endereço do site no ar. É usado pelo APK (Capacitor) para chamar
   a API e para montar os links dos QR Codes. Se o site tiver domínio
   próprio, troque aqui (ou defina window.__TIPQR_SITE_URL__ antes
   deste arquivo carregar). */

const PRODUCTION_ORIGIN = (
    window.__TIPQR_SITE_URL__ ||
    "https://tipqrc.netlify.app"
).replace(/\/+$/, "");

const IS_NATIVE = Boolean(
    window.Capacitor?.isNativePlatform?.() ||
    window.location.protocol === "capacitor:" ||
    (window.location.hostname === "localhost" && window.location.port === "")
);

TipQR.Config = Object.freeze({

    /* ======================================================
       Aplicação
    ====================================================== */

    APP: {

        NAME: "TipQR",

        VERSION: "2.3.0",

        AUTHOR: "Nemesis",

        DESCRIPTION:
            "Avalie. Reconheça. Recompense."

    },

    /* ======================================================
       Rede & Desacoplamento (PWA vs APK Capacitor)
    ====================================================== */

    NETWORK: {

        IS_NATIVE,

        PRODUCTION_ORIGIN,

        API_BASE: IS_NATIVE ? `${PRODUCTION_ORIGIN}/api` : "/api",

        PUBLIC_BASE_URL: IS_NATIVE ? `${PRODUCTION_ORIGIN}/` : ""

    },

    /* ======================================================
       Marca
    ====================================================== */

    BRAND: {

        PRIMARY: "#00C853",

        GOLD: "#FFC107",

        BACKGROUND: "#0F1115",

        CARD: "#1F242D"

    },

    /* ======================================================
       Gorjetas
    ====================================================== */

    TIP: {

        ENABLED: true,

        MAX_VALUE: 3.00,

        VALUES: {

            1: 0.60,

            2: 1.20,

            3: 1.80,

            4: 2.40,

            5: 3.00

        }

    },

    /* ======================================================
       Avaliações
    ====================================================== */

    RATING: {

        MIN: 1,

        MAX: 5

    },

    /* ======================================================
       Animações
    ====================================================== */

    ANIMATION: {

        SPLASH: 1000,

        PAGE: 300,

        STAR: 250,

        SHEET: 350,

        TOAST: 2500

    },

    /* ======================================================
       Storage
    ====================================================== */

    STORAGE: {

        SETTINGS: "tipqr-settings",

        PROFILE: "tipqr-profile",

        HISTORY: "tipqr-history",

        STATS: "tipqr-stats"

    },

    /* ======================================================
       PIX
    ====================================================== */

    PIX: {

        KEY: "",

        NAME: "",

        CITY: ""

    }

});

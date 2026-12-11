/* ==========================================================
   TipQR
   helpers.js
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Helpers = {

    $(selector) {

        return document.querySelector(selector);

    },

    $$(selector) {

        return document.querySelectorAll(selector);

    },

    create(tag, className = "") {

        const element = document.createElement(tag);

        element.className = className;

        return element;

    },

    formatMoney(value) {

        return value.toLocaleString("pt-BR", {

            style: "currency",

            currency: "BRL"

        });

    },

    escapeHtml(str) {

        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

    },

    clampStars(n) {

        const num = Math.round(Number(n) || 0);

        return Math.min(5, Math.max(0, num));

    },

    uuid() {

        if (window.crypto && crypto.randomUUID) {

            return crypto.randomUUID();

        }

        return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

    },

    delay(ms) {

        return new Promise(resolve => {

            setTimeout(resolve, ms);

        });

    },

    vibrate(time = 30) {

        const haptics = window.Capacitor?.Plugins?.Haptics;

        if (haptics && typeof haptics.vibrate === "function") {

            const duration = Array.isArray(time) ? (time[0] || 60) : (Number(time) || 30);

            haptics.vibrate({ duration }).catch(() => {});

            return;

        }

        if ("vibrate" in navigator) {

            navigator.vibrate(time);

        }

    }

};

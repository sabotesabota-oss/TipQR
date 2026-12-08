/* ==========================================================
   TipQR
   storage.js (delegando com segurança para localStorage)
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Storage = {

    set(key, value) {

        try {

            localStorage.setItem(key, JSON.stringify(value));

            return true;

        }

        catch (error) {

            console.error("Storage set erro:", error);

            return false;

        }

    },

    get(key, defaultValue = null) {

        try {

            const value = localStorage.getItem(key);

            return value !== null ? JSON.parse(value) : defaultValue;

        }

        catch (error) {

            console.error("Storage get erro:", error);

            return defaultValue;

        }

    },

    remove(key) {

        try {

            localStorage.removeItem(key);

        }

        catch {}

    },

    clear() {

        try {

            localStorage.clear();

        }

        catch {}

    },

    has(key) {

        try {

            return localStorage.getItem(key) !== null;

        }

        catch {

            return false;

        }

    }

};

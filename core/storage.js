/* ==========================================================
   TipQR
   storage.js
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Storage = {

    /* Salvar */

    set(key, value) {

        try {

            localStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch (error) {

            console.error(error);

            return false;

        }

    },

    /* Ler */

    get(key, defaultValue = null) {

        try {

            const value = localStorage.getItem(key);

            return value
                ? JSON.parse(value)
                : defaultValue;

        } catch (error) {

            console.error(error);

            return defaultValue;

        }

    },

    /* Remover */

    remove(key) {

        localStorage.removeItem(key);

    },

    /* Limpar */

    clear() {

        localStorage.clear();

    },

    /* Verificar */

    has(key) {

        return localStorage.getItem(key) !== null;

    }

};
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

    delay(ms) {

        return new Promise(resolve => {

            setTimeout(resolve, ms);

        });

    },

    vibrate(time = 30) {

        if ("vibrate" in navigator) {

            navigator.vibrate(time);

        }

    }

};
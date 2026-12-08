/* ==========================================================
   TipQR
   events.js
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Events = {

    listeners: {},

    on(event, callback) {

        if (!this.listeners[event]) {

            this.listeners[event] = [];

        }

        this.listeners[event].push(callback);

    },

    emit(event, data = null) {

        if (!this.listeners[event])
            return;

        this.listeners[event].forEach(callback => {

            callback(data);

        });

    },

    off(event, callback) {

        if (!this.listeners[event])
            return;

        this.listeners[event] = this.listeners[event]

            .filter(item => item !== callback);

    },

    clear(event) {

        delete this.listeners[event];

    }

};
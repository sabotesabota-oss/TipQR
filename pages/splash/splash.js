/* ==========================================================
   TipQR
   Splash Screen
========================================================== */

import ProfileService from "../../services/profile.service.js";
import SessionService from "../../services/session.service.js";

const Splash = {

    timer: null,

    async init() {

        console.log("Splash iniciada.");

        const versionEl = document.getElementById("appVersion");

        if (versionEl) {

            versionEl.textContent = `v${TipQR.Config.APP.VERSION}`;

        }

        this.start();

    },

    start() {

        this.timer = setTimeout(() => {

            if (SessionService.isCustomer()) {

                TipQR.Router.go("home");

                return;

            }

            const profile = ProfileService.get();

            TipQR.Router.go(

                profile.completed ? "dashboard" : "register"

            );

        }, 1800);

    },

    destroy() {

        clearTimeout(this.timer);

    }

};

export default Splash;
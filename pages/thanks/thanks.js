/* ==========================================================
   TipQR
   Thanks
========================================================== */

import StorageService from "../../services/storage.service.js";

const Thanks = {

    timer: null,

    /* ======================================================
       Inicialização
    ====================================================== */

    init() {

        this.clearTemporaryData();

        this.timer = setTimeout(() => {

            TipQR.Router.go("home");

        }, 3000);

    },

    /* ======================================================
       Limpa dados temporários
    ====================================================== */

    clearTemporaryData() {

        StorageService.remove("tipqr_rating");

        StorageService.remove("tipqr_reward");

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        if (this.timer) {

            clearTimeout(this.timer);

            this.timer = null;

        }

    }

};

export default Thanks;
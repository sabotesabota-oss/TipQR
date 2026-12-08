/* ==========================================================
   TipQR
   Reconhecer Atendimento
========================================================== */

import StorageService from "../../services/storage.service.js";
import SessionService from "../../services/session.service.js";

const Recognize = {

    value: 0,

    stars: [],

    reward: null,

    button: null,

    rewards: {
        1: 1.00,
        2: 1.50,
        3: 2.00,
        4: 2.50,
        5: 3.00
    },

    /* ======================================================
       Inicialização
    ====================================================== */

    init() {

        const cached = SessionService.getCachedCourier();

        const courier = cached ? cached.profile : null;

        this.rewards = (courier && courier.rewards) || this.rewards;

        this.stars = document.querySelectorAll(".star");

        this.reward = document.getElementById("rewardValue");

        this.button = document.getElementById("continueRecognition");

        this.bindEvents();

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        this.stars.forEach(star => {

            star.addEventListener("click", () => {

                const value = Number(star.dataset.value);

                this.select(value);

            });

        });

        this.button.addEventListener("click", () => {

            this.continue();

        });

    },

    /* ======================================================
       Seleção
    ====================================================== */

    select(value) {

        this.value = value;

        this.stars.forEach(star => {

            const current = Number(star.dataset.value);

            star.classList.toggle("active", current <= value);

        });

        const amount = this.rewards[value]
            .toFixed(2)
            .replace(".", ",");

        this.reward.innerHTML = `

            <h3>Reconhecimento</h3>

            <strong>R$ ${amount}</strong>

        `;

        this.button.disabled = false;

    },

    /* ======================================================
       Continuar
    ====================================================== */

    continue() {

        StorageService.save("tipqr_reward", {

            stars: this.value,

            amount: this.rewards[this.value]

        });

        TipQR.Router.go("pix");

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        this.value = 0;

    }

};

export default Recognize;
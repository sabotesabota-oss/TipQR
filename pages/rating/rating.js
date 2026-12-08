
/* ==========================================================
   TipQR
   Rating
========================================================== */

import StorageService from "../../services/storage.service.js";

const Rating = {

    rating: null,

    starsContainer: null,

    message: null,

    btnSend: null,

    btnRecognize: null,

    /* ======================================================
       Inicialização
    ====================================================== */

    init() {

        this.starsContainer = document.getElementById("selected-stars");

        this.message = document.querySelector(".message");

        this.btnSend = document.getElementById("sendRating");

        this.btnRecognize = document.getElementById("recognizeService");

        this.loadRating();

        this.renderStars();

        this.renderMessage();

        this.bindEvents();

    },

    /* ======================================================
       Carrega a avaliação — ela já foi salva (local e na
       nuvem) assim que o cliente tocou na estrela, lá na
       tela anterior. Aqui é só exibição.
    ====================================================== */

    loadRating() {

        const data = StorageService.get("tipqr_rating");

        if (!data) {

            TipQR.Router.go("home");

            return;

        }

        this.rating = data;

    },

    /* ======================================================
       Renderiza estrelas
    ====================================================== */

    renderStars() {

        this.starsContainer.innerHTML = "";

        for (let i = 1; i <= 5; i++) {

            const star = document.createElement("span");

            star.textContent = i <= this.rating.stars ? "★" : "☆";

            this.starsContainer.appendChild(star);

        }

    },

    /* ======================================================
       Mensagem conforme avaliação
    ====================================================== */

    renderMessage() {

        let text = "";

        switch (this.rating.stars) {

            case 5:
                text = "Excelente atendimento!";
                break;

            case 4:
                text = "Muito bom atendimento!";
                break;

            case 3:
                text = "Bom atendimento!";
                break;

            case 2:
                text = "Obrigado pela sua avaliação.";
                break;

            default:
                text = "Sua opinião é importante.";
                break;

        }

        this.message.innerHTML = `
            <strong>${text}</strong>
            <br><br>
            Como deseja finalizar?
        `;

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        this.btnSend.addEventListener("click", () => {

            StorageService.remove("tipqr_rating");

            StorageService.remove("tipqr_pending_rating_date");

            TipQR.UI.showToast("✅ Avaliação enviada!");

            TipQR.Router.go("home");

        });

        this.btnRecognize.addEventListener("click", () => {

            TipQR.Router.go("recognize");

        });

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        this.rating = null;

    }

};

export default Rating;
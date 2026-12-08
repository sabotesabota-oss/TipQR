/* ==========================================================
   TipQR
   Summary
========================================================== */

import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const Summary = {

    profile: null,

    profileSummary: null,

    pixSummary: null,

    rewardSummary: null,

    init() {

        this.profile = ProfileService.get();

        this.profileSummary =
            document.getElementById("profileSummary");

        this.pixSummary =
            document.getElementById("pixSummary");

        this.rewardSummary =
            document.getElementById("rewardSummary");

        this.render();

        this.bindEvents();

    },

    /* ======================================================
       Renderização
    ====================================================== */

    render() {

        this.renderProfile();

        this.renderPix();

        this.renderRewards();

    },

    renderProfile() {

        this.profileSummary.innerHTML = `

            <div class="summary-item">

                <span class="summary-label">Nome</span>

                <span class="summary-value">

                    ${this.profile.name || "-"}

                </span>

            </div>

            <div class="summary-item">

                <span class="summary-label">Cidade</span>

                <span class="summary-value">

                    ${this.profile.city || "-"}

                </span>

            </div>

            <div class="summary-item">

                <span class="summary-label">Veículo</span>

                <span class="summary-value">

                    ${this.profile.vehicle || "-"}

                </span>

            </div>

        `;

    },

    renderPix() {

        const key = this.maskPixKey(
            this.profile.pixKey || ""
        );

        this.pixSummary.innerHTML = `

            <div class="summary-item">

                <span class="summary-label">

                    Tipo

                </span>

                <span class="summary-value">

                    ${this.profile.pixKeyType || "-"}

                </span>

            </div>

            <div class="summary-item">

                <span class="summary-label">

                    Chave

                </span>

                <span class="summary-value">

                    ${key}

                </span>

            </div>

        `;

    },

    renderRewards() {

        this.rewardSummary.innerHTML = "";

        const rewards = this.profile.rewards || {};

        for (let i = 5; i >= 1; i--) {

            this.rewardSummary.innerHTML += `

                <div class="summary-item">

                    <span>

                        ${"⭐".repeat(i)}

                    </span>

                    <span class="summary-value">

                        R$ ${(rewards[i] || 0)
                            .toFixed(2)
                            .replace(".", ",")}

                    </span>

                </div>

            `;

        }

    },

    /* ======================================================
       Máscara PIX
    ====================================================== */

    maskPixKey(key) {

        if (!key) return "-";

        if (key.length <= 6) {

            return key;

        }

        return key.substring(0, 3)

            + "••••••"

            + key.substring(key.length - 3);

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        document

            .getElementById("editProfile")

            .addEventListener("click", () => {

                TipQR.Router.go("register");

            });

        document

            .getElementById("editPix")

            .addEventListener("click", () => {

                TipQR.Router.go("pixsetup");

            });

        document

            .getElementById("editRewards")

            .addEventListener("click", () => {

                TipQR.Router.go("rewardsetup");

            });

        document

            .getElementById("backStep")

            .addEventListener("click", () => {

                TipQR.Router.go("rewardsetup");

            });

        document

            .getElementById("finishRegister")

            .addEventListener("click", () => {

                this.finish();

            });

    },

    /* ======================================================
       Finalizar Cadastro
    ====================================================== */

    finish() {

        this.profile.completed = true;

        ProfileService.save(this.profile);

        CloudService.saveCourier(this.profile);

        TipQR.Router.go("dashboard");

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        this.profile = null;

    }

};

export default Summary;

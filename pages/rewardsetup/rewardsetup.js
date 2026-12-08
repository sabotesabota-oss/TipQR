/* ==========================================================
   TipQR
   Reward Setup
========================================================== */

import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const RewardSetup = {

    profile: null,

    automatic: null,

    maxReward: null,

    rewardInputs: [],

    preview: null,

    status: null,

    nextButton: null,

    backButton: null,

    restoreButton: null,

    dirtyFields: null,

    editMode: false,

    init() {

        this.profile = ProfileService.get();

        this.editMode = this.profile.completed === true;

        this.dirtyFields = new Set();

        this.automatic = document.getElementById("automaticMode");

        this.maxReward = document.getElementById("maxReward");

        this.preview = document.getElementById("previewValues");

        this.status = document.getElementById("rewardStatus");

        this.nextButton = document.getElementById("nextStep");

        this.backButton = document.getElementById("backStep");

        this.restoreButton = document.getElementById("restoreAutomatic");

        this.rewardInputs = [

            document.getElementById("reward1"),

            document.getElementById("reward2"),

            document.getElementById("reward3"),

            document.getElementById("reward4"),

            document.getElementById("reward5")

        ];

        this.loadExisting();

        this.bindEvents();

        this.applyEditMode();

    },

    applyEditMode() {

        if (!this.editMode) return;

        const wizard = document.querySelector(".wizard");

        const wizardTitle = document.querySelector(".wizard-title");

        if (wizard) wizard.style.display = "none";

        if (wizardTitle) wizardTitle.textContent = "Editando recompensas";

        this.backButton.textContent = "Cancelar";

        this.nextButton.textContent = "Salvar alterações";

    },

    /* ======================================================
       Carrega os valores já cadastrados (se houver) em vez
       de sempre começar do zero
    ====================================================== */

    loadExisting() {

        const hasSaved = this.profile.rewardsConfigured === true;

        if (hasSaved) {

            const rewards = this.profile.rewards;

            this.maxReward.value = Number(rewards[5]).toFixed(2);

            this.rewardInputs.forEach((input, index) => {

                input.value = Number(rewards[index + 1] || 0).toFixed(2);

            });

            /* valores já cadastrados contam como manuais —
               só mudam se o entregador editar ou restaurar */

            this.automatic.checked = false;

            this.dirtyFields = new Set([0, 1, 2, 3, 4]);

            this.validate();

            return;

        }

        this.restoreAutomatic({ full: true });

    },

    bindEvents() {

        this.automatic.addEventListener("change", () => {

            if (this.automatic.checked) {

                this.dirtyFields.clear();

                this.restoreAutomatic({ full: true });

            }

        });

        this.maxReward.addEventListener("input", () => {

            if (this.automatic.checked) {

                this.restoreAutomatic();

            }

        });

        this.rewardInputs.forEach((input, index) => {

            input.addEventListener("input", () => {

                this.dirtyFields.add(index);

                this.automatic.checked = false;

                this.validate();

            });

        });

        this.restoreButton.addEventListener("click", () => {

            this.automatic.checked = true;

            this.dirtyFields.clear();

            this.restoreAutomatic({ full: true });

            TipQR.UI.showToast("↩️ Valores automáticos restaurados.");

        });

        this.backButton.addEventListener("click", () => {

            TipQR.Router.go(

                this.editMode ? "dashboard" : "pixsetup"

            );

        });

        this.nextButton.addEventListener("click", () => {

            this.save();

        });

    },

    /* ======================================================
       Regra crescente: cada estrela vale mais que a anterior,
       a 1ª estrela é sempre o menor valor. Recalcula a partir
       do valor máximo, mas preserva os campos que o
       entregador já editou manualmente ("mantendo o que já tem").
    ====================================================== */

    restoreAutomatic({ full = false } = {}) {

        const max = Number(this.maxReward.value) || 0;

        const values = [

            max * 0.20,

            max * 0.40,

            max * 0.60,

            max * 0.80,

            max

        ];

        this.rewardInputs.forEach((input, index) => {

            if (full || !this.dirtyFields.has(index)) {

                input.value = values[index].toFixed(2);

            }

        });

        this.validate();

    },

    validate() {

        const values = this.rewardInputs.map(input => Number(input.value));

        let valid = true;

        for (let i = 0; i < values.length - 1; i++) {

            if (values[i] >= values[i + 1]) {

                valid = false;

            }

        }

        if (valid) {

            this.status.textContent = "🟢 Valores válidos";

            this.status.className = "reward-status success";

        }

        else {

            this.status.textContent =
                "🔴 Cada estrela deve possuir valor maior que a anterior.";

            this.status.className = "reward-status error";

        }

        this.nextButton.disabled = !valid;

        this.renderPreview(values);

    },

    renderPreview(values) {

        this.preview.innerHTML = "";

        for (let i = 5; i >= 1; i--) {

            this.preview.innerHTML += `

                <div class="preview-row">

                    <span>${"⭐".repeat(i)}</span>

                    <strong>

                        R$ ${values[i - 1].toFixed(2).replace(".", ",")}

                    </strong>

                </div>

            `;

        }

    },

    save() {

        this.profile.rewards = {

            1: Number(this.rewardInputs[0].value),

            2: Number(this.rewardInputs[1].value),

            3: Number(this.rewardInputs[2].value),

            4: Number(this.rewardInputs[3].value),

            5: Number(this.rewardInputs[4].value)

        };

        this.profile.rewardsConfigured = true;

        ProfileService.save(this.profile);

        CloudService.saveCourier(this.profile);

        if (this.editMode) {

            TipQR.UI.showToast("✅ Recompensas atualizadas!");

            TipQR.Router.go("dashboard");

            return;

        }

        TipQR.Router.go("summary");

    },

    destroy() {

        this.profile = null;

    }

};

export default RewardSetup;
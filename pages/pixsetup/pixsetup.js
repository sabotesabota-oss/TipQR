/* ==========================================================
   TipQR
   PIX Setup
========================================================== */

import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const PixSetup = {

    profile: null,

    type: "",

    keyInput: null,

    status: null,

    nextButton: null,

    backButton: null,

    typeButtons: [],

    editMode: false,

    init() {

        this.profile = ProfileService.get();

        this.editMode = this.profile.completed === true;

        this.keyInput = document.getElementById("pixKey");

        this.status = document.getElementById("pixStatus");

        this.nextButton = document.getElementById("nextStep");

        this.backButton = document.getElementById("backStep");

        this.typeButtons = document.querySelectorAll(

            ".pix-types button"

        );

        this.applyEditMode();

        this.loadProfile();

        this.bindEvents();

        this.validate();

    },

    applyEditMode() {

        if (!this.editMode) return;

        const wizard = document.querySelector(".wizard");

        const wizardTitle = document.querySelector(".wizard-title");

        if (wizard) wizard.style.display = "none";

        if (wizardTitle) wizardTitle.textContent = "Editando chave PIX";

        this.backButton.textContent = "Cancelar";

        this.nextButton.textContent = "Salvar alterações";

        const automationLink = document.getElementById("automationLink");

        if (automationLink) {

            automationLink.hidden = false;

            automationLink.addEventListener("click", () => {

                TipQR.Router.go("automation");

            });

        }

    },

    loadProfile() {

        this.type = this.profile.pixKeyType || "";

        this.keyInput.value = this.profile.pixKey || "";

        this.typeButtons.forEach(button => {

            button.classList.toggle(

                "active",

                button.dataset.type === this.type

            );

        });

    },

    bindEvents() {

        this.typeButtons.forEach(button => {

            button.addEventListener("click", () => {

                this.typeButtons.forEach(btn => {

                    btn.classList.remove("active");

                });

                button.classList.add("active");

                this.type = button.dataset.type;

                this.keyInput.value = "";

                this.updatePlaceholder();

                this.validate();

            });

        });

        this.keyInput.addEventListener("input", () => {

            this.validate();

        });

        this.backButton.addEventListener("click", () => {

            TipQR.Router.go(

                this.editMode ? "dashboard" : "register"

            );

        });

        this.nextButton.addEventListener("click", () => {

            this.save();

        });

    },

    updatePlaceholder() {

        switch (this.type) {

            case "cpf":

                this.keyInput.placeholder =
                    "Digite apenas os números do CPF";

                break;

            case "phone":

                this.keyInput.placeholder =
                    "(11) 99999-9999";

                break;

            case "email":

                this.keyInput.placeholder =
                    "nome@email.com";

                break;

            case "random":

                this.keyInput.placeholder =
                    "Cole sua chave aleatória";

                break;

            default:

                this.keyInput.placeholder =
                    "Digite sua chave PIX";

        }

    },

    validate() {

        let valid = false;

        const value = this.keyInput.value.trim();

        switch (this.type) {

            case "cpf":

                valid = value.replace(/\D/g, "").length === 11;

                break;

            case "phone":

                valid = value.replace(/\D/g, "").length >= 10;

                break;

            case "email":

                valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

                break;

            case "random":

                valid = value.length >= 20;

                break;

        }

        this.status.classList.remove(

            "success",

            "error"

        );

        if (!this.type) {

            this.status.textContent =
                "Selecione um tipo de chave.";

        }

        else if (valid) {

            this.status.textContent =
                "🟢 Chave PIX válida";

            this.status.classList.add("success");

        }

        else {

            this.status.textContent =
                "🔴 Chave PIX inválida";

            this.status.classList.add("error");

        }

        this.nextButton.disabled = !valid;

    },

    save() {

        this.profile.pixKeyType = this.type;

        this.profile.pixKey =

            this.keyInput.value.trim();

        ProfileService.save(

            this.profile

        );

        CloudService.saveCourier(this.profile);

        if (this.editMode) {

            TipQR.UI.showToast("✅ Chave PIX atualizada!");

            TipQR.Router.go("dashboard");

            return;

        }

        TipQR.Router.go("rewardsetup");

    },

    destroy() {

        this.profile = null;

    }

};

export default PixSetup;
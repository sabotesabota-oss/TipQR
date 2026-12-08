/* ==========================================================
   TipQR
   Register
========================================================== */

import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const Register = {

    profile: null,

    vehicle: "",

    nameInput: null,

    cityInput: null,

    nextButton: null,

    vehicleButtons: [],

    choosePhoto: null,

    photoInput: null,

    photoPreview: null,

    editMode: false,

    /* ======================================================
       Inicialização
    ====================================================== */

    init() {

        this.profile = ProfileService.get();

        this.editMode = this.profile.completed === true;

        this.nameInput = document.getElementById("profileName");

        this.cityInput = document.getElementById("profileCity");

        this.nextButton = document.getElementById("nextStep");

        this.choosePhoto = document.getElementById("choosePhoto");

        this.photoInput = document.getElementById("photoInput");

        this.photoPreview = document.getElementById("photoPreview");

        this.vehicleButtons = document.querySelectorAll(

            ".vehicles button"

        );

        this.applyEditMode();

        this.loadProfile();

        this.bindEvents();

        this.validate();

    },

    /* ======================================================
       No modo edição (perfil já cadastrado), esta tela só
       altera os dados — não continua o assistente de cadastro
    ====================================================== */

    applyEditMode() {

        if (!this.editMode) return;

        const wizard = document.querySelector(".wizard");

        const wizardTitle = document.querySelector(".wizard-title");

        if (wizard) wizard.style.display = "none";

        if (wizardTitle) wizardTitle.textContent = "Editando perfil";

        this.nextButton.textContent = "Salvar alterações";

    },

    /* ======================================================
       Carregar Perfil
    ====================================================== */

    loadProfile() {

        this.nameInput.value = this.profile.name || "";

        this.cityInput.value = this.profile.city || "";

        this.vehicle = this.profile.vehicle || "";

        if (this.profile.photo) {

            this.renderPhoto(this.profile.photo);

        }

        this.vehicleButtons.forEach(button => {

            button.classList.toggle(

                "active",

                button.dataset.vehicle === this.vehicle

            );

        });

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        this.nameInput.addEventListener(

            "input",

            () => this.validate()

        );

        this.cityInput.addEventListener(

            "input",

            () => this.validate()

        );

        this.vehicleButtons.forEach(button => {

            button.addEventListener("click", () => {

                this.vehicleButtons.forEach(btn => {

                    btn.classList.remove("active");

                });

                button.classList.add("active");

                this.vehicle = button.dataset.vehicle;

                this.validate();

            });

        });

        this.choosePhoto.addEventListener("click", () => {

            this.photoInput.click();

        });

        this.photoInput.addEventListener("change", () => {

            const file = this.photoInput.files[0];

            if (file) {

                this.handlePhoto(file);

            }

        });

        this.nextButton.addEventListener("click", () => {

            this.save();

        });

    },

    /* ======================================================
       Foto de perfil
    ====================================================== */

    handlePhoto(file) {

        const reader = new FileReader();

        reader.onload = () => {

            const image = new Image();

            image.onload = () => {

                const dataUrl = this.resizePhoto(image);

                this.profile.photo = dataUrl;

                this.renderPhoto(dataUrl);

            };

            image.src = reader.result;

        };

        reader.readAsDataURL(file);

    },

    resizePhoto(image, size = 320) {

        const canvas = document.createElement("canvas");

        canvas.width = size;

        canvas.height = size;

        const ctx = canvas.getContext("2d");

        const scale = Math.max(

            size / image.width,

            size / image.height

        );

        const width = image.width * scale;

        const height = image.height * scale;

        ctx.drawImage(

            image,

            (size - width) / 2,

            (size - height) / 2,

            width,

            height

        );

        return canvas.toDataURL("image/jpeg", 0.85);

    },

    renderPhoto(dataUrl) {

        this.photoPreview.innerHTML = "";

        this.photoPreview.style.backgroundImage = `url(${dataUrl})`;

        this.photoPreview.style.backgroundSize = "cover";

        this.photoPreview.style.backgroundPosition = "center";

    },

    /* ======================================================
       Validação
    ====================================================== */

    validate() {

        const valid =

            this.nameInput.value.trim() !== "" &&

            this.cityInput.value.trim() !== "" &&

            this.vehicle !== "";

        this.nextButton.disabled = !valid;

    },

    /* ======================================================
       Salvar
    ====================================================== */

    save() {

        this.profile.name =

            this.nameInput.value.trim();

        this.profile.city =

            this.cityInput.value.trim();

        this.profile.vehicle =

            this.vehicle;

        ProfileService.save(

            this.profile

        );

        CloudService.saveCourier(this.profile);

        if (this.editMode) {

            TipQR.UI.showToast("✅ Perfil atualizado!");

            TipQR.Router.go("dashboard");

            return;

        }

        TipQR.Router.go("pixsetup");

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        this.profile = null;

    }

};

export default Register;
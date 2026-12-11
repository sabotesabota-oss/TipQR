/* ==========================================================
   TipQR
   Confirmação automática de PIX
========================================================== */

import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const Automation = {

    profile: null,

    init() {

        this.profile = ProfileService.get();

        this.toggle = document.getElementById("autoConfirmToggle");

        this.setupSection = document.getElementById("setupSection");

        this.urlInput = document.getElementById("webhookUrl");

        this.secretInput = document.getElementById("webhookSecret");

        this.testResult = document.getElementById("testResult");

        this.render();

        this.bindEvents();

    },

    /* ======================================================
       Renderização
    ====================================================== */

    render() {

        this.toggle.checked = !!this.profile.autoConfirmPix;

        this.setupSection.hidden = !this.profile.autoConfirmPix;

        if (this.profile.autoConfirmPix) {

            this.ensureSecret();

            this.fillFields();

        }

    },

    ensureSecret() {

        if (!this.profile.webhookSecret) {

            this.profile.webhookSecret = this.generateSecret();

            this.save();

        }

    },

    generateSecret() {

        if (window.crypto && crypto.randomUUID) {

            return crypto.randomUUID().replace(/-/g, "");

        }

        const bytes = new Uint8Array(16);

        crypto.getRandomValues(bytes);

        return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");

    },

    fillFields() {

        const params = new URLSearchParams({

            id: this.profile.publicId || this.profile.id,
            secret: this.profile.webhookSecret

        });

        const baseOrigin = (
            window.TipQR?.Config?.NETWORK?.PUBLIC_BASE_URL ||
            location.origin
        ).replace(/\/+$/, "");

        const url = `${baseOrigin}/api/pix-webhook?${params.toString()}`;

        this.urlInput.value = url;

        this.secretInput.value = this.profile.webhookSecret;

    },

    save() {

        ProfileService.save(this.profile);

        CloudService.saveCourier(this.profile);

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        document.querySelector(".back-button")

            .addEventListener("click", () => {

                TipQR.Router.go("dashboard");

            });

        this.toggle.addEventListener("change", () => {

            this.profile.autoConfirmPix = this.toggle.checked;

            this.save();

            this.render();

        });

        document.getElementById("copyUrl")

            .addEventListener("click", () => {

                this.copy(this.urlInput.value, "Link copiado!");

            });

        document.getElementById("copySecret")

            .addEventListener("click", () => {

                this.copy(this.secretInput.value, "Senha copiada!");

            });

        document.getElementById("regenerateSecret")

            .addEventListener("click", () => {

                const sure = confirm(

                    "Isso invalida a senha atual — você vai " +
                    "precisar atualizar no MacroDroid. Continuar?"

                );

                if (!sure) return;

                this.profile.webhookSecret = this.generateSecret();

                this.save();

                this.fillFields();

                TipQR.UI.showToast("🔑 Nova senha gerada!");

            });

        document.getElementById("testWebhook")

            .addEventListener("click", () => {

                this.runTest();

            });

    },

    copy(text, message) {

        navigator.clipboard.writeText(text)

            .then(() => TipQR.UI.showToast(`✅ ${message}`))

            .catch(() => TipQR.UI.showToast("Não foi possível copiar."));

    },

    /* ======================================================
       Testar conexão
    ====================================================== */

    async runTest() {

        this.testResult.textContent = "Testando...";

        this.testResult.className = "test-result";

        const result = await CloudService.testWebhook(

            this.profile.id,
            this.profile.webhookSecret

        );

        if (result && result.ok) {

            this.testResult.textContent =

                "✅ Conexão funcionando! Configure o MacroDroid " +
                "com os dados acima.";

            this.testResult.className = "test-result ok";

        }

        else {

            const info = CloudService.lastError;

            this.testResult.textContent =

                `⚠️ Não funcionou. ${info ? info.detail : "Verifique sua internet."}`;

            this.testResult.className = "test-result error";

        }

    },

    destroy() {}

};

export default Automation;

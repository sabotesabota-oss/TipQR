/* ==========================================================
   TipQR
   Restore Account
========================================================== */

import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const Restore = {

    init() {

        this.idInput = document.getElementById("restoreId");

        this.codeInput = document.getElementById("restoreCode");

        this.statusEl = document.getElementById("restoreStatus");

        this.submitBtn = document.getElementById("submitRestore");

        document.getElementById("backToRegister")

            .addEventListener("click", () => {

                TipQR.Router.go("register");

            });

        this.submitBtn.addEventListener("click", () => {

            this.submit();

        });

    },

    async submit() {

        const id = this.idInput.value.trim();

        const code = this.codeInput.value.trim().toUpperCase();

        if (!id || !code) {

            this.statusEl.textContent = "Preencha o código e a chave de recuperação.";

            this.statusEl.className = "restore-status error";

            return;

        }

        this.submitBtn.disabled = true;

        this.submitBtn.textContent = "Restaurando...";

        this.statusEl.textContent = "";

        const res = await CloudService.request("/courier-restore", {

            method: "POST",
            body: JSON.stringify({ id, recoveryCode: code })

        });

        this.submitBtn.disabled = false;

        this.submitBtn.textContent = "Restaurar";

        if (!res || !res.ok || !res.profile) {

            const detail = CloudService.lastError?.detail || "Verifique os dados e tente novamente.";

            this.statusEl.textContent = `⚠️ ${detail}`;

            this.statusEl.className = "restore-status error";

            return;

        }

        const restored = {

            ...res.profile,
            authToken: res.authToken,
            recoveryCode: code,
            completed: true

        };

        ProfileService.save(restored);

        TipQR.UI.showToast("✅ Conta restaurada!");

        TipQR.Router.go("dashboard");

    },

    destroy() {}

};

export default Restore;

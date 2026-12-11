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

    recoverySummary: null,

    init() {

        this.profile = ProfileService.get();

        this.profileSummary = document.getElementById("profileSummary");

        this.pixSummary = document.getElementById("pixSummary");

        this.rewardSummary = document.getElementById("rewardSummary");

        this.recoverySummary = document.getElementById("recoverySummary");

        this.render();

        this.bindEvents();

    },

    render() {

        this.renderProfile();

        this.renderPix();

        this.renderRewards();

        this.renderRecovery();

    },

    renderProfile() {

        const esc = TipQR.Helpers.escapeHtml;

        this.profileSummary.innerHTML = `

            <div class="summary-item">

                <span class="summary-label">Nome</span>

                <span class="summary-value">

                    ${esc(this.profile.name || "-")}

                </span>

            </div>

            <div class="summary-item">

                <span class="summary-label">Cidade</span>

                <span class="summary-value">

                    ${esc(this.profile.city || "-")}

                </span>

            </div>

            <div class="summary-item">

                <span class="summary-label">Veículo</span>

                <span class="summary-value">

                    ${esc(this.profile.vehicle || "-")}

                </span>

            </div>

        `;

    },

    renderPix() {

        const esc = TipQR.Helpers.escapeHtml;

        const key = this.maskPixKey(this.profile.pixKey || "");

        this.pixSummary.innerHTML = `

            <div class="summary-item">

                <span class="summary-label">Tipo</span>

                <span class="summary-value">

                    ${esc(this.profile.pixKeyType || "-")}

                </span>

            </div>

            <div class="summary-item">

                <span class="summary-label">Chave</span>

                <span class="summary-value">

                    ${esc(key)}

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

                    <span>${"⭐".repeat(i)}</span>

                    <span class="summary-value">

                        R$ ${(rewards[i] || 0).toFixed(2).replace(".", ",")}

                    </span>

                </div>

            `;

        }

    },

    renderRecovery() {

        if (!this.recoverySummary) return;

        const esc = TipQR.Helpers.escapeHtml;

        this.recoverySummary.innerHTML = `

            <div class="summary-item">

                <span class="summary-label">Seu código</span>

                <span class="summary-value">${esc(this.profile.publicId || this.profile.id || "-")}</span>

            </div>

            <div class="summary-item">

                <span class="summary-label">Chave secreta</span>

                <span class="summary-value">${esc(this.profile.recoveryCode || "-")}</span>

            </div>

        `;

    },

    maskPixKey(key) {

        if (!key) return "-";

        if (key.length <= 6) {

            return key;

        }

        return key.substring(0, 3) + "••••••" + key.substring(key.length - 3);

    },

    bindEvents() {

        document.getElementById("editProfile").addEventListener("click", () => {

            TipQR.Router.go("register");

        });

        document.getElementById("editPix").addEventListener("click", () => {

            TipQR.Router.go("pixsetup");

        });

        document.getElementById("editRewards").addEventListener("click", () => {

            TipQR.Router.go("rewardsetup");

        });

        document.getElementById("copyRecovery")?.addEventListener("click", async () => {

            const text = `TipQR ID: ${this.profile.publicId || this.profile.id} | Chave: ${this.profile.recoveryCode}`;

            try {

                await navigator.clipboard.writeText(text);

                TipQR.UI.showToast("🔑 Chave de recuperação copiada!");

            }

            catch {

                TipQR.UI.showToast(text);

            }

        });

        document.getElementById("backStep").addEventListener("click", () => {

            TipQR.Router.go("rewardsetup");

        });

        document.getElementById("finishRegister").addEventListener("click", () => {

            this.finish();

        });

        document.getElementById("deleteAccountBtn")?.addEventListener("click", () => {

            this.deleteAccount();

        });

    },

    finish() {

        this.profile.completed = true;

        ProfileService.save(this.profile);

        CloudService.saveCourier(this.profile);

        TipQR.Router.go("dashboard");

    },

    async deleteAccount() {

        const confirmed = confirm(

            "Tem certeza que deseja excluir permanentemente sua conta, " +
            "foto, histórico e chave PIX? Essa ação não pode ser desfeita."

        );

        if (!confirmed) return;

        const btn = document.getElementById("deleteAccountBtn");

        if (btn) btn.disabled = true;

        try {

            if (this.profile?.id && this.profile?.authToken) {

                const res = await CloudService.deleteCourier(

                    this.profile.id,
                    this.profile.authToken

                );

                const notFoundOnServer = CloudService.lastError?.status === 404;

                if ((!res || !res.ok) && !notFoundOnServer) {

                    TipQR.UI.showToast(
                        "Não foi possível excluir no servidor. Verifique sua conexão e tente novamente."
                    );

                    return;

                }

            }

            try {

                localStorage.removeItem("tipqr_profile");
                localStorage.removeItem("tipqr_outbox");
                localStorage.removeItem("tipqr_known_confirmed_tips");

            }

            catch {}

            ProfileService.reset();

            TipQR.UI.showToast("Conta excluída com sucesso.");

            TipQR.Router.go("register");

        }

        finally {

            if (btn) btn.disabled = false;

        }

    },

    destroy() {

        this.profile = null;

    }

};

export default Summary;

/* ==========================================================
   TipQR
   PIX
========================================================== */

import StorageService from "../../services/storage.service.js";
import SessionService from "../../services/session.service.js";
import PixService from "../../services/pix.service.js";
import TipService from "../../services/tip.service.js";
import RatingService from "../../services/rating.service.js";
import CloudService from "../../services/cloud.service.js";

const POLL_INTERVAL_MS = 3000;

const POLL_TIMEOUT_MS = 90 * 1000;

const Pix = {

    profile: null,

    reward: null,

    payload: "",

    autoMode: false,

    cloudTipDate: null,

    localTipDate: null,

    ratingDate: null,

    pollTimer: null,

    pollDeadline: 0,

    submitting: false,

    clientEventId: "",

    init() {

        const cached = SessionService.getCachedCourier();

        this.profile = (cached && cached.profile) || {};

        this.submitting = false;

        this.clientEventId = TipQR.Helpers.uuid();

        this.amount = document.getElementById("pixAmount");

        this.qrImage = document.getElementById("pixQr");

        this.pixCode = document.getElementById("pixCode");

        this.copyButton = document.getElementById("copyPix");

        this.manualConfirm = document.getElementById("manualConfirm");

        this.confirmButton = document.getElementById("confirmPix");

        this.confirmCheck = document.getElementById("confirmCheck");

        this.autoConfirm = document.getElementById("autoConfirm");

        this.markPaidButton = document.getElementById("markPaidButton");

        this.waitingState = document.getElementById("waitingState");

        this.manualFallback = document.getElementById("manualFallback");

        this.loadReward();

        this.bindEvents();

    },

    loadReward() {

        const data = StorageService.get("tipqr_reward");

        if (!data) {

            TipQR.Router.go("home");

            return;

        }

        if (!this.profile.pixKey) {

            TipQR.UI.showToast(
                "⚠️ Este entregador ainda não configurou a chave PIX."
            );

            TipQR.Router.go(

                SessionService.isCustomer() ? "home" : "pixsetup"

            );

            return;

        }

        this.reward = data;

        this.ratingDate = StorageService.get(

            "tipqr_pending_rating_date"

        );

        this.autoMode = !!this.profile.autoConfirmPix;

        this.amount.textContent =

            `R$ ${this.reward.amount.toFixed(2).replace(".", ",")}`;

        this.payload = PixService.build({

            key: this.profile.pixKey,

            keyType: this.profile.pixKeyType,

            name: this.profile.name,

            city: this.profile.city,

            amount: this.reward.amount,

            txid: `TIPQR${this.profile.id || ""}`

        });

        this.pixCode.value = this.payload;

        this.qrImage.src = PixService.qrImageUrl(this.payload, 300);

        this.qrImage.onerror = () => {

            this.qrImage.style.display = "none";

        };

        this.manualConfirm.hidden = this.autoMode;

        this.autoConfirm.hidden = !this.autoMode;

    },

    bindEvents() {

        this.copyButton.addEventListener("click", async () => {

            const code = this.pixCode.value;

            try {

                await navigator.clipboard.writeText(code);

                TipQR.UI.showToast("✅ Código PIX copiado!");

            }

            catch {

                try {

                    this.pixCode.focus();

                    this.pixCode.select();

                    const ok = document.execCommand("copy");

                    if (ok) {

                        TipQR.UI.showToast("✅ Código PIX copiado!");

                        return;

                    }

                }

                catch {}

                TipQR.UI.showToast(

                    "Segure no código acima para copiar manualmente."

                );

            }

        });

        this.confirmCheck.addEventListener("change", () => {

            this.confirmButton.disabled =

                !this.confirmCheck.checked || this.submitting;

        });

        this.confirmButton.addEventListener("click", () => {

            this.finishManual();

        });

        this.markPaidButton.addEventListener("click", () => {

            this.startWaiting();

        });

        this.manualFallback.addEventListener("click", () => {

            this.finishAuto();

        });

    },

    async finishManual() {

        if (this.submitting) return;

        this.submitting = true;

        this.confirmButton.disabled = true;

        this.confirmButton.textContent = "Enviando...";

        TipService.add(this.reward.stars, this.reward.amount);

        if (this.ratingDate) {

            RatingService.markTipped(this.ratingDate);

            StorageService.remove("tipqr_pending_rating_date");

        }

        if (this.profile.id) {

            await CloudService.submitTip(

                this.profile.id,
                this.reward.stars,
                this.reward.amount,
                this.ratingDate,
                false,
                this.clientEventId

            );

        }

        StorageService.remove("tipqr_reward");

        TipQR.Router.go("thanks");

    },

    async startWaiting() {

        if (this.submitting) return;

        this.submitting = true;

        this.markPaidButton.disabled = true;

        this.localTipDate = TipService.add(

            this.reward.stars,
            this.reward.amount,
            { pending: true, ratingDate: this.ratingDate }

        ).date;

        this.autoConfirm.hidden = true;

        this.waitingState.hidden = false;

        if (!this.profile.id) {

            this.manualFallback.hidden = false;

            return;

        }

        const result = await CloudService.submitTip(

            this.profile.id,
            this.reward.stars,
            this.reward.amount,
            this.ratingDate,
            true,
            this.clientEventId

        );

        this.cloudTipDate = result ? result.date : null;

        if (!this.cloudTipDate) {

            this.manualFallback.hidden = false;

            return;

        }

        this.pollDeadline = Date.now() + POLL_TIMEOUT_MS;

        this.poll();

    },

    async poll() {

        const status = await CloudService.checkPixStatus(

            this.profile.id,
            this.cloudTipDate

        );

        if (status && status.status === "confirmed") {

            this.finishAuto();

            return;

        }

        if (Date.now() >= this.pollDeadline) {

            this.manualFallback.hidden = false;

        }

        this.pollTimer = setTimeout(

            () => this.poll(),
            POLL_INTERVAL_MS

        );

    },

    finishAuto() {

        clearTimeout(this.pollTimer);

        if (this.localTipDate) {

            TipService.confirm(this.localTipDate);

        }

        if (this.ratingDate) {

            RatingService.markTipped(this.ratingDate);

            StorageService.remove("tipqr_pending_rating_date");

        }

        if (this.profile.id && this.cloudTipDate) {

            CloudService.confirmTipManually(

                this.profile.id,
                this.cloudTipDate,
                this.profile.authToken

            );

        }

        StorageService.remove("tipqr_reward");

        TipQR.Router.go("thanks");

    },

    destroy() {

        clearTimeout(this.pollTimer);

        this.profile = null;

        this.reward = null;

    }

};

export default Pix;

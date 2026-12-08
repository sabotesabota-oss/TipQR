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

const POLL_TIMEOUT_MS = 90 * 1000; // 90s até oferecer fallback manual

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

    /* ======================================================
       Inicialização
    ====================================================== */

    init() {

        const cached = SessionService.getCachedCourier();

        this.profile = (cached && cached.profile) || {};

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

    /* ======================================================
       Carrega reconhecimento e monta o PIX real
    ====================================================== */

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

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        this.copyButton.addEventListener("click", async () => {

            try {

                await navigator.clipboard.writeText(this.pixCode.value);

                TipQR.UI.showToast("✅ Código PIX copiado!");

            }

            catch {

                this.pixCode.select();

                TipQR.UI.showToast(
                    "Não foi possível copiar automaticamente."
                );

            }

        });

        this.confirmCheck.addEventListener("change", () => {

            this.confirmButton.disabled =

                !this.confirmCheck.checked;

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

    /* ======================================================
       Confirmação manual (autodeclarada) — entregador sem
       automação configurada
    ====================================================== */

    finishManual() {

        TipService.add(this.reward.stars, this.reward.amount);

        if (this.ratingDate) {

            RatingService.markTipped(this.ratingDate);

            StorageService.remove("tipqr_pending_rating_date");

        }

        if (this.profile.id) {

            CloudService.submitTip(

                this.profile.id,
                this.reward.stars,
                this.reward.amount,
                this.ratingDate

            );

        }

        StorageService.remove("tipqr_reward");

        TipQR.Router.go("thanks");

    },

    /* ======================================================
       "Já fiz o PIX" — cria o reconhecimento como pendente e
       começa a aguardar a confirmação automática
    ====================================================== */

    async startWaiting() {

        this.localTipDate = TipService.add(

            this.reward.stars,
            this.reward.amount,
            { pending: true, ratingDate: this.ratingDate }

        ).date;

        this.autoConfirm.hidden = true;

        this.waitingState.hidden = false;

        if (!this.profile.id) {

            /* sem nuvem, não tem como confirmar automaticamente —
               oferece o fallback manual na hora */

            this.manualFallback.hidden = false;

            return;

        }

        const result = await CloudService.submitTip(

            this.profile.id,
            this.reward.stars,
            this.reward.amount,
            this.ratingDate,
            true

        );

        this.cloudTipDate = result ? result.date : null;

        if (!this.cloudTipDate) {

            /* não conseguiu nem criar na nuvem — melhor não
               deixar a pessoa esperando pra sempre */

            this.manualFallback.hidden = false;

            return;

        }

        this.pollDeadline = Date.now() + POLL_TIMEOUT_MS;

        this.poll();

    },

    /* ======================================================
       Consulta periódica se o pagamento já foi confirmado
    ====================================================== */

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

    /* ======================================================
       Fecha o fluxo automático — seja pela confirmação real
       (webhook) ou pelo fallback manual
    ====================================================== */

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
                this.cloudTipDate

            );

        }

        StorageService.remove("tipqr_reward");

        TipQR.Router.go("thanks");

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        clearTimeout(this.pollTimer);

        this.profile = null;

        this.reward = null;

    }

};

export default Pix;

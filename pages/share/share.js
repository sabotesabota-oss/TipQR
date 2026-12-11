/* ==========================================================
   TipQR
   Share (com QR Code 100% local e offline)
========================================================== */

import ProfileService from "../../services/profile.service.js";
import SessionService from "../../services/session.service.js";
import CloudService from "../../services/cloud.service.js";
import QrService from "../../services/qr.service.js";
import NativeService from "../../services/native.service.js";

const Share = {

    profile: null,

    link: "",

    qrUrl: "",

    syncStatus: "checking",

    pingOk: false,

    async init() {

        this.profile = ProfileService.get();

        this.link = SessionService.buildCourierLink(this.profile);

        this.qrUrl = QrService.toSvgDataUrl(this.link);

        this.render();

        this.bindEvents();

        await this.syncAndVerify();

    },

    async syncAndVerify() {

        this.setSyncStatus("checking");

        if (!this.profile.id) {

            this.setSyncStatus("error");

            return;

        }

        const ping = await CloudService.ping();

        this.pingOk = !!(ping && ping.ok);

        const saved = await CloudService.saveCourier(this.profile);

        if (!saved) {

            this.setSyncStatus("error");

            return;

        }

        /* Atualiza o link/QR caso o servidor tenha emitido publicId */

        const newLink = SessionService.buildCourierLink(this.profile);

        if (newLink !== this.link) {

            this.link = newLink;

            this.qrUrl = QrService.toSvgDataUrl(this.link);

            this.render();

        }

        const check = await CloudService.getCourier(this.profile.id, this.profile.authToken);

        const ok = !!(check && check.profile && check.profile.id === this.profile.id);

        this.setSyncStatus(ok ? "ok" : "error");

    },

    setSyncStatus(status) {

        this.syncStatus = status;

        const el = document.getElementById("syncStatus");

        if (!el) return;

        if (status === "checking") {

            el.textContent = "☁️ Sincronizando com a nuvem...";

            el.className = "sync-status checking";

        }

        else if (status === "ok") {

            el.textContent = "✅ Sincronizado — pronto pra qualquer aparelho escanear.";

            el.className = "sync-status ok";

        }

        else {

            const info = CloudService.lastError;

            const detail = info

                ? ` (${info.status || "rede"}: ${info.detail || "sem detalhe"})`

                : "";

            const pingInfo = this.pingOk

                ? " Funções respondem, verifique autenticação ou conexão."

                : " Nem o teste simples de conexão respondeu.";

            el.textContent =

                "⚠️ Não sincronizou com a nuvem agora. Toque para tentar de novo." +
                detail + pingInfo;

            el.className = "sync-status error";

            el.onclick = () => this.syncAndVerify();

        }

    },

    render() {

        const image = document.getElementById("share-qr-image");

        image.src = this.qrUrl;

        image.alt = `QR Code de ${this.profile.name || "TipQR"}`;

        document.getElementById("share-name").textContent =

            this.profile.name || "Complete seu cadastro";

        document.getElementById("share-code").textContent =

            `TipQR #${this.profile.publicId || this.profile.id || "000000"}`;

        document.getElementById("share-hint").textContent =

            "Quem escanear este QR Code vai direto pra tela de " +
            "avaliação, com sua foto, nome, cidade e chave PIX " +
            "atualizados — a avaliação de qualquer aparelho volta " +
            "pro seu dashboard.";

    },

    bindEvents() {

        document.querySelector(".back-button")

            .addEventListener("click", () => {

                TipQR.Router.go("dashboard");

            });

        document.getElementById("btnShowQR")

            .addEventListener("click", () => {

                this.showFullscreen();

            });

        document.getElementById("btnShareQR")

            .addEventListener("click", () => {

                this.share();

            });

        document.getElementById("btnSaveQR")

            .addEventListener("click", () => {

                this.save();

            });

        document.getElementById("btnPrintQR")

            .addEventListener("click", () => {

                this.print();

            });

    },

    showFullscreen() {

        const safeName = TipQR.Helpers.escapeHtml(this.profile.name || "TipQR");

        TipQR.UI.showModal(`

            <div
                id="qrFullscreenOverlay"
                style="

                    position:fixed; inset:0;
                    background:rgba(0,0,0,.9);
                    display:flex; flex-direction:column;
                    align-items:center; justify-content:center;
                    gap:20px; padding:24px;
                    pointer-events:auto;
                    z-index:1000;

                ">

                <div style="

                    background:#fff; border-radius:20px;
                    padding:20px; max-width:320px; width:100%;

                    ">

                    <img
                        src="${this.qrUrl}"
                        alt="QR Code"
                        style="width:100%; display:block;">

                </div>

                <strong style="color:#fff;">
                    ${safeName}
                </strong>

                <span style="color:#aaa; font-size:.85rem;">
                    Toque em qualquer lugar para fechar
                </span>

            </div>

        `);

        const overlay = document.getElementById("qrFullscreenOverlay");

        if (overlay) {

            overlay.addEventListener("click", () => overlay.remove());

        }

    },

    async share() {

        const text =
            `Avalie meu atendimento no TipQR: ${this.link}`;

        const shared = await NativeService.share({

            title: "TipQR",
            text,
            url: this.link

        });

        if (shared) return;

        try {

            await navigator.clipboard.writeText(this.link);

            TipQR.UI.showToast("🔗 Link copiado!");

        }

        catch {

            TipQR.UI.showToast("Não foi possível copiar o link.");

        }

    },

    async save() {

        try {

            const pngUrl = QrService.toPngDataUrl(this.link, 720);

            await NativeService.savePngDataUrl(pngUrl, "tipqr-qrcode.png");

            TipQR.UI.showToast("🖼️ QR Code salvo!");

        }

        catch {

            TipQR.UI.showToast("Não foi possível salvar a imagem.");

        }

    },

    print() {

        if (NativeService.isNative()) {

            this.save();

            return;

        }

        const safeName = TipQR.Helpers.escapeHtml(this.profile.name || "TipQR");

        const safeId = TipQR.Helpers.escapeHtml(this.profile.publicId || this.profile.id || "000000");

        const win = window.open("", "_blank");

        if (!win) {

            TipQR.UI.showToast("Permita pop-ups para imprimir o QR Code.");

            return;

        }

        win.document.write(`

            <html>
                <head><title>TipQR</title></head>
                <body style="

                    display:flex; flex-direction:column;
                    align-items:center; justify-content:center;
                    height:100vh; font-family:sans-serif;

                    ">

                    <img src="${this.qrUrl}" style="width:320px;">

                    <h2>${safeName}</h2>

                    <p>TipQR #${safeId}</p>

                </body>
            </html>

        `);

        win.document.close();

        win.focus();

        win.print();

    },

    destroy() {

        this.profile = null;

    }

};

export default Share;

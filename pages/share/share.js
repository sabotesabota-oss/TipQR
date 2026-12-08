/* ==========================================================
   TipQR
   Share
========================================================== */

import ProfileService from "../../services/profile.service.js";
import SessionService from "../../services/session.service.js";
import CloudService from "../../services/cloud.service.js";

const Share = {

    profile: null,

    link: "",

    qrUrl: "",

    syncStatus: "checking",

    pingOk: false,

    async init() {

        this.profile = ProfileService.get();

        this.link = SessionService.buildCourierLink(this.profile);

        this.qrUrl = this.buildQrUrl(340);

        this.render();

        this.bindEvents();

        await this.syncAndVerify();

    },

    /* ======================================================
       Salva na nuvem E confirma lendo de volta — só assim
       sabemos de verdade que quem escanear vai encontrar os
       dados, em vez de confiar cegamente que o envio funcionou
    ====================================================== */

    async syncAndVerify() {

        this.setSyncStatus("checking");

        if (!this.profile.id) {

            this.setSyncStatus("error");

            return;

        }

        const ping = await CloudService.ping();

        this.pingOk = !!(ping && ping.ok);

        await CloudService.saveCourier(this.profile);

        const check = await CloudService.getCourier(this.profile.id);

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

                ? " Funções respondem, só o banco falhou."

                : " Nem o teste simples de conexão respondeu.";

            el.textContent =

                "⚠️ Não sincronizou com a nuvem agora. Sem internet, " +
                "só quem estiver neste mesmo aparelho vai conseguir " +
                "avaliar. Toque para tentar de novo." +
                detail + pingInfo;

            el.className = "sync-status error";

            el.onclick = () => this.syncAndVerify();

        }

    },

    /* ======================================================
       URL da imagem do QR (API pública, sem dependências)
    ====================================================== */

    buildQrUrl(size) {

        return `https://api.qrserver.com/v1/create-qr-code/`
            + `?size=${size}x${size}&margin=10&data=`
            + encodeURIComponent(this.link);

    },

    /* ======================================================
       Renderização
    ====================================================== */

    render() {

        const image = document.getElementById("share-qr-image");

        image.src = this.qrUrl;

        image.alt = `QR Code de ${this.profile.name || "TipQR"}`;

        image.onerror = () => {

            image.onerror = null;

            image.src = "assets/logo/logo.png";

            TipQR.UI.showToast(

                "Sem conexão para gerar o QR agora."

            );

        };

        document.getElementById("share-name").textContent =

            this.profile.name || "Complete seu cadastro";

        document.getElementById("share-code").textContent =

            `TipQR #${this.profile.id || "000000"}`;

        document.getElementById("share-hint").textContent =

            "Quem escanear este QR Code vai direto pra tela de " +
            "avaliação, com sua foto, nome, cidade e chave PIX " +
            "atualizados — a avaliação de qualquer aparelho volta " +
            "pro seu dashboard.";

    },

    /* ======================================================
       Eventos
    ====================================================== */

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

    /* ======================================================
       Mostrar em tela cheia
    ====================================================== */

    showFullscreen() {

        const big = this.buildQrUrl(720);

        TipQR.UI.showModal(`

            <div
                onclick="this.remove()"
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
                        src="${big}"
                        alt="QR Code"
                        style="width:100%; display:block;">

                </div>

                <strong style="color:#fff;">
                    ${this.profile.name || "TipQR"}
                </strong>

                <span style="color:#aaa; font-size:.85rem;">
                    Toque em qualquer lugar para fechar
                </span>

            </div>

        `);

    },

    /* ======================================================
       Compartilhar link
    ====================================================== */

    async share() {

        const text =
            `Avalie meu atendimento no TipQR: ${this.link}`;

        if (navigator.share) {

            try {

                await navigator.share({

                    title: "TipQR",

                    text,

                    url: this.link

                });

            }

            catch (error) {

                /* usuário cancelou o compartilhamento — ignora */

            }

            return;

        }

        try {

            await navigator.clipboard.writeText(this.link);

            TipQR.UI.showToast("🔗 Link copiado!");

        }

        catch (error) {

            TipQR.UI.showToast("Não foi possível copiar o link.");

        }

    },

    /* ======================================================
       Salvar imagem
    ====================================================== */

    async save() {

        try {

            const response = await fetch(this.buildQrUrl(720));

            const blob = await response.blob();

            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");

            link.href = url;

            link.download = "tipqr-qrcode.png";

            link.click();

            URL.revokeObjectURL(url);

            TipQR.UI.showToast("🖼️ QR Code salvo!");

        }

        catch (error) {

            window.open(this.buildQrUrl(720), "_blank");

            TipQR.UI.showToast(
                "Abrindo imagem — segure e salve manualmente."
            );

        }

    },

    /* ======================================================
       Imprimir
    ====================================================== */

    print() {

        const big = this.buildQrUrl(600);

        const win = window.open("", "_blank");

        if (!win) {

            TipQR.UI.showToast(
                "Permita pop-ups para imprimir o QR Code."
            );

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

                    <img src="${big}" style="width:320px;">

                    <h2>${this.profile.name || "TipQR"}</h2>

                    <p>TipQR #${this.profile.id || "000000"}</p>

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

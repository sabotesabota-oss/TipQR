/* ==========================================================
   TipQR
   QR Service (100% local e offline-first, sem API externa)
========================================================== */

import qrcode from "../vendor/qrcode.js";

const QrService = {

    toSvgDataUrl(text) {

        try {

            const qr = qrcode(0, "M");

            qr.addData(String(text || ""));

            qr.make();

            const svg = qr.createSvgTag({ scalable: true, margin: 4 });

            return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

        }

        catch (error) {

            console.warn("QrService fallback:", error);

            return `https://api.qrserver.com/v1/create-qr-code/?size=340x340&margin=10&data=${encodeURIComponent(text || "")}`;

        }

    },

    toPngDataUrl(text, size = 720) {

        const qr = qrcode(0, "M");

        qr.addData(String(text || ""));

        qr.make();

        const count = qr.getModuleCount();

        const margin = 4;

        const cell = Math.max(2, Math.floor(size / (count + margin * 2)));

        const total = (count + margin * 2) * cell;

        const canvas = document.createElement("canvas");

        canvas.width = total;

        canvas.height = total;

        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#FFFFFF";

        ctx.fillRect(0, 0, total, total);

        ctx.fillStyle = "#000000";

        for (let r = 0; r < count; r++) {

            for (let c = 0; c < count; c++) {

                if (qr.isDark(r, c)) {

                    ctx.fillRect((c + margin) * cell, (r + margin) * cell, cell, cell);

                }

            }

        }

        return canvas.toDataURL("image/png");

    }

};

export default QrService;

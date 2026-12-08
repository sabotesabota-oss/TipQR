/* ==========================================================
   TipQR
   PIX Service
   Gera o payload EMV ("PIX Copia e Cola") a partir da chave
   PIX real do entregador — segue o padrão do Banco Central.
========================================================== */

const PixService = {

    /* ======================================================
       Monta um campo EMV (ID + tamanho de 2 dígitos + valor)
    ====================================================== */

    field(id, value) {

        const length = String(value.length).padStart(2, "0");

        return `${id}${length}${value}`;

    },

    /* ======================================================
       Remove acentos, deixa maiúsculo e corta no tamanho
       máximo exigido pelo padrão PIX
    ====================================================== */

    sanitize(text, maxLength) {

        const clean = (text || "")

            .normalize("NFD")

            .replace(/[\u0300-\u036f]/g, "")

            .replace(/[^a-zA-Z0-9 ]/g, "")

            .trim()

            .toUpperCase();

        return clean.slice(0, maxLength) || "TIPQR";

    },

    /* ======================================================
       Normaliza a chave PIX de acordo com o tipo cadastrado
    ====================================================== */

    normalizeKey(key, type) {

        const digits = (key || "").replace(/\D/g, "");

        switch (type) {

            case "cpf":

                return digits;

            case "phone": {

                const local = digits.replace(/^55/, "");

                return `+55${local}`;

            }

            default:

                return (key || "").trim();

        }

    },

    /* ======================================================
       CRC16-CCITT (XModem) — obrigatório no final do payload
    ====================================================== */

    crc16(payload) {

        let crc = 0xFFFF;

        for (let i = 0; i < payload.length; i++) {

            crc ^= payload.charCodeAt(i) << 8;

            for (let bit = 0; bit < 8; bit++) {

                crc = (crc & 0x8000)
                    ? ((crc << 1) ^ 0x1021)
                    : (crc << 1);

                crc &= 0xFFFF;

            }

        }

        return crc.toString(16).toUpperCase().padStart(4, "0");

    },

    /* ======================================================
       Monta o payload completo ("Copia e Cola")
    ====================================================== */

    build({

        key,
        keyType,
        name,
        city,
        amount,
        txid = ""

    }) {

        const pixKey = this.normalizeKey(key, keyType);

        const merchantName = this.sanitize(name, 25);

        const merchantCity = this.sanitize(city, 15);

        const reference = this.sanitize(txid, 25) || "***";

        const merchantAccount =

            this.field("00", "BR.GOV.BCB.PIX") +
            this.field("01", pixKey);

        let payload =

            this.field("00", "01") +
            this.field("26", merchantAccount) +
            this.field("52", "0000") +
            this.field("53", "986");

        const value = Number(amount);

        if (value > 0) {

            payload += this.field("54", value.toFixed(2));

        }

        payload +=

            this.field("58", "BR") +
            this.field("59", merchantName) +
            this.field("60", merchantCity) +
            this.field("62", this.field("05", reference));

        payload += "6304";

        return payload + this.crc16(payload);

    },

    /* ======================================================
       URL de imagem do QR Code (gerada por API pública)
    ====================================================== */

    qrImageUrl(payload, size = 300) {

        return `https://api.qrserver.com/v1/create-qr-code/`
            + `?size=${size}x${size}&margin=8&data=`
            + encodeURIComponent(payload);

    }

};

export default PixService;

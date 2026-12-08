/* ==========================================================
   TipQR — Netlify Function
   Webhook v2 de confirmação automática de PIX:
   - timingSafeEqual na comparação do secret
   - aceita secret via header x-webhook-secret ou query/body
   - idempotência por valor + minuto + id
   - se houver mais de 1 candidato igual em 30 min, não chuta
========================================================== */

import { json, fail, timingSafeEqualStr, isValidId } from "../lib/http.js";
import { getProfile, listTips, confirmTipByDate, claimIdempotency } from "../lib/repo.js";

const WINDOW_MS = 30 * 60 * 1000;

function normalizeAmount(raw) {

    if (typeof raw === "number") return raw;

    const cleaned = String(raw || "")

        .replace(/[^\d,.-]/g, "")
        .trim();

    if (cleaned.includes(",") && cleaned.includes(".")) {

        return parseFloat(

            cleaned.replace(/\./g, "").replace(",", ".")

        ) || 0;

    }

    if (cleaned.includes(",")) {

        return parseFloat(cleaned.replace(",", ".")) || 0;

    }

    return parseFloat(cleaned) || 0;

}

export default async (req) => {

    if (req.method !== "POST") {

        return fail("Método não permitido", 405);

    }

    try {

        const url = new URL(req.url);

        let body = {};

        try {

            body = await req.json();

        }

        catch {

            body = {};

        }

        const id = url.searchParams.get("id") || body.id;

        const secret =
            req.headers.get("x-webhook-secret") ||
            url.searchParams.get("secret") ||
            body.secret;

        const amount = body.amount ?? url.searchParams.get("amount");

        const test = body.test || url.searchParams.get("test") === "1";

        if (!isValidId(id) || !secret) {

            return fail("id e secret são obrigatórios", 400);

        }

        const profile = await getProfile(id);

        if (

            !profile ||
            !profile.webhookSecret ||
            !timingSafeEqualStr(secret, profile.webhookSecret)

        ) {

            return fail("não autorizado", 401);

        }

        if (test) {

            return json({ ok: true, test: true });

        }

        if (amount === undefined) {

            return fail("amount é obrigatório", 400);

        }

        const normalized = normalizeAmount(amount);

        const cents = Math.round(normalized * 100);

        if (cents <= 0) {

            return fail("amount inválido", 400);

        }

        const minuteBucket = Math.floor(Date.now() / 60000);

        const fresh = await claimIdempotency(`wh:${id}:${minuteBucket}:${cents}`);

        if (!fresh) {

            return json({ ok: true, matched: false, duplicate: true });

        }

        const tips = await listTips(id);

        const now = Date.now();

        const candidates = tips

            .filter(item => item.status === "pending")

            .filter(item => Math.round(Number(item.amount) * 100) === cents)

            .filter(item => (now - item.date) < WINDOW_MS)

            .sort((a, b) => a.date - b.date);

        if (candidates.length === 0) {

            return json({

                ok: true,
                matched: false,
                message: "Nenhum reconhecimento pendente com esse valor."

            });

        }

        if (candidates.length > 1) {

            return json({

                ok: true,
                matched: false,
                ambiguous: true,
                message: "Mais de um reconhecimento pendente com o mesmo valor — confirme manualmente."

            });

        }

        const match = candidates[0];

        await confirmTipByDate(id, match.date, "webhook");

        return json({

            ok: true,
            matched: true,
            date: match.date,
            amount: match.amount

        });

    }

    catch (error) {

        console.error("pix-webhook falhou:", error);

        return fail("Falha no webhook", 500, error && error.message);

    }

};

export const config = {

    path: "/api/pix-webhook"

};

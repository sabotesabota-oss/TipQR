/* ==========================================================
   TipQR — Netlify Function
   Registra um reconhecimento (gorjeta via PIX) com validação
   estrita, rate limit por IP e resolução para ID interno.
========================================================== */

import { preflight, json, fail, sha256, getClientIp, isValidId } from "../lib/http.js";
import { addTip, getProfile, checkRateLimit } from "../lib/repo.js";

const MAX_TIP_AMOUNT = 500;

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const ip = getClientIp(req);

        const allowed = await checkRateLimit(`tip_${sha256(ip).slice(0, 16)}`, 20, 60000);

        if (!allowed) {

            return fail("Muitas requisições. Aguarde um momento.", 429, req);

        }

        const body = await req.json();

        const { id, stars, amount, ratingDate, pending, clientEventId } = body || {};

        if (!isValidId(id)) {

            return fail("id inválido", 400, req);

        }

        const numStars = Number(stars);

        if (!Number.isInteger(numStars) || numStars < 1 || numStars > 5) {

            return fail("stars deve ser um inteiro entre 1 e 5", 400, req);

        }

        const numAmount = Number(amount);

        if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > MAX_TIP_AMOUNT) {

            return fail(`amount deve ser maior que 0 e no máximo ${MAX_TIP_AMOUNT}`, 400, req);

        }

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404, req);

        }

        const targetId = profile.id || id;

        const result = await addTip(targetId, {

            stars: numStars,
            amount: Math.round(numAmount * 100) / 100,
            ratingDate,
            pending: Boolean(pending),
            clientEventId: clientEventId || null

        });

        if (result.duplicate) {

            return json({ ok: true, duplicate: true }, 200, req);

        }

        return json({

            ok: true,
            date: result.entry.date,
            status: result.entry.status

        }, 200, req);

    }

    catch (error) {

        console.error("tip-submit falhou:", error);

        return fail("Falha ao registrar reconhecimento", 500, req);

    }

};

export const config = {

    path: "/api/tip-submit"

};

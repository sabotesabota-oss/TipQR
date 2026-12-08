/* ==========================================================
   TipQR — Netlify Function
   Registra um reconhecimento (gorjeta via PIX) com validação
   estrita de valores e idempotência por clientEventId.
========================================================== */

import { json, fail, isValidId } from "../lib/http.js";
import { addTip, getProfile } from "../lib/repo.js";

const MAX_TIP_AMOUNT = 500;

export default async (req) => {

    if (req.method !== "POST") {

        return fail("Método não permitido", 405);

    }

    try {

        const body = await req.json();

        const { id, stars, amount, ratingDate, pending, clientEventId } = body || {};

        if (!isValidId(id)) {

            return fail("id inválido", 400);

        }

        const numStars = Number(stars);

        if (!Number.isInteger(numStars) || numStars < 1 || numStars > 5) {

            return fail("stars deve ser um inteiro entre 1 e 5", 400);

        }

        const numAmount = Number(amount);

        if (!Number.isFinite(numAmount) || numAmount <= 0 || numAmount > MAX_TIP_AMOUNT) {

            return fail(`amount deve ser maior que 0 e no máximo ${MAX_TIP_AMOUNT}`, 400);

        }

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404);

        }

        const result = await addTip(id, {

            stars: numStars,
            amount: Math.round(numAmount * 100) / 100,
            ratingDate,
            pending: Boolean(pending),
            clientEventId: clientEventId || null

        });

        if (result.duplicate) {

            return json({ ok: true, duplicate: true });

        }

        return json({

            ok: true,
            date: result.entry.date,
            status: result.entry.status

        });

    }

    catch (error) {

        console.error("tip-submit falhou:", error);

        return fail("Falha ao registrar reconhecimento", 500, error && error.message);

    }

};

export const config = {

    path: "/api/tip-submit"

};

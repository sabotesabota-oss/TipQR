/* ==========================================================
   TipQR — Netlify Function
   Registra ou atualiza uma avaliação (1 a 5 estrelas).
   Valida entrada no servidor e usa blobs individuais atômicos.
========================================================== */

import { json, fail, isValidId } from "../lib/http.js";
import { addRating, updateRatingStars } from "../lib/repo.js";

export default async (req) => {

    if (req.method !== "POST") {

        return fail("Método não permitido", 405);

    }

    try {

        const body = await req.json();

        const { id, stars, date, clientEventId } = body || {};

        if (!isValidId(id)) {

            return fail("id inválido", 400);

        }

        const numStars = Number(stars);

        if (!Number.isInteger(numStars) || numStars < 1 || numStars > 5) {

            return fail("stars deve ser um inteiro entre 1 e 5", 400);

        }

        if (date) {

            const updated = await updateRatingStars(id, date, numStars);

            if (updated) {

                return json({ ok: true, date: updated.date });

            }

        }

        const result = await addRating(id, numStars, clientEventId || null);

        if (result.duplicate) {

            return json({ ok: true, duplicate: true });

        }

        return json({ ok: true, date: result.entry.date });

    }

    catch (error) {

        console.error("rating-submit falhou:", error);

        return fail("Falha ao registrar avaliação", 500, error && error.message);

    }

};

export const config = {

    path: "/api/rating-submit"

};

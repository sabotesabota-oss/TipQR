/* ==========================================================
   TipQR — Netlify Function
   Registra ou atualiza uma avaliação (1 a 5 estrelas).
   Verifica existência do perfil, aplica rate limit e resolve ID interno.
========================================================== */

import { preflight, json, fail, sha256, getClientIp, isValidId } from "../lib/http.js";
import { getProfile, addRating, updateRatingStars, checkRateLimit } from "../lib/repo.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const ip = getClientIp(req);

        const allowed = await checkRateLimit(`rating_${sha256(ip).slice(0, 16)}`, 20, 60000);

        if (!allowed) {

            return fail("Muitas requisições. Aguarde um momento.", 429, req);

        }

        const body = await req.json();

        const { id, stars, date, clientEventId } = body || {};

        if (!isValidId(id)) {

            return fail("id inválido", 400, req);

        }

        const numStars = Number(stars);

        if (!Number.isInteger(numStars) || numStars < 1 || numStars > 5) {

            return fail("stars deve ser um inteiro entre 1 e 5", 400, req);

        }

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404, req);

        }

        const targetId = profile.id || id;

        if (date) {

            const updated = await updateRatingStars(targetId, date, numStars);

            if (updated) {

                return json({ ok: true, date: updated.date }, 200, req);

            }

        }

        // A "date" enviada pelo app vira a data da avaliação (se for razoável),
        // para que as próximas trocas de estrela encontrem esta mesma avaliação.
        const result = await addRating(targetId, numStars, clientEventId || null, date || null);

        if (result.duplicate) {

            return json({ ok: true, duplicate: true }, 200, req);

        }

        return json({ ok: true, date: result.entry.date }, 200, req);

    }

    catch (error) {

        console.error("rating-submit falhou:", error);

        return fail("Falha ao registrar avaliação", 500, req);

    }

};

export const config = {

    path: "/api/rating-submit"

};

/* ==========================================================
   TipQR — Netlify Function
   Confirma manualmente um reconhecimento pendente.
========================================================== */

import {
    preflight,
    json,
    fail,
    getBearer,
    sha256,
    timingSafeEqualStr,
    isValidId
} from "../lib/http.js";
import { getProfile, confirmTipByDate } from "../lib/repo.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const body = await req.json();

        const { id, date } = body || {};

        if (!isValidId(id) || !date) {

            return fail("id e date são obrigatórios", 400, req);

        }

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404, req);

        }

        const token = getBearer(req);

        if (
            !profile.ownerTokenHash ||
            !token ||
            !timingSafeEqualStr(sha256(token), profile.ownerTokenHash)
        ) {

            return fail("não autorizado", 401, req);

        }

        const targetId = profile.id || id;

        const updated = await confirmTipByDate(targetId, date, "manual");

        if (!updated) {

            return fail("reconhecimento não encontrado", 404, req);

        }

        return json({ ok: true }, 200, req);

    }

    catch (error) {

        console.error("pix-confirm falhou:", error);

        return fail("Falha ao confirmar", 500, req);

    }

};

export const config = {

    path: "/api/pix-confirm"

};

/* ==========================================================
   TipQR — Netlify Function
   Confirma manualmente um reconhecimento pendente.
========================================================== */

import { json, fail, getBearer, sha256, timingSafeEqualStr, isValidId } from "../lib/http.js";
import { getProfile, confirmTipByDate } from "../lib/repo.js";

export default async (req) => {

    if (req.method !== "POST") {

        return fail("Método não permitido", 405);

    }

    try {

        const body = await req.json();

        const { id, date } = body || {};

        if (!isValidId(id) || !date) {

            return fail("id e date são obrigatórios", 400);

        }

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404);

        }

        if (profile.ownerTokenHash) {

            const token = getBearer(req);

            if (!token || !timingSafeEqualStr(sha256(token), profile.ownerTokenHash)) {

                return fail("não autorizado", 401);

            }

        }

        const updated = await confirmTipByDate(id, date, "manual");

        if (!updated) {

            return fail("reconhecimento não encontrado", 404);

        }

        return json({ ok: true });

    }

    catch (error) {

        console.error("pix-confirm falhou:", error);

        return fail("Falha ao confirmar", 500, error && error.message);

    }

};

export const config = {

    path: "/api/pix-confirm"

};

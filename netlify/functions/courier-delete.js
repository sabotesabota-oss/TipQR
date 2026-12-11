/* ==========================================================
   TipQR — Netlify Function
   Exclui permanentemente a conta e todos os dados do entregador
   (exigência da Google Play / LGPD).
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
import { getProfile, deleteCourierData } from "../lib/repo.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const body = await req.json();

        const id = String(body?.id || "").trim();

        if (!isValidId(id)) {

            return fail("id inválido", 400, req);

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

        await deleteCourierData(profile.id || id, profile.publicId || "");

        return json({ ok: true, deleted: true }, 200, req);

    }

    catch (error) {

        console.error("courier-delete falhou:", error);

        return fail("Falha ao excluir conta", 500, req);

    }

};

export const config = {

    path: "/api/courier-delete"

};

/* ==========================================================
   TipQR — Netlify Function
   Consulta o status de confirmação de um reconhecimento.
========================================================== */

import { preflight, json, fail, sha256, getClientIp, isValidId } from "../lib/http.js";
import { getProfile, findTipByDate, checkRateLimit } from "../lib/repo.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    const date = url.searchParams.get("date");

    if (!isValidId(id) || !date) {

        return fail("id e date são obrigatórios", 400, req);

    }

    try {

        const ip = getClientIp(req);

        const allowed = await checkRateLimit(`status_${sha256(ip).slice(0, 16)}`, 60, 60000);

        if (!allowed) {

            return fail("Muitas requisições. Aguarde um momento.", 429, req);

        }

        const profile = await getProfile(id);

        if (!profile) {

            return json({ status: "not_found" }, 200, req);

        }

        const targetId = profile.id || id;

        const entry = await findTipByDate(targetId, date);

        if (!entry) {

            return json({ status: "not_found" }, 200, req);

        }

        return json({ status: entry.status || "confirmed" }, 200, req);

    }

    catch (error) {

        console.error("pix-status falhou:", error);

        return fail("Falha ao consultar status", 500, req);

    }

};

export const config = {

    path: "/api/pix-status"

};

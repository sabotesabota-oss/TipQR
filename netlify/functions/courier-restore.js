/* ==========================================================
   TipQR — Netlify Function
   Restaura a conta do entregador em outro aparelho usando
   ID (ou publicId) + chave de recuperação. Emite novo authToken.
========================================================== */

import { randomUUID } from "node:crypto";
import {
    preflight,
    json,
    fail,
    sha256,
    timingSafeEqualStr,
    getClientIp,
    isValidId
} from "../lib/http.js";
import { getProfile, saveProfile, checkRateLimit } from "../lib/repo.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const ip = getClientIp(req);

        const allowed = await checkRateLimit(`restore_${sha256(ip).slice(0, 16)}`, 10, 15 * 60 * 1000);

        if (!allowed) {

            return fail("Muitas tentativas de restauração. Aguarde 15 minutos.", 429, req);

        }

        const body = await req.json();

        const id = String(body?.id || "").trim();

        const recoveryCode = String(body?.recoveryCode || "").trim().toUpperCase();

        if (!isValidId(id) || !recoveryCode) {

            return fail("ID e chave de recuperação são obrigatórios", 400, req);

        }

        const profile = await getProfile(id);

        if (!profile || !profile.recoveryHash) {

            return fail("Conta ou chave de recuperação não encontrada", 404, req);

        }

        const ok = timingSafeEqualStr(sha256(recoveryCode), profile.recoveryHash);

        if (!ok) {

            return fail("Chave de recuperação inválida", 401, req);

        }

        const newToken = randomUUID().replace(/-/g, "");

        profile.ownerTokenHash = sha256(newToken);

        profile.updatedAt = Date.now();

        await saveProfile(profile.id, profile);

        const {
            ownerTokenHash,
            recoveryHash,
            webhookSecret,
            ...safeProfile
        } = profile;

        return json({

            ok: true,
            authToken: newToken,
            profile: safeProfile

        }, 200, req);

    }

    catch (error) {

        console.error("courier-restore falhou:", error);

        return fail("Falha ao restaurar conta", 500, req);

    }

};

export const config = {

    path: "/api/courier-restore"

};

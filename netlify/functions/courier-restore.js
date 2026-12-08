/* ==========================================================
   TipQR — Netlify Function
   Restaura a conta do entregador em outro aparelho usando
   ID (ou publicId) + chave de recuperação. Emite novo authToken.
========================================================== */

import { randomUUID } from "node:crypto";
import { json, fail, sha256, timingSafeEqualStr, isValidId } from "../lib/http.js";
import { getProfile, saveProfile } from "../lib/repo.js";

export default async (req) => {

    if (req.method !== "POST") {

        return fail("Método não permitido", 405);

    }

    try {

        const body = await req.json();

        const id = String(body?.id || "").trim();

        const recoveryCode = String(body?.recoveryCode || "").trim().toUpperCase();

        if (!isValidId(id) || !recoveryCode) {

            return fail("ID e chave de recuperação são obrigatórios", 400);

        }

        const profile = await getProfile(id);

        if (!profile || !profile.recoveryHash) {

            return fail("Conta ou chave de recuperação não encontrada", 404);

        }

        const ok = timingSafeEqualStr(sha256(recoveryCode), profile.recoveryHash);

        if (!ok) {

            return fail("Chave de recuperação inválida", 401);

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

        });

    }

    catch (error) {

        console.error("courier-restore falhou:", error);

        return fail("Falha ao restaurar conta", 500, error && error.message);

    }

};

export const config = {

    path: "/api/courier-restore"

};

/* ==========================================================
   TipQR — Netlify Function
   Salva ou atualiza o perfil de um entregador com schema
   validado e proteção por ownerTokenHash (retrocompatível).
========================================================== */

import { json, fail, getBearer, sha256, timingSafeEqualStr, isValidId } from "../lib/http.js";
import { getProfile, saveProfile } from "../lib/repo.js";

const ALLOWED_FIELDS = [

    "id",
    "createdAt",
    "completed",
    "name",
    "photo",
    "city",
    "vehicle",
    "pixKey",
    "pixKeyType",
    "rewards",
    "rewardsConfigured",
    "monthlyGoal",
    "autoConfirmPix",
    "webhookSecret"

];

export default async (req) => {

    if (req.method !== "POST") {

        return fail("Método não permitido", 405);

    }

    try {

        const body = await req.json();

        if (!isValidId(body?.id)) {

            return fail("id inválido ou obrigatório", 400);

        }

        const existing = await getProfile(body.id);

        const token = getBearer(req) || body.authToken || "";

        if (existing && existing.ownerTokenHash) {

            const okToken = token && timingSafeEqualStr(sha256(token), existing.ownerTokenHash);

            const okRecovery = body.recoveryCode && existing.recoveryHash &&
                timingSafeEqualStr(sha256(String(body.recoveryCode).trim().toUpperCase()), existing.recoveryHash);

            if (!okToken && !okRecovery) {

                return fail("não autorizado", 401);

            }

        }

        const sanitized = {};

        for (const key of ALLOWED_FIELDS) {

            if (body[key] !== undefined) {

                sanitized[key] = body[key];

            }

        }

        if (typeof sanitized.name === "string") {

            sanitized.name = sanitized.name.trim().slice(0, 60);

        }

        if (typeof sanitized.city === "string") {

            sanitized.city = sanitized.city.trim().slice(0, 40);

        }

        if (typeof sanitized.vehicle === "string") {

            sanitized.vehicle = sanitized.vehicle.trim().slice(0, 24);

        }

        if (typeof sanitized.photo === "string" && sanitized.photo.length > 90000) {

            return fail("foto muito grande (máximo 80 KB)", 413);

        }

        const profile = {

            ...(existing || {}),
            ...sanitized,
            schemaVersion: 2,
            updatedAt: Date.now()

        };

        if (token && !profile.ownerTokenHash) {

            profile.ownerTokenHash = sha256(token);

        }

        if (body.recoveryCode && !profile.recoveryHash) {

            profile.recoveryHash = sha256(String(body.recoveryCode).trim().toUpperCase());

        }

        delete profile.authToken;

        delete profile.recoveryCode;

        await saveProfile(body.id, profile);

        return json({ ok: true });

    }

    catch (error) {

        console.error("courier-save falhou:", error);

        return fail("Falha ao salvar", 500, error && error.message);

    }

};

export const config = {

    path: "/api/courier-save"

};

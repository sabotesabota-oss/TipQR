/* ==========================================================
   TipQR — Netlify Function
   Salva ou atualiza o perfil de um entregador com schema
   validado, publicId não sequencial e foto em blob separado.
========================================================== */

import { json, fail, getBearer, sha256, timingSafeEqualStr, isValidId } from "../lib/http.js";
import { getProfile, saveProfile, saveAlias, savePhoto, generatePublicId } from "../lib/repo.js";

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

        const targetId = (existing && existing.id) || body.id;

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

        const publicId = (existing && existing.publicId) || body.publicId || generatePublicId();

        if (typeof sanitized.photo === "string" && sanitized.photo.startsWith("data:image/")) {

            const stored = await savePhoto(targetId, sanitized.photo);

            if (stored) {

                sanitized.photo = `/api/courier-photo?id=${encodeURIComponent(publicId)}&v=${Date.now()}`;

            }

        }

        const profile = {

            ...(existing || {}),
            ...sanitized,
            id: targetId,
            publicId,
            schemaVersion: 3,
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

        await saveProfile(targetId, profile);

        await saveAlias(publicId, targetId);

        return json({

            ok: true,
            publicId,
            photo: profile.photo || ""

        });

    }

    catch (error) {

        console.error("courier-save falhou:", error);

        return fail("Falha ao salvar", 500, error && error.message);

    }

};

export const config = {

    path: "/api/courier-save"

};

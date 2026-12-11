/* ==========================================================
   TipQR — Netlify Function
   Salva ou atualiza o perfil de um entregador com validação
   estrita, publicId gerado no servidor e foto validada.
========================================================== */

import {
    preflight,
    json,
    fail,
    getBearer,
    sha256,
    timingSafeEqualStr,
    getClientIp,
    isValidId
} from "../lib/http.js";
import {
    getProfile,
    saveProfile,
    saveAlias,
    savePhoto,
    generateUniquePublicId,
    checkRateLimit
} from "../lib/repo.js";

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

const ALLOWED_PIX_TYPES = new Set([

    "",
    "cpf",
    "cnpj",
    "phone",
    "email",
    "random",
    "evp"

]);

function validatePixKey(key, type) {

    const trimmed = String(key || "").trim();

    if (!trimmed) return { ok: true, value: "" };

    if (trimmed.length > 140) {

        return { ok: false, error: "chave PIX excede o tamanho máximo" };

    }

    const digits = trimmed.replace(/\D/g, "");

    switch (type) {

        case "cpf":

            if (digits.length !== 11) {

                return { ok: false, error: "CPF inválido para chave PIX" };

            }

            return { ok: true, value: trimmed };

        case "cnpj":

            if (digits.length !== 14) {

                return { ok: false, error: "CNPJ inválido para chave PIX" };

            }

            return { ok: true, value: trimmed };

        case "phone":

            if (digits.length < 10 || digits.length > 13) {

                return { ok: false, error: "telefone inválido para chave PIX" };

            }

            return { ok: true, value: trimmed };

        case "email":

            if (trimmed.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {

                return { ok: false, error: "e-mail inválido para chave PIX" };

            }

            return { ok: true, value: trimmed };

        case "random":
        case "evp":

            if (trimmed.length < 20 || trimmed.length > 77) {

                return { ok: false, error: "chave aleatória inválida para PIX" };

            }

            return { ok: true, value: trimmed };

        default:

            return { ok: false, error: "pixKeyType obrigatório quando pixKey é informada" };

    }

}

function sanitizeRewards(raw) {

    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {

        return null;

    }

    const out = {};

    for (const star of ["1", "2", "3", "4", "5"]) {

        if (raw[star] !== undefined) {

            const val = Number(raw[star]);

            if (!Number.isFinite(val) || val < 0 || val > 500) {

                return null;

            }

            out[star] = Math.round(val * 100) / 100;

        }

    }

    return Object.keys(out).length > 0 ? out : null;

}

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const ip = getClientIp(req);

        const allowed = await checkRateLimit(`save_${sha256(ip).slice(0, 16)}`, 20, 60000);

        if (!allowed) {

            return fail("Muitas requisições. Aguarde um momento.", 429, req);

        }

        const body = await req.json();

        if (!isValidId(body?.id)) {

            return fail("id inválido ou obrigatório", 400, req);

        }

        const existing = await getProfile(body.id);

        const targetId = (existing && existing.id) || body.id;

        const token = getBearer(req) || (typeof body.authToken === "string" ? body.authToken.trim() : "");

        if (existing) {

            if (!existing.ownerTokenHash) {

                return fail("não autorizado", 401, req);

            }

            const okToken = token && timingSafeEqualStr(sha256(token), existing.ownerTokenHash);

            const okRecovery = body.recoveryCode && existing.recoveryHash &&
                timingSafeEqualStr(sha256(String(body.recoveryCode).trim().toUpperCase()), existing.recoveryHash);

            if (!okToken && !okRecovery) {

                return fail("não autorizado", 401, req);

            }

        }

        else if (!token || token.length < 16) {

            return fail("authToken válido é obrigatório para criar perfil", 401, req);

        }

        const sanitized = {};

        for (const key of ALLOWED_FIELDS) {

            if (body[key] !== undefined) {

                sanitized[key] = body[key];

            }

        }

        if (sanitized.name !== undefined) {

            sanitized.name = String(sanitized.name || "").trim().slice(0, 60);

        }

        if (sanitized.city !== undefined) {

            sanitized.city = String(sanitized.city || "").trim().slice(0, 40);

        }

        if (sanitized.vehicle !== undefined) {

            sanitized.vehicle = String(sanitized.vehicle || "").trim().slice(0, 24);

        }

        if (sanitized.completed !== undefined) {

            sanitized.completed = Boolean(sanitized.completed);

        }

        if (sanitized.rewardsConfigured !== undefined) {

            sanitized.rewardsConfigured = Boolean(sanitized.rewardsConfigured);

        }

        if (sanitized.autoConfirmPix !== undefined) {

            sanitized.autoConfirmPix = Boolean(sanitized.autoConfirmPix);

        }

        if (sanitized.createdAt !== undefined) {

            const createdAt = Number(sanitized.createdAt);

            sanitized.createdAt = (Number.isFinite(createdAt) && createdAt > 0)
                ? createdAt
                : (existing?.createdAt || Date.now());

        }

        if (sanitized.pixKeyType !== undefined) {

            const t = String(sanitized.pixKeyType || "").trim().toLowerCase();

            if (!ALLOWED_PIX_TYPES.has(t)) {

                return fail("pixKeyType inválido", 400, req);

            }

            sanitized.pixKeyType = t;

        }

        if (sanitized.pixKey !== undefined) {

            const effectiveType = sanitized.pixKeyType !== undefined
                ? sanitized.pixKeyType
                : (existing?.pixKeyType || "");

            const pixCheck = validatePixKey(sanitized.pixKey, effectiveType);

            if (!pixCheck.ok) {

                return fail(pixCheck.error, 400, req);

            }

            sanitized.pixKey = pixCheck.value;

        }

        if (sanitized.rewards !== undefined) {

            const cleanRewards = sanitizeRewards(sanitized.rewards);

            if (!cleanRewards) {

                return fail("rewards inválido", 400, req);

            }

            sanitized.rewards = cleanRewards;

        }

        if (sanitized.monthlyGoal !== undefined) {

            const goal = Number(sanitized.monthlyGoal);

            if (!Number.isFinite(goal) || goal < 0 || goal > 100000) {

                return fail("monthlyGoal inválido", 400, req);

            }

            sanitized.monthlyGoal = Math.round(goal * 100) / 100;

        }

        if (sanitized.webhookSecret !== undefined) {

            const secret = String(sanitized.webhookSecret || "").trim();

            if (secret.length > 128) {

                return fail("webhookSecret excede o limite de 128 caracteres", 400, req);

            }

            sanitized.webhookSecret = secret;

        }

        if (typeof sanitized.photo === "string" && sanitized.photo.length > 130000) {

            return fail("foto muito grande (máximo 80 KB)", 413, req);

        }

        const publicId = (existing && existing.publicId) || await generateUniquePublicId();

        if (sanitized.photo !== undefined) {

            if (typeof sanitized.photo !== "string") {

                return fail("photo inválida", 400, req);

            }

            if (sanitized.photo.startsWith("data:")) {

                const stored = await savePhoto(targetId, sanitized.photo);

                if (!stored) {

                    return fail("formato de foto inválido; use JPEG, PNG ou WebP até 80 KB", 400, req);

                }

                sanitized.photo = `/api/courier-photo?id=${encodeURIComponent(publicId)}&v=${Date.now()}`;

            }

            else if (sanitized.photo !== "" && !sanitized.photo.startsWith("/api/courier-photo?")) {

                return fail("URL de foto inválida", 400, req);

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

        }, 200, req);

    }

    catch (error) {

        console.error("courier-save falhou:", error);

        return fail("Falha ao salvar", 500, req);

    }

};

export const config = {

    path: "/api/courier-save"

};

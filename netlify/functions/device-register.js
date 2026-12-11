/* ==========================================================
   TipQR — Netlify Function
   Registra o token FCM do dispositivo Android para envio
   de notificações push de PIX confirmado com o app fechado.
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
import { getProfile, saveProfile } from "../lib/repo.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    if (req.method !== "POST") {

        return fail("Método não permitido", 405, req);

    }

    try {

        const body = await req.json();

        const id = String(body?.id || "").trim();

        const fcmToken = String(body?.fcmToken || "").trim();

        if (!isValidId(id) || !fcmToken || fcmToken.length > 512) {

            return fail("id e fcmToken válidos são obrigatórios", 400, req);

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

        profile.fcmToken = fcmToken;

        profile.updatedAt = Date.now();

        await saveProfile(profile.id, profile);

        return json({ ok: true }, 200, req);

    }

    catch (error) {

        console.error("device-register falhou:", error);

        return fail("Falha ao registrar dispositivo", 500, req);

    }

};

export const config = {

    path: "/api/device-register"

};

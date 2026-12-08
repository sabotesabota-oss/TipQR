/* ==========================================================
   TipQR — Netlify Function
   Busca o perfil de um entregador com rate limit por IP.
========================================================== */

import { json, fail, getBearer, sha256, timingSafeEqualStr, getClientIp, isValidId } from "../lib/http.js";
import { getProfile, listRatings, listTips, checkRateLimit } from "../lib/repo.js";

function sanitizePublicProfile(profile) {

    const {
        webhookSecret,
        ownerTokenHash,
        recoveryHash,
        authToken,
        recoveryCode,
        ...safe
    } = profile;

    return safe;

}

export default async (req) => {

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    if (!isValidId(id)) {

        return fail("id inválido ou obrigatório", 400);

    }

    try {

        const token = getBearer(req);

        if (!token) {

            const ip = getClientIp(req);

            const allowed = await checkRateLimit(`get_${sha256(ip).slice(0, 16)}`, 60, 60000);

            if (!allowed) {

                return fail("Muitas requisições. Aguarde um momento.", 429);

            }

        }

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404);

        }

        const isOwner = profile.ownerTokenHash
            ? (token && timingSafeEqualStr(sha256(token), profile.ownerTokenHash))
            : true;

        const ratings = await listRatings(profile.id || id);

        if (isOwner) {

            const tips = await listTips(profile.id || id);

            return json({

                profile: sanitizePublicProfile(profile),
                ratings,
                tips

            });

        }

        const clean = ratings.filter(item => !item.tipped);

        const totalRatings = clean.length;

        const averageRating = totalRatings === 0
            ? 0
            : clean.reduce((sum, item) => sum + (Number(item.stars) || 0), 0) / totalRatings;

        const publicProfile = {

            ...sanitizePublicProfile(profile),
            totalRatings,
            averageRating

        };

        return json({

            profile: publicProfile,
            ratings: null,
            tips: null

        });

    }

    catch (error) {

        console.error("courier-get falhou:", error);

        return fail("Falha ao buscar", 500, error && error.message);

    }

};

export const config = {

    path: "/api/courier-get"

};

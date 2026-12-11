/* ==========================================================
   TipQR — Netlify Function
   Busca o perfil de um entregador com rate limit por IP
   (sem bypass via Authorization) e sem expor id interno ao público.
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
import { getProfile, listRatings, listTips, checkRateLimit } from "../lib/repo.js";

function sanitizeOwnerProfile(profile) {

    const {
        webhookSecret,
        fcmToken,
        ownerTokenHash,
        recoveryHash,
        authToken,
        recoveryCode,
        ...safe
    } = profile;

    return safe;

}

function sanitizePublicProfile(profile) {

    const {
        id,
        webhookSecret,
        fcmToken,
        ownerTokenHash,
        recoveryHash,
        authToken,
        recoveryCode,
        ...safe
    } = profile;

    return safe;

}

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    if (!isValidId(id)) {

        return fail("id inválido ou obrigatório", 400, req);

    }

    try {

        const ip = getClientIp(req);

        const allowed = await checkRateLimit(`get_${sha256(ip).slice(0, 16)}`, 60, 60000);

        if (!allowed) {

            return fail("Muitas requisições. Aguarde um momento.", 429, req);

        }

        const token = getBearer(req);

        const profile = await getProfile(id);

        if (!profile) {

            return fail("entregador não encontrado", 404, req);

        }

        const isOwner = Boolean(
            profile.ownerTokenHash &&
            token &&
            timingSafeEqualStr(sha256(token), profile.ownerTokenHash)
        );

        if (isOwner) {

            const [ratings, tips] = await Promise.all([

                listRatings(profile.id || id),
                listTips(profile.id || id)

            ]);

            return json({

                profile: sanitizeOwnerProfile(profile),
                ratings,
                tips

            }, 200, req);

        }

        let totalRatings;

        let averageRating;

        if (profile.stats && typeof profile.stats.totalRatings === "number") {

            totalRatings = profile.stats.totalRatings;

            averageRating = profile.stats.averageRating || 0;

        }

        else {

            const ratings = await listRatings(profile.id || id);

            const clean = ratings.filter(item => !item.tipped);

            totalRatings = clean.length;

            averageRating = totalRatings === 0
                ? 0
                : clean.reduce((sum, item) => sum + (Number(item.stars) || 0), 0) / totalRatings;

        }

        const publicProfile = {

            ...sanitizePublicProfile(profile),
            totalRatings,
            averageRating

        };

        return json({

            profile: publicProfile,
            ratings: null,
            tips: null

        }, 200, req);

    }

    catch (error) {

        console.error("courier-get falhou:", error);

        return fail("Falha ao buscar", 500, req);

    }

};

export const config = {

    path: "/api/courier-get"

};

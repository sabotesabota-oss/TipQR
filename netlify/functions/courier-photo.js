/* ==========================================================
   TipQR — Netlify Function
   Serve a foto do entregador apenas em JPEG, PNG ou WebP,
   com cabeçalhos de segurança (CSP sandbox + nosniff + CORP).
========================================================== */

import { preflight, fail, isValidId } from "../lib/http.js";
import { getProfile, getPhoto } from "../lib/repo.js";

const ALLOWED_MIMES = new Set([

    "image/jpeg",
    "image/png",
    "image/webp"

]);

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    if (!isValidId(id)) {

        return fail("id inválido", 400, req);

    }

    try {

        const profile = await getProfile(id);

        const targetId = (profile && profile.id) || id;

        const photo = await getPhoto(targetId);

        if (!photo || !photo.base64) {

            return fail("foto não encontrada", 404, req);

        }

        if (!ALLOWED_MIMES.has(photo.mime)) {

            return fail("formato de foto não suportado", 415, req);

        }

        const bytes = Buffer.from(photo.base64, "base64");

        return new Response(bytes, {

            status: 200,
            headers: {

                "Content-Type": photo.mime,
                "Cache-Control": "public, max-age=86400",
                "X-Content-Type-Options": "nosniff",
                "Content-Security-Policy": "default-src 'none'; sandbox",
                "Cross-Origin-Resource-Policy": "cross-origin"

            }

        });

    }

    catch (error) {

        console.error("courier-photo falhou:", error);

        return fail("Falha ao buscar foto", 500, req);

    }

};

export const config = {

    path: "/api/courier-photo"

};

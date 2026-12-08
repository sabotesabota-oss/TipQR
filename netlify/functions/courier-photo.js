/* ==========================================================
   TipQR — Netlify Function
   Serve a foto do entregador como imagem cacheável (evita
   carregar base64 pesado no JSON de cada scan).
========================================================== */

import { fail, isValidId } from "../lib/http.js";
import { getProfile, getPhoto } from "../lib/repo.js";

export default async (req) => {

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    if (!isValidId(id)) {

        return fail("id inválido", 400);

    }

    try {

        const profile = await getProfile(id);

        const targetId = (profile && profile.id) || id;

        const photo = await getPhoto(targetId);

        if (!photo || !photo.base64) {

            return fail("foto não encontrada", 404);

        }

        const bytes = Buffer.from(photo.base64, "base64");

        return new Response(bytes, {

            status: 200,
            headers: {

                "Content-Type": photo.mime || "image/jpeg",
                "Cache-Control": "public, max-age=86400",
                "X-Content-Type-Options": "nosniff"

            }

        });

    }

    catch (error) {

        console.error("courier-photo falhou:", error);

        return fail("Falha ao buscar foto", 500, error && error.message);

    }

};

export const config = {

    path: "/api/courier-photo"

};

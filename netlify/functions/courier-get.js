/* ==========================================================
   TipQR — Netlify Function
   Busca o perfil de um entregador (+ avaliações e
   reconhecimentos já recebidos). Usada pela tela do cliente
   (via QR Code) e pelo próprio dashboard do entregador, pra
   trazer dados de todos os aparelhos que já avaliaram.
========================================================== */

import { getStore } from "@netlify/blobs";

export default async (req) => {

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    if (!id) {

        return new Response(

            JSON.stringify({ error: "id é obrigatório" }),
            { status: 400, headers: { "Content-Type": "application/json" } }

        );

    }

    try {

        const store = getStore("tipqr", { consistency: "strong" });

        const [profile, ratings, tips] = await Promise.all([

            store.get(`profile:${id}`, { type: "json" }),
            store.get(`ratings:${id}`, { type: "json" }),
            store.get(`tips:${id}`, { type: "json" })

        ]);

        if (!profile) {

            return new Response(

                JSON.stringify({ error: "entregador não encontrado" }),
                { status: 404, headers: { "Content-Type": "application/json" } }

            );

        }

        return new Response(

            JSON.stringify({

                profile,
                ratings: ratings || [],
                tips: tips || []

            }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("courier-get falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha ao buscar",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/courier-get"

};

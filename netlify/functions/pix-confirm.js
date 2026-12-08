/* ==========================================================
   TipQR — Netlify Function
   Confirma manualmente um reconhecimento pendente específico
   — usado como alternativa quando a confirmação automática
   (webhook) demora ou não está configurada.
========================================================== */

import { getStore } from "@netlify/blobs";

export default async (req) => {

    if (req.method !== "POST") {

        return new Response("Método não permitido", { status: 405 });

    }

    try {

        const body = await req.json();

        const { id, date } = body;

        if (!id || !date) {

            return new Response(

                JSON.stringify({ error: "id e date são obrigatórios" }),
                { status: 400, headers: { "Content-Type": "application/json" } }

            );

        }

        const store = getStore("tipqr", { consistency: "strong" });

        const tips = (await store.get(`tips:${id}`, { type: "json" })) || [];

        const entry = tips.find(item => item.date === Number(date));

        if (!entry) {

            return new Response(

                JSON.stringify({ error: "reconhecimento não encontrado" }),
                { status: 404, headers: { "Content-Type": "application/json" } }

            );

        }

        entry.status = "confirmed";

        entry.confirmedAt = Date.now();

        await store.setJSON(`tips:${id}`, tips);

        if (entry.ratingDate) {

            const ratings =
                (await store.get(`ratings:${id}`, { type: "json" })) || [];

            const rating = ratings.find(

                item => item.date === entry.ratingDate

            );

            if (rating) {

                rating.tipped = true;

                await store.setJSON(`ratings:${id}`, ratings);

            }

        }

        return new Response(

            JSON.stringify({ ok: true }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("pix-confirm falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha ao confirmar",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/pix-confirm"

};

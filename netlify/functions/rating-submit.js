/* ==========================================================
   TipQR — Netlify Function
   Registra uma avaliação de serviço para um entregador.
   Retorna a data do registro, usada depois para marcar a
   avaliação como "com gorjeta" caso o cliente confirme um PIX.
========================================================== */

import { getStore } from "@netlify/blobs";

export default async (req) => {

    if (req.method !== "POST") {

        return new Response("Método não permitido", { status: 405 });

    }

    try {

        const body = await req.json();

        const { id, stars, date } = body;

        if (!id || !stars) {

            return new Response(

                JSON.stringify({ error: "id e stars são obrigatórios" }),
                { status: 400, headers: { "Content-Type": "application/json" } }

            );

        }

        const store = getStore("tipqr", { consistency: "strong" });

        const ratings = (await store.get(`ratings:${id}`, { type: "json" })) || [];

        /* se veio uma data existente, atualiza a avaliação (o
           cliente mudou de ideia sobre as estrelas antes de sair
           da tela) em vez de criar uma nova */

        if (date) {

            const existing = ratings.find(item => item.date === Number(date));

            if (existing) {

                existing.stars = Number(stars);

                await store.setJSON(`ratings:${id}`, ratings);

                return new Response(

                    JSON.stringify({ ok: true, date: existing.date }),
                    { headers: { "Content-Type": "application/json" } }

                );

            }

        }

        const entry = {

            stars: Number(stars),
            date: Date.now(),
            tipped: false

        };

        ratings.push(entry);

        await store.setJSON(`ratings:${id}`, ratings);

        return new Response(

            JSON.stringify({ ok: true, date: entry.date }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("rating-submit falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha ao registrar avaliação",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/rating-submit"

};

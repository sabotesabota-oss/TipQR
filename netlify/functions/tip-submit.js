/* ==========================================================
   TipQR — Netlify Function
   Registra um reconhecimento (gorjeta via PIX). Pode nascer
   já confirmado (autodeclarado) ou "pending" — aguardando a
   confirmação automática via webhook (ver pix-webhook.js).
   Quando confirmado, marca a avaliação de origem como "com
   gorjeta" — pra ela não entrar na nota média pública
   (ver rating-submit.js e o rating.service.js do app).
========================================================== */

import { getStore } from "@netlify/blobs";

export default async (req) => {

    if (req.method !== "POST") {

        return new Response("Método não permitido", { status: 405 });

    }

    try {

        const body = await req.json();

        const { id, stars, amount, ratingDate, pending } = body;

        if (!id || !stars || !amount) {

            return new Response(

                JSON.stringify({ error: "id, stars e amount são obrigatórios" }),
                { status: 400, headers: { "Content-Type": "application/json" } }

            );

        }

        const store = getStore("tipqr", { consistency: "strong" });

        const tips = (await store.get(`tips:${id}`, { type: "json" })) || [];

        const entry = {

            stars: Number(stars),
            amount: Number(amount),
            date: Date.now(),
            status: pending ? "pending" : "confirmed",
            ratingDate: ratingDate || null

        };

        tips.push(entry);

        await store.setJSON(`tips:${id}`, tips);

        /* só marca a avaliação como "com gorjeta" quando o
           reconhecimento já nasce confirmado (autodeclarado) —
           se for pendente, isso só acontece na confirmação
           (pix-webhook.js) */

        if (!pending && entry.ratingDate) {

            const ratings = (await store.get(`ratings:${id}`, { type: "json" })) || [];

            const match = ratings.find(item => item.date === entry.ratingDate);

            if (match) {

                match.tipped = true;

                await store.setJSON(`ratings:${id}`, ratings);

            }

        }

        return new Response(

            JSON.stringify({ ok: true, date: entry.date, status: entry.status }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("tip-submit falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha ao registrar reconhecimento",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/tip-submit"

};

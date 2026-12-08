/* ==========================================================
   TipQR — Netlify Function
   Webhook de confirmação automática de PIX.

   Recebido pelo app automatizador (ex: MacroDroid) no celular
   do entregador, quando ele lê a notificação do banco. Casa o
   valor recebido com o reconhecimento pendente mais antigo do
   mesmo valor, dentro de uma janela de tempo, e confirma.
========================================================== */

import { getStore } from "@netlify/blobs";

const WINDOW_MS = 30 * 60 * 1000; // 30 minutos

function normalizeAmount(raw) {

    if (typeof raw === "number") return raw;

    const cleaned = String(raw || "")

        .replace(/[^\d,.-]/g, "")
        .trim();

    if (cleaned.includes(",") && cleaned.includes(".")) {

        return parseFloat(

            cleaned.replace(/\./g, "").replace(",", ".")

        ) || 0;

    }

    if (cleaned.includes(",")) {

        return parseFloat(cleaned.replace(",", ".")) || 0;

    }

    return parseFloat(cleaned) || 0;

}

export default async (req) => {

    if (req.method !== "POST") {

        return new Response("Método não permitido", { status: 405 });

    }

    try {

        const url = new URL(req.url);

        /* aceita id/secret/amount tanto na URL (mais fácil de
           configurar no MacroDroid — já vem prontos no link
           copiado) quanto no corpo da requisição */

        let body = {};

        try {

            body = await req.json();

        }

        catch {

            body = {};

        }

        const id = url.searchParams.get("id") || body.id;

        const secret = url.searchParams.get("secret") || body.secret;

        const amount = body.amount ?? url.searchParams.get("amount");

        const test =

            body.test || url.searchParams.get("test") === "1";

        if (!id || !secret) {

            return new Response(

                JSON.stringify({

                    error: "id e secret são obrigatórios"

                }),
                { status: 400, headers: { "Content-Type": "application/json" } }

            );

        }

        const store = getStore("tipqr", { consistency: "strong" });

        const profile = await store.get(`profile:${id}`, { type: "json" });

        if (

            !profile ||
            !profile.webhookSecret ||
            profile.webhookSecret !== secret

        ) {

            return new Response(

                JSON.stringify({ error: "não autorizado" }),
                { status: 401, headers: { "Content-Type": "application/json" } }

            );

        }

        /* modo de teste — só confirma que o link e a senha
           estão corretos, sem mexer em nenhum reconhecimento */

        if (test) {

            return new Response(

                JSON.stringify({ ok: true, test: true }),
                { headers: { "Content-Type": "application/json" } }

            );

        }

        if (amount === undefined) {

            return new Response(

                JSON.stringify({ error: "amount é obrigatório" }),
                { status: 400, headers: { "Content-Type": "application/json" } }

            );

        }

        const normalized = normalizeAmount(amount);

        const tips = (await store.get(`tips:${id}`, { type: "json" })) || [];

        const now = Date.now();

        const candidates = tips

            .filter(item => item.status === "pending")

            .filter(item =>

                Math.round(Number(item.amount) * 100) ===
                Math.round(normalized * 100)

            )

            .filter(item => (now - item.date) < WINDOW_MS)

            .sort((a, b) => a.date - b.date);

        if (candidates.length === 0) {

            return new Response(

                JSON.stringify({

                    ok: true,
                    matched: false,
                    message: "Nenhum reconhecimento pendente com esse valor."

                }),
                { headers: { "Content-Type": "application/json" } }

            );

        }

        const match = candidates[0];

        match.status = "confirmed";

        match.confirmedAt = now;

        await store.setJSON(`tips:${id}`, tips);

        if (match.ratingDate) {

            const ratings =
                (await store.get(`ratings:${id}`, { type: "json" })) || [];

            const rating = ratings.find(

                item => item.date === match.ratingDate

            );

            if (rating) {

                rating.tipped = true;

                await store.setJSON(`ratings:${id}`, ratings);

            }

        }

        return new Response(

            JSON.stringify({

                ok: true,
                matched: true,
                date: match.date,
                amount: match.amount

            }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("pix-webhook falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha no webhook",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/pix-webhook"

};

/* ==========================================================
   TipQR — Netlify Function
   Consulta se um reconhecimento (gorjeta) já foi confirmado.
   A tela do cliente consulta isso repetidamente enquanto
   espera a confirmação automática do pagamento.
========================================================== */

import { getStore } from "@netlify/blobs";

export default async (req) => {

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    const date = url.searchParams.get("date");

    if (!id || !date) {

        return new Response(

            JSON.stringify({ error: "id e date são obrigatórios" }),
            { status: 400, headers: { "Content-Type": "application/json" } }

        );

    }

    try {

        const store = getStore("tipqr", { consistency: "strong" });

        const tips = (await store.get(`tips:${id}`, { type: "json" })) || [];

        const entry = tips.find(item => item.date === Number(date));

        if (!entry) {

            return new Response(

                JSON.stringify({ status: "not_found" }),
                { headers: { "Content-Type": "application/json" } }

            );

        }

        return new Response(

            JSON.stringify({ status: entry.status || "confirmed" }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("pix-status falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha ao consultar status",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/pix-status"

};

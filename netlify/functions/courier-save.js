/* ==========================================================
   TipQR — Netlify Function
   Salva (ou atualiza) o perfil de um entregador na nuvem.
   Chamada pelo próprio entregador ao completar/editar o
   cadastro, PIX ou recompensas.
========================================================== */

import { getStore } from "@netlify/blobs";

export default async (req) => {

    if (req.method !== "POST") {

        return new Response("Método não permitido", { status: 405 });

    }

    try {

        const body = await req.json();

        if (!body.id) {

            return new Response(

                JSON.stringify({ error: "id é obrigatório" }),
                { status: 400, headers: { "Content-Type": "application/json" } }

            );

        }

        const store = getStore("tipqr", { consistency: "strong" });

        const existing = await store.get(`profile:${body.id}`, { type: "json" });

        const profile = {

            ...(existing || {}),
            ...body,
            updatedAt: Date.now()

        };

        await store.setJSON(`profile:${body.id}`, profile);

        return new Response(

            JSON.stringify({ ok: true }),
            { headers: { "Content-Type": "application/json" } }

        );

    }

    catch (error) {

        console.error("courier-save falhou:", error);

        return new Response(

            JSON.stringify({

                error: "Falha ao salvar",
                detail: String(error && error.message || error)

            }),
            { status: 500, headers: { "Content-Type": "application/json" } }

        );

    }

};

export const config = {

    path: "/api/courier-save"

};

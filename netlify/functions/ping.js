/* ==========================================================
   TipQR — Netlify Function
   Diagnóstico simples: não usa Blobs, só confirma que as
   funções em geral estão respondendo. Se isso falhar também,
   o problema é de roteamento/deploy, não do banco de dados.
========================================================== */

export default async (req) => {

    return new Response(

        JSON.stringify({

            ok: true,
            time: Date.now(),
            method: req.method

        }),
        { headers: { "Content-Type": "application/json" } }

    );

};

export const config = {

    path: "/api/ping"

};

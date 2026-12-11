/* ==========================================================
   TipQR — Netlify Function
   Diagnóstico simples: não usa Blobs, só confirma que as
   funções em geral estão respondendo.
========================================================== */

import { preflight, json } from "../lib/http.js";

export default async (req) => {

    const cors = preflight(req);

    if (cors) return cors;

    return json({

        ok: true,
        time: Date.now(),
        method: req.method

    }, 200, req);

};

export const config = {

    path: "/api/ping"

};

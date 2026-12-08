/* ==========================================================
   TipQR — Netlify Function
   Consulta o status de confirmação de um reconhecimento.
========================================================== */

import { json, fail, isValidId } from "../lib/http.js";
import { findTipByDate } from "../lib/repo.js";

export default async (req) => {

    const url = new URL(req.url);

    const id = url.searchParams.get("id");

    const date = url.searchParams.get("date");

    if (!isValidId(id) || !date) {

        return fail("id e date são obrigatórios", 400);

    }

    try {

        const entry = await findTipByDate(id, date);

        if (!entry) {

            return json({ status: "not_found" });

        }

        return json({ status: entry.status || "confirmed" });

    }

    catch (error) {

        console.error("pix-status falhou:", error);

        return fail("Falha ao consultar status", 500, error && error.message);

    }

};

export const config = {

    path: "/api/pix-status"

};

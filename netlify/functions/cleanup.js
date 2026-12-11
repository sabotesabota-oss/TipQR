/* ==========================================================
   TipQR — Scheduled / Maintenance Function
   Limpa registros expirados de rate: e dedup: no Blobs.
========================================================== */

import { cleanupExpiredKeys } from "../lib/repo.js";

export default async () => {

    const removed = await cleanupExpiredKeys();

    console.log(`Cleanup TipQR concluído: ${removed} chaves removidas.`);

    return new Response(JSON.stringify({ ok: true, removed }), {

        status: 200,
        headers: { "Content-Type": "application/json" }

    });

};

export const config = {

    schedule: "@daily"

};

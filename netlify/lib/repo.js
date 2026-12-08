/* ==========================================================
   TipQR — Repository Layer (@netlify/blobs)
   Único módulo que importa @netlify/blobs.
   Usa escrita atômica por registro (onlyIfNew / onlyIfMatch)
   mantendo leitura retrocompatível dos arrays antigos.
========================================================== */

import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";

const STORE_NAME = "tipqr";

function store() {

    return getStore(STORE_NAME, { consistency: "strong" });

}

/* ==========================================================
   Perfil
========================================================== */

export async function getProfile(id) {

    const s = store();

    const profile = await s.get(`profile:${id}`, { type: "json" });

    if (profile) return profile;

    const alias = await s.get(`alias:${id}`, { type: "json" });

    if (alias && alias.targetId) {

        return s.get(`profile:${alias.targetId}`, { type: "json" });

    }

    return null;

}

export async function saveProfile(id, profile) {

    const s = store();

    await s.setJSON(`profile:${id}`, profile);

    return profile;

}

/* ==========================================================
   Dedup / Idempotência (onlyIfNew)
========================================================== */

export async function claimIdempotency(key, meta = { at: Date.now() }) {

    const s = store();

    const res = await s.setJSON(`dedup:${key}`, meta, { onlyIfNew: true });

    return res && res.modified === true;

}

/* ==========================================================
   Avaliações (ratings)
========================================================== */

export async function listRatings(id) {

    const s = store();

    const legacyPromise = s.get(`ratings:${id}`, { type: "json" });

    const listPromise = s.list({ prefix: `rating:${id}:` });

    const [legacy, listed] = await Promise.all([legacyPromise, listPromise]);

    const itemEntries = await Promise.all(

        (listed?.blobs || []).map(b => s.get(b.key, { type: "json" }))

    );

    const merged = [...(legacy || []), ...itemEntries.filter(Boolean)];

    return merged.sort((a, b) => (a.date || 0) - (b.date || 0));

}

export async function addRating(id, stars, clientEventId = null) {

    const s = store();

    if (clientEventId) {

        const ok = await claimIdempotency(`rating:${id}:${clientEventId}`);

        if (!ok) {

            return { duplicate: true, entry: null };

        }

    }

    const uid = randomUUID();

    const entry = {

        uid,
        stars: Number(stars),
        date: Date.now(),
        tipped: false,
        schemaVersion: 2

    };

    await s.setJSON(`rating:${id}:${uid}`, entry, { onlyIfNew: true });

    return { duplicate: false, entry };

}

export async function updateRatingStars(id, date, stars) {

    const s = store();

    const listed = await s.list({ prefix: `rating:${id}:` });

    for (const b of (listed?.blobs || [])) {

        const res = await s.getWithMetadata(b.key, { type: "json" });

        if (res && res.data && res.data.date === Number(date)) {

            res.data.stars = Number(stars);

            await s.setJSON(b.key, res.data, { onlyIfMatch: res.etag });

            return res.data;

        }

    }

    const legacy = (await s.get(`ratings:${id}`, { type: "json" })) || [];

    const existing = legacy.find(item => item.date === Number(date));

    if (existing) {

        existing.stars = Number(stars);

        await s.setJSON(`ratings:${id}`, legacy);

        return existing;

    }

    return null;

}

export async function markRatingTipped(id, ratingDate) {

    if (!ratingDate) return;

    const s = store();

    const listed = await s.list({ prefix: `rating:${id}:` });

    for (const b of (listed?.blobs || [])) {

        const res = await s.getWithMetadata(b.key, { type: "json" });

        if (res && res.data && res.data.date === Number(ratingDate)) {

            res.data.tipped = true;

            await s.setJSON(b.key, res.data, { onlyIfMatch: res.etag });

            return;

        }

    }

    const legacy = (await s.get(`ratings:${id}`, { type: "json" })) || [];

    const match = legacy.find(item => item.date === Number(ratingDate));

    if (match) {

        match.tipped = true;

        await s.setJSON(`ratings:${id}`, legacy);

    }

}

/* ==========================================================
   Gorjetas (tips)
========================================================== */

export async function listTips(id) {

    const s = store();

    const legacyPromise = s.get(`tips:${id}`, { type: "json" });

    const listPromise = s.list({ prefix: `tip:${id}:` });

    const [legacy, listed] = await Promise.all([legacyPromise, listPromise]);

    const itemEntries = await Promise.all(

        (listed?.blobs || []).map(b => s.get(b.key, { type: "json" }))

    );

    const merged = [...(legacy || []), ...itemEntries.filter(Boolean)];

    return merged.sort((a, b) => (a.date || 0) - (b.date || 0));

}

export async function addTip(id, { stars, amount, ratingDate, pending, clientEventId }) {

    const s = store();

    if (clientEventId) {

        const ok = await claimIdempotency(`tip:${id}:${clientEventId}`);

        if (!ok) {

            return { duplicate: true, entry: null };

        }

    }

    const uid = randomUUID();

    const entry = {

        uid,
        stars: Number(stars),
        amount: Number(amount),
        date: Date.now(),
        status: pending ? "pending" : "confirmed",
        ratingDate: ratingDate || null,
        schemaVersion: 2

    };

    await s.setJSON(`tip:${id}:${uid}`, entry, { onlyIfNew: true });

    if (!pending && entry.ratingDate) {

        await markRatingTipped(id, entry.ratingDate);

    }

    return { duplicate: false, entry };

}

export async function findTipByDate(id, date) {

    const tips = await listTips(id);

    return tips.find(item => item.date === Number(date)) || null;

}

export async function confirmTipByDate(id, date, confirmedBy = "manual") {

    const s = store();

    const listed = await s.list({ prefix: `tip:${id}:` });

    for (const b of (listed?.blobs || [])) {

        const res = await s.getWithMetadata(b.key, { type: "json" });

        if (res && res.data && res.data.date === Number(date)) {

            res.data.status = "confirmed";

            res.data.confirmedAt = Date.now();

            res.data.confirmedBy = confirmedBy;

            await s.setJSON(b.key, res.data, { onlyIfMatch: res.etag });

            if (res.data.ratingDate) {

                await markRatingTipped(id, res.data.ratingDate);

            }

            return res.data;

        }

    }

    const legacy = (await s.get(`tips:${id}`, { type: "json" })) || [];

    const entry = legacy.find(item => item.date === Number(date));

    if (!entry) return null;

    entry.status = "confirmed";

    entry.confirmedAt = Date.now();

    entry.confirmedBy = confirmedBy;

    await s.setJSON(`tips:${id}`, legacy);

    if (entry.ratingDate) {

        await markRatingTipped(id, entry.ratingDate);

    }

    return entry;

}

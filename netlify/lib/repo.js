/* ==========================================================
   TipQR — Repository Layer (@netlify/blobs)
   Único módulo que importa @netlify/blobs.
========================================================== */

import { getStore } from "@netlify/blobs";
import { randomUUID, randomBytes } from "node:crypto";

const STORE_NAME = "tipqr";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const ALLOWED_PHOTO_MIMES = new Set([

    "image/jpeg",
    "image/png",
    "image/webp"

]);

function store() {

    return getStore(STORE_NAME, { consistency: "strong" });

}

export function generateInternalId() {

    return randomBytes(16).toString("hex");

}

export function generatePublicId() {

    return randomBytes(6).toString("hex");

}

export async function generateUniquePublicId() {

    const s = store();

    for (let i = 0; i < 6; i++) {

        const candidate = generatePublicId();

        const [existingAlias, existingProfile] = await Promise.all([

            s.get(`alias:${candidate}`, { type: "json" }),
            s.get(`profile:${candidate}`, { type: "json" })

        ]);

        if (!existingAlias && !existingProfile) {

            return candidate;

        }

    }

    return randomBytes(8).toString("hex");

}

function hasValidImageMagicBytes(mime, buf) {

    if (!buf || buf.length < 12) return false;

    if (mime === "image/jpeg") {

        return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

    }

    if (mime === "image/png") {

        return (
            buf[0] === 0x89 &&
            buf[1] === 0x50 &&
            buf[2] === 0x4e &&
            buf[3] === 0x47
        );

    }

    if (mime === "image/webp") {

        return (
            buf.subarray(0, 4).toString("ascii") === "RIFF" &&
            buf.subarray(8, 12).toString("ascii") === "WEBP"
        );

    }

    return false;

}

/* ==========================================================
   Rate Limit simples por janela de tempo
========================================================== */

export async function checkRateLimit(key, maxRequests = 60, windowMs = 60000) {

    const s = store();

    const now = Date.now();

    const record = await s.get(`rate:${key}`, { type: "json" });

    if (!record || (now - record.start) > windowMs) {

        await s.setJSON(`rate:${key}`, { start: now, count: 1 });

        return true;

    }

    if (record.count >= maxRequests) {

        return false;

    }

    record.count += 1;

    await s.setJSON(`rate:${key}`, record);

    return true;

}

/* ==========================================================
   Perfil & Aliases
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

export async function saveAlias(aliasId, targetId) {

    if (!aliasId || !targetId || aliasId === targetId) return false;

    const s = store();

    const res = await s.setJSON(`alias:${aliasId}`, { targetId }, { onlyIfNew: true });

    return Boolean(res && res.modified);

}

/* ==========================================================
   Foto separada em blob próprio (apenas JPEG, PNG, WebP)
========================================================== */

export async function savePhoto(id, dataUrl) {

    const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
        String(dataUrl || "").replace(/\s+/g, "")
    );

    if (!match) return false;

    const mime = match[1];

    const base64 = match[2];

    if (!ALLOWED_PHOTO_MIMES.has(mime)) return false;

    const buf = Buffer.from(base64, "base64");

    if (buf.length === 0 || buf.length > 90000) return false;

    if (!hasValidImageMagicBytes(mime, buf)) return false;

    const s = store();

    await s.setJSON(`photo:${id}`, {

        mime,
        base64,
        updatedAt: Date.now()

    });

    return true;

}

export async function getPhoto(id) {

    const s = store();

    return s.get(`photo:${id}`, { type: "json" });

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

/*
   clientDate: horário (em milissegundos) que o app do cliente usou
   para identificar essa avaliação. Se vier um valor razoável (até
   1 dia de diferença do horário do servidor), ele vira a "date" da
   avaliação. Assim, trocar a estrela depois e marcar "com gorjeta"
   passam a encontrar a avaliação certa.
*/

export async function addRating(id, stars, clientEventId = null, clientDate = null) {

    const s = store();

    if (clientEventId) {

        const ok = await claimIdempotency(`rating:${id}:${clientEventId}`);

        if (!ok) {

            return { duplicate: true, entry: null };

        }

    }

    const now = Date.now();

    const parsedDate = Number(clientDate);

    const date = (Number.isFinite(parsedDate) && Math.abs(now - parsedDate) <= ONE_DAY_MS)
        ? Math.round(parsedDate)
        : now;

    const uid = randomUUID();

    const entry = {

        uid,
        stars: Number(stars),
        date,
        tipped: false,
        schemaVersion: 2

    };

    await s.setJSON(`rating:${id}:${uid}`, entry, { onlyIfNew: true });

    await updateProfileStats(id);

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

            await updateProfileStats(id);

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

    await updateProfileStats(id);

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

            await updateProfileStats(id);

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

export async function deleteCourierData(id, publicId = "") {

    const s = store();

    const [ratingsListed, tipsListed] = await Promise.all([

        s.list({ prefix: `rating:${id}:` }),
        s.list({ prefix: `tip:${id}:` })

    ]);

    const keys = [

        `profile:${id}`,
        `photo:${id}`,
        `stats:${id}`,
        `ratings:${id}`,
        `tips:${id}`,
        ...(publicId ? [`alias:${publicId}`] : []),
        ...(ratingsListed?.blobs || []).map(b => b.key),
        ...(tipsListed?.blobs || []).map(b => b.key)

    ];

    await Promise.all(keys.map(k => s.delete(k).catch(() => {})));

    return true;

}

/* ==========================================================
   Estatísticas pré-calculadas
   Ficam num blob PRÓPRIO ("stats:<id>"), e não dentro do perfil.
   Assim, uma avaliação que chega ao mesmo tempo que o entregador
   salva o perfil nunca sobrescreve a chave PIX ou a foto.
========================================================== */

export async function getStats(id) {

    const s = store();

    return s.get(`stats:${id}`, { type: "json" });

}

export async function updateProfileStats(id) {

    const s = store();

    const profile = await s.get(`profile:${id}`, { type: "json" });

    if (!profile) return null;

    const [ratings, tips] = await Promise.all([

        listRatings(id),
        listTips(id)

    ]);

    const clean = ratings.filter(item => !item.tipped);

    const totalRatings = clean.length;

    const averageRating = totalRatings === 0
        ? 0
        : clean.reduce((sum, item) => sum + (Number(item.stars) || 0), 0) / totalRatings;

    const confirmedTips = tips.filter(item => (item.status || "confirmed") === "confirmed");

    const totalTips = confirmedTips.length;

    const totalAmount = Math.round(
        confirmedTips.reduce((sum, item) => sum + (Number(item.amount) || 0), 0) * 100
    ) / 100;

    const stats = {

        totalRatings,
        averageRating,
        totalTips,
        totalAmount,
        updatedAt: Date.now()

    };

    await s.setJSON(`stats:${id}`, stats);

    return stats;

}

export async function cleanupExpiredKeys({

    rateMaxAgeMs = 60 * 60 * 1000,
    dedupMaxAgeMs = 7 * 24 * 60 * 60 * 1000

} = {}) {

    const s = store();

    const now = Date.now();

    const [rateListed, dedupListed] = await Promise.all([

        s.list({ prefix: "rate:" }),
        s.list({ prefix: "dedup:" })

    ]);

    const toDelete = [];

    for (const b of (rateListed?.blobs || [])) {

        const rec = await s.get(b.key, { type: "json" });

        if (!rec || !rec.start || (now - rec.start) > rateMaxAgeMs) {

            toDelete.push(b.key);

        }

    }

    for (const b of (dedupListed?.blobs || [])) {

        const rec = await s.get(b.key, { type: "json" });

        if (!rec || !rec.at || (now - rec.at) > dedupMaxAgeMs) {

            toDelete.push(b.key);

        }

    }

    await Promise.all(toDelete.map(k => s.delete(k).catch(() => {})));

    return toDelete.length;

}

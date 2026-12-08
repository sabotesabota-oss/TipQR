/* ==========================================================
   TipQR — HTTP & Security Helpers (Netlify Functions)
========================================================== */

import { createHash, timingSafeEqual } from "node:crypto";

const JSON_HEADERS = {

    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff"

};

export function json(data, status = 200) {

    return new Response(JSON.stringify(data), {

        status,
        headers: JSON_HEADERS

    });

}

export function fail(error, status = 400, detail = null) {

    const body = detail ? { error, detail: String(detail) } : { error };

    return json(body, status);

}

export function getBearer(req) {

    const auth = req.headers.get("authorization") || "";

    if (!auth.toLowerCase().startsWith("bearer ")) return "";

    return auth.slice(7).trim();

}

export function sha256(value) {

    return createHash("sha256").update(String(value || "")).digest("hex");

}

export function timingSafeEqualStr(a, b) {

    const bufA = Buffer.from(String(a || ""), "utf8");

    const bufB = Buffer.from(String(b || ""), "utf8");

    if (bufA.length !== bufB.length || bufA.length === 0) return false;

    return timingSafeEqual(bufA, bufB);

}

export function getClientIp(req) {

    return (
        req.headers.get("x-nf-client-connection-ip") ||
        (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
        "unknown"
    );

}

export function isValidId(id) {

    return typeof id === "string" && /^[a-zA-Z0-9_-]{4,32}$/.test(id);

}

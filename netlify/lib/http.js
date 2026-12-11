/* ==========================================================
   TipQR — HTTP, CORS & Security Helpers (Netlify Functions)
========================================================== */

import { createHash, timingSafeEqual } from "node:crypto";

const BASE_JSON_HEADERS = {

    "Content-Type": "application/json",
    "X-Content-Type-Options": "nosniff"

};

const STATIC_ALLOWED_ORIGINS = new Set([

    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
    "http://localhost:8888",
    "http://127.0.0.1:8888"

]);

function isAllowedOrigin(origin) {

    if (!origin) return false;

    if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;

    if (process.env.URL && origin === process.env.URL) return true;

    if (process.env.DEPLOY_PRIME_URL && origin === process.env.DEPLOY_PRIME_URL) return true;

    try {

        const parsed = new URL(origin);

        if (parsed.protocol === "https:" && parsed.hostname.endsWith(".netlify.app")) {

            return true;

        }

    }

    catch {

        return false;

    }

    return false;

}

export function getCorsHeaders(req) {

    const origin = req?.headers?.get("origin") || "";

    if (!isAllowedOrigin(origin)) {

        return {};

    }

    return {

        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Webhook-Secret",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"

    };

}

export function preflight(req) {

    if (req?.method === "OPTIONS") {

        return new Response(null, {

            status: 204,
            headers: getCorsHeaders(req)

        });

    }

    return null;

}

export function json(data, status = 200, req = null) {

    return new Response(JSON.stringify(data), {

        status,
        headers: {

            ...BASE_JSON_HEADERS,
            ...getCorsHeaders(req)

        }

    });

}

export function fail(error, status = 400, req = null) {

    return json({ error }, status, req);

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

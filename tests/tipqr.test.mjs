import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { getCorsHeaders, isValidId, sha256, timingSafeEqualStr } from "../netlify/lib/http.js";

/* ==========================================================
   Servidor em memória compatível com @netlify/blobs
========================================================== */

const blobs = new Map();
let etagCounter = 0;

function startMockBlobsServer() {
    const server = http.createServer((req, res) => {
        const url = new URL(req.url, "http://127.0.0.1");
        const prefixPath = "/test-site/site:tipqr";

        if (req.method === "GET" && url.pathname === prefixPath) {
            const prefix = url.searchParams.get("prefix") || "";
            const matched = [];
            for (const [key, entry] of blobs.entries()) {
                if (key.startsWith(prefix)) {
                    matched.push({ key, etag: entry.etag });
                }
            }
            res.writeHead(200, { "content-type": "application/json" });
            return res.end(JSON.stringify({ blobs: matched }));
        }

        const key = decodeURIComponent(url.pathname.slice(prefixPath.length + 1));

        if (req.method === "GET") {
            const entry = blobs.get(key);
            if (!entry) {
                res.writeHead(404);
                return res.end();
            }
            res.writeHead(200, {
                "content-type": "application/json",
                etag: entry.etag
            });
            return res.end(entry.body);
        }

        if (req.method === "PUT") {
            const chunks = [];
            req.on("data", c => chunks.push(c));
            req.on("end", () => {
                const body = Buffer.concat(chunks).toString("utf8");
                const existing = blobs.get(key);
                const ifNoneMatch = req.headers["if-none-match"];
                const ifMatch = req.headers["if-match"];

                if (ifNoneMatch === "*" && existing) {
                    res.writeHead(412, { "content-type": "application/json" });
                    return res.end(JSON.stringify({ modified: false }));
                }
                if (ifMatch && (!existing || existing.etag !== ifMatch)) {
                    res.writeHead(412, { "content-type": "application/json" });
                    return res.end(JSON.stringify({ modified: false }));
                }

                etagCounter += 1;
                const etag = `"etag-${etagCounter}"`;
                blobs.set(key, { body, etag });
                res.writeHead(200, { "content-type": "application/json", etag });
                res.end(JSON.stringify({ modified: true }));
            });
            return;
        }

        if (req.method === "DELETE") {
            blobs.delete(key);
            res.writeHead(204);
            return res.end();
        }

        res.writeHead(404);
        res.end();
    });

    return new Promise(resolve => {
        server.listen(0, "127.0.0.1", () => {
            const { port } = server.address();
            process.env.NETLIFY_BLOBS_CONTEXT = Buffer.from(JSON.stringify({
                edgeURL: `http://127.0.0.1:${port}`,
                token: "test-token",
                siteID: "test-site"
            })).toString("base64");
            resolve(server);
        });
    });
}

let mockServer;
let courierGet;
let ratingSubmit;
let tipSubmit;
let repo;

test.before(async () => {
    mockServer = await startMockBlobsServer();
    ({ default: courierGet } = await import("../netlify/functions/courier-get.js"));
    ({ default: ratingSubmit } = await import("../netlify/functions/rating-submit.js"));
    ({ default: tipSubmit } = await import("../netlify/functions/tip-submit.js"));
    repo = await import("../netlify/lib/repo.js");
});

test.after(() => {
    mockServer?.close();
});

function normalizePhone(key) {
    const digits = (key || "").replace(/\D/g, "");
    const local = digits.length > 11 ? digits.replace(/^55/, "") : digits;
    return `+55${local}`;
}

test("DDD 55 (RS) não é removido em telefones de 10 ou 11 dígitos", () => {
    assert.equal(normalizePhone("(55) 99999-9999"), "+5555999999999");
    assert.equal(normalizePhone("55999999999"), "+5555999999999");
    assert.equal(normalizePhone("(55) 3222-1234"), "+555532221234");
    assert.equal(normalizePhone("+55 55 99999-9999"), "+5555999999999");
    assert.equal(normalizePhone("+55 11 99999-9999"), "+5511999999999");
    assert.equal(normalizePhone("(11) 99999-9999"), "+5511999999999");
});

test("CORS libera origens do APK Capacitor e bloqueia origens desconhecidas", () => {
    const makeReq = (origin) => ({
        headers: { get: (k) => (k.toLowerCase() === "origin" ? origin : "") }
    });

    const apkHeaders = getCorsHeaders(makeReq("https://localhost"));
    assert.equal(apkHeaders["Access-Control-Allow-Origin"], "https://localhost");

    const capHeaders = getCorsHeaders(makeReq("capacitor://localhost"));
    assert.equal(capHeaders["Access-Control-Allow-Origin"], "capacitor://localhost");

    const evilHeaders = getCorsHeaders(makeReq("https://evil.example.com"));
    assert.equal(evilHeaders["Access-Control-Allow-Origin"], undefined);
});

test("isValidId aceita IDs válidos e rejeita payloads maliciosos", () => {
    assert.equal(isValidId("abc123"), true);
    assert.equal(isValidId("a".repeat(32)), true);
    assert.equal(isValidId("ab"), false);
    assert.equal(isValidId("../etc/passwd"), false);
    assert.equal(isValidId("id com espaco"), false);
});

test("sha256 e timingSafeEqualStr comparam tokens com segurança", () => {
    const hash = sha256("meu-token-secreto");
    assert.equal(timingSafeEqualStr(hash, sha256("meu-token-secreto")), true);
    assert.equal(timingSafeEqualStr(hash, sha256("outro-token")), false);
    assert.equal(timingSafeEqualStr("", ""), false);
});

test("courier-get devolve id igual ao publicId e nunca expõe campos secretos", async () => {
    blobs.clear();
    const internalId = "internal0123456789abcdef01234567";
    const publicId = "pub998877aabb";

    await repo.saveProfile(internalId, {
        id: internalId,
        publicId,
        name: "João Silva",
        pixKey: "joao@pix.com",
        pixKeyType: "email",
        ownerTokenHash: sha256("token-secreto"),
        recoveryHash: sha256("ABCD-1234"),
        webhookSecret: "wh-secreto"
    });
    await repo.saveAlias(publicId, internalId);

    const req = new Request(`https://tipqrc.netlify.app/api/courier-get?id=${publicId}`, {
        headers: { "x-nf-client-connection-ip": "10.0.0.1" }
    });
    const res = await courierGet(req);
    assert.equal(res.status, 200);
    const data = await res.json();

    assert.equal(data.profile.id, publicId);
    assert.equal(data.profile.publicId, publicId);
    assert.equal(data.profile.ownerTokenHash, undefined);
    assert.equal(data.profile.recoveryHash, undefined);
    assert.equal(data.profile.webhookSecret, undefined);
});

test("avaliar com publicId grava no id interno, atualiza estrela na mesma avaliação, marca tipped e não altera o blob do perfil", async () => {
    blobs.clear();
    const internalId = "internalabcdef0123456789abcdef01";
    const publicId = "pub1122334455";
    const initialProfile = {
        id: internalId,
        publicId,
        name: "Maria Souza",
        pixKey: "12345678901",
        pixKeyType: "cpf",
        ownerTokenHash: sha256("token-maria"),
        recoveryHash: sha256("WXYZ-9876"),
        updatedAt: 1700000000000
    };

    await repo.saveProfile(internalId, initialProfile);
    await repo.saveAlias(publicId, internalId);

    const profileBefore = blobs.get(`profile:${internalId}`).body;
    const ratingDate = Date.now();

    // 1. Avaliar usando o código público (publicId) com a date do app
    const res1 = await ratingSubmit(new Request("https://tipqrc.netlify.app/api/rating-submit", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-nf-client-connection-ip": "10.0.0.2"
        },
        body: JSON.stringify({
            id: publicId,
            stars: 3,
            date: ratingDate,
            clientEventId: "evt-1"
        })
    }));
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.date, ratingDate);

    // Gravou no id interno (não no publicId)
    const internalRatings = await repo.listRatings(internalId);
    const publicRatings = await repo.listRatings(publicId);
    assert.equal(internalRatings.length, 1);
    assert.equal(internalRatings[0].stars, 3);
    assert.equal(publicRatings.length, 0);

    // 2. Trocar a estrela na mesma avaliação
    const res2 = await ratingSubmit(new Request("https://tipqrc.netlify.app/api/rating-submit", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-nf-client-connection-ip": "10.0.0.2"
        },
        body: JSON.stringify({
            id: publicId,
            stars: 5,
            date: ratingDate,
            clientEventId: "evt-2"
        })
    }));
    assert.equal(res2.status, 200);

    const afterStarChange = await repo.listRatings(internalId);
    assert.equal(afterStarChange.length, 1);
    assert.equal(afterStarChange[0].stars, 5);
    assert.equal(afterStarChange[0].date, ratingDate);

    // 3. Gorjeta confirmada marca a avaliação como tipped
    const tipRes = await tipSubmit(new Request("https://tipqrc.netlify.app/api/tip-submit", {
        method: "POST",
        headers: {
            "content-type": "application/json",
            "x-nf-client-connection-ip": "10.0.0.2"
        },
        body: JSON.stringify({
            id: publicId,
            stars: 5,
            amount: 3.0,
            ratingDate,
            pending: false,
            clientEventId: "tip-1"
        })
    }));
    assert.equal(tipRes.status, 200);

    const afterTip = await repo.listRatings(internalId);
    assert.equal(afterTip.length, 1);
    assert.equal(afterTip[0].tipped, true);

    // 4. Avaliar e gorjeta não alteraram o blob do perfil
    const profileAfter = blobs.get(`profile:${internalId}`).body;
    assert.equal(profileAfter, profileBefore);

    // Estatísticas foram gravadas em stats:<internalId>
    const stats = await repo.getStats(internalId);
    assert.equal(stats.totalTips, 1);
    assert.equal(stats.totalAmount, 3);
    assert.equal(stats.totalRatings, 0);
});

test("CloudService.resolvePhotoUrl resolve /api/courier-photo para API_BASE no APK e preserva PWA e data URLs", async () => {
    const { default: CloudService } = await import("../services/cloud.service.js");

    const prevWindow = globalThis.window;
    try {
        // Modo APK (API_BASE absoluto)
        globalThis.window = {
            TipQR: { Config: { NETWORK: { API_BASE: "https://tipqrc.netlify.app/api" } } }
        };
        assert.equal(
            CloudService.resolvePhotoUrl("/api/courier-photo?id=abc123"),
            "https://tipqrc.netlify.app/api/courier-photo?id=abc123"
        );
        assert.equal(
            CloudService.resolvePhotoUrl("data:image/jpeg;base64,/9j/4AAQ"),
            "data:image/jpeg;base64,/9j/4AAQ"
        );

        // Modo PWA (API_BASE relativo)
        globalThis.window = {
            TipQR: { Config: { NETWORK: { API_BASE: "/api" } } }
        };
        assert.equal(
            CloudService.resolvePhotoUrl("/api/courier-photo?id=abc123"),
            "/api/courier-photo?id=abc123"
        );
        assert.equal(CloudService.resolvePhotoUrl(""), "");
        assert.equal(CloudService.resolvePhotoUrl(null), "");
    } finally {
        if (prevWindow === undefined) {
            delete globalThis.window;
        } else {
            globalThis.window = prevWindow;
        }
    }
});

test("SessionService.resolveCourier preserva ratings: null quando servidor retorna null", async () => {
    const { default: SessionService } = await import("../services/session.service.js");

    const prevLocation = globalThis.location;
    try {
        globalThis.location = new URL("https://tipqrc.netlify.app/?avaliar=1&id=pub123456");

        const fakeProfileService = {
            get: () => null,
            peek: () => null
        };
        const fakeCloudService = {
            getCourier: async () => ({
                profile: { id: "pub123456", name: "Carlos", totalRatings: 12, averageRating: 4.8 },
                ratings: null,
                tips: null
            })
        };

        const resolved = await SessionService.resolveCourier(fakeProfileService, fakeCloudService);
        assert.equal(resolved.source, "cloud");
        assert.equal(resolved.ratings, null);
        assert.equal(resolved.tips, null);
        assert.equal(resolved.profile.totalRatings, 12);
        assert.equal(resolved.profile.averageRating, 4.8);
    } finally {
        if (prevLocation === undefined) {
            delete globalThis.location;
        } else {
            globalThis.location = prevLocation;
        }
    }
});

test("Summary.deleteAccount só limpa dados locais após confirmação do servidor", async () => {
    const { default: Summary } = await import("../pages/summary/summary.js");
    const { default: CloudService } = await import("../services/cloud.service.js");
    const { default: ProfileService } = await import("../services/profile.service.js");

    const prevConfirm = globalThis.confirm;
    const prevDocument = globalThis.document;
    const prevLocalStorage = globalThis.localStorage;
    const prevTipQR = globalThis.TipQR;
    const prevDeleteCourier = CloudService.deleteCourier;
    const prevReset = ProfileService.reset;
    const prevLastError = CloudService.lastError;

    const store = new Map([
        ["tipqr_profile", JSON.stringify({ id: "id123456", authToken: "tok" })],
        ["tipqr_outbox", "[]"],
        ["tipqr_known_confirmed_tips", "[]"]
    ]);
    let resetCalled = 0;
    let navigatedTo = null;
    let lastToast = "";

    try {
        globalThis.confirm = () => true;
        globalThis.document = { getElementById: () => null };
        globalThis.localStorage = {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => store.set(k, String(v)),
            removeItem: (k) => store.delete(k)
        };
        globalThis.TipQR = {
            UI: { showToast: (msg) => { lastToast = msg; } },
            Router: { go: (route) => { navigatedTo = route; } }
        };
        ProfileService.reset = () => { resetCalled += 1; };

        // 1. Falha no servidor: não apaga local, não reseta, não navega
        Summary.profile = { id: "id123456", authToken: "tok" };
        CloudService.lastError = { path: "/courier-delete", status: 500, detail: "erro" };
        CloudService.deleteCourier = async () => null;

        await Summary.deleteAccount();

        assert.equal(store.has("tipqr_profile"), true);
        assert.equal(resetCalled, 0);
        assert.equal(navigatedTo, null);
        assert.match(lastToast, /Não foi possível excluir/);

        // 2. Sucesso no servidor: limpa local, reseta e volta para register
        CloudService.lastError = null;
        CloudService.deleteCourier = async () => ({ ok: true, deleted: true });

        await Summary.deleteAccount();

        assert.equal(store.has("tipqr_profile"), false);
        assert.equal(store.has("tipqr_outbox"), false);
        assert.equal(store.has("tipqr_known_confirmed_tips"), false);
        assert.equal(resetCalled, 1);
        assert.equal(navigatedTo, "register");
        assert.equal(lastToast, "Conta excluída com sucesso.");
    } finally {
        globalThis.confirm = prevConfirm;
        globalThis.document = prevDocument;
        globalThis.localStorage = prevLocalStorage;
        globalThis.TipQR = prevTipQR;
        CloudService.deleteCourier = prevDeleteCourier;
        ProfileService.reset = prevReset;
        CloudService.lastError = prevLastError;
    }
});

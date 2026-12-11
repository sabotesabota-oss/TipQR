import test from "node:test";
import assert from "node:assert/strict";
import { getCorsHeaders, isValidId, sha256, timingSafeEqualStr } from "../netlify/lib/http.js";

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

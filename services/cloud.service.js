/* ==========================================================
   TipQR
   Cloud Service
   Fala com as Netlify Functions (ou backend configurado em
   TipQR.Config.NETWORK.API_BASE). Inclui fila de retentativa
   (outbox) para não perder avaliações/gorjetas em rede ruim.
========================================================== */

const OUTBOX_KEY = "tipqr_outbox";

const CloudService = {

    TIMEOUT: 6000,

    lastError: null,

    getBase() {

        return (globalThis.window?.TipQR?.Config?.NETWORK?.API_BASE) || "/api";

    },

    resolvePhotoUrl(photo) {

        if (!photo || typeof photo !== "string") return "";

        if (photo.startsWith("/api/")) {

            const base = this.getBase().replace(/\/+$/, "");

            return `${base}${photo.slice(4)}`;

        }

        return photo;

    },

    async request(path, options = {}) {

        const controller = new AbortController();

        const timer = setTimeout(

            () => controller.abort(),
            this.TIMEOUT

        );

        try {

            const headers = {

                "Content-Type": "application/json",
                ...(options.headers || {})

            };

            const response = await fetch(`${this.getBase()}${path}`, {

                ...options,

                signal: controller.signal,

                headers

            });

            clearTimeout(timer);

            if (!response.ok) {

                let detail = "";

                try {

                    const text = await response.text();

                    try {

                        const parsed = JSON.parse(text);

                        detail = parsed.detail || parsed.error || text;

                    }

                    catch {

                        detail = text;

                    }

                }

                catch {}

                this.lastError = {

                    path,
                    status: response.status,
                    detail: String(detail).slice(0, 200)

                };

                console.warn(

                    `TipQR: nuvem respondeu ${response.status} (${path})`,
                    detail

                );

                return null;

            }

            this.lastError = null;

            return await response.json();

        }

        catch (error) {

            clearTimeout(timer);

            this.lastError = {

                path,
                status: 0,
                detail: `${error.name}: ${error.message}`

            };

            console.warn(

                `TipQR: falha ao falar com a nuvem (${path})`,
                error

            );

            return null;

        }

    },

    authHeaders(token) {

        return token ? { Authorization: `Bearer ${token}` } : {};

    },

    getOutbox() {

        try {

            return JSON.parse(localStorage.getItem(OUTBOX_KEY) || "[]");

        }

        catch {

            return [];

        }

    },

    saveOutbox(list) {

        try {

            localStorage.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-30)));

        }

        catch {}

    },

    enqueueOutbox(path, body) {

        const list = this.getOutbox();

        list.push({ path, body, createdAt: Date.now() });

        this.saveOutbox(list);

    },

    async flushOutbox() {

        const list = this.getOutbox();

        if (!list.length) return;

        const remaining = [];

        for (const item of list) {

            const res = await this.request(item.path, {

                method: "POST",
                body: JSON.stringify(item.body)

            });

            if (!res) {

                remaining.push(item);

            }

        }

        this.saveOutbox(remaining);

    },

    ping() {

        return this.request("/ping");

    },

    async saveCourier(profile) {

        const res = await this.request("/courier-save", {

            method: "POST",
            headers: this.authHeaders(profile?.authToken),
            body: JSON.stringify(profile)

        });

        if (res && res.ok && profile) {

            let changed = false;

            if (res.publicId && profile.publicId !== res.publicId) {

                profile.publicId = res.publicId;

                changed = true;

            }

            if (res.photo && profile.photo !== res.photo) {

                profile.photo = res.photo;

                changed = true;

            }

            if (changed) {

                try {

                    localStorage.setItem("tipqr_profile", JSON.stringify(profile));

                }

                catch {}

            }

        }

        return res;

    },

    getCourier(id, authToken = "") {

        return this.request(

            `/courier-get?id=${encodeURIComponent(id)}`,
            { headers: this.authHeaders(authToken) }

        );

    },

    async submitRating(id, stars, date = null, clientEventId = null) {

        const payload = { id, stars, date, clientEventId };

        const res = await this.request("/rating-submit", {

            method: "POST",
            body: JSON.stringify(payload)

        });

        if (!res) {

            this.enqueueOutbox("/rating-submit", payload);

        }

        return res;

    },

    async submitTip(id, stars, amount, ratingDate, pending = false, clientEventId = null) {

        const payload = { id, stars, amount, ratingDate, pending, clientEventId };

        const res = await this.request("/tip-submit", {

            method: "POST",
            body: JSON.stringify(payload)

        });

        if (!res && !pending) {

            this.enqueueOutbox("/tip-submit", payload);

        }

        return res;

    },

    checkPixStatus(id, date) {

        return this.request(

            `/pix-status?id=${encodeURIComponent(id)}&date=${date}`

        );

    },

    testWebhook(id, secret) {

        return this.request("/pix-webhook", {

            method: "POST",
            body: JSON.stringify({ id, secret, test: true })

        });

    },

    confirmTipManually(id, date, authToken = "") {

        return this.request("/pix-confirm", {

            method: "POST",
            headers: this.authHeaders(authToken),
            body: JSON.stringify({ id, date })

        });

    }

    ,deleteCourier(id, authToken = "") {

        return this.request("/courier-delete", {

            method: "POST",
            headers: this.authHeaders(authToken),
            body: JSON.stringify({ id })

        });

    },

    registerDevice(id, fcmToken, authToken = "") {

        return this.request("/device-register", {

            method: "POST",
            headers: this.authHeaders(authToken),
            body: JSON.stringify({ id, fcmToken })

        });

    }

};

export default CloudService;

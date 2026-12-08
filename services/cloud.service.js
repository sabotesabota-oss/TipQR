/* ==========================================================
   TipQR
   Cloud Service
   Fala com as Netlify Functions (perfil/avaliações/gorjetas
   compartilhados entre aparelhos). Se a nuvem não estiver
   disponível (offline, ou rodando sem "netlify dev"/deploy),
   tudo aqui falha em silêncio e devolve null — o app inteiro
   continua funcionando só com os dados locais.
========================================================== */

const CloudService = {

    BASE: "/api",

    TIMEOUT: 6000,

    lastError: null,

    async request(path, options = {}) {

        const controller = new AbortController();

        const timer = setTimeout(

            () => controller.abort(),
            this.TIMEOUT

        );

        try {

            const response = await fetch(`${this.BASE}${path}`, {

                ...options,

                signal: controller.signal,

                headers: {

                    "Content-Type": "application/json",
                    ...(options.headers || {})

                }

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

    /* ======================================================
       Teste simples de conexão (não usa banco de dados) —
       ajuda a saber se o problema é geral ou só do banco
    ====================================================== */

    ping() {

        return this.request("/ping");

    },

    /* ======================================================
       Perfil do entregador
    ====================================================== */

    saveCourier(profile) {

        return this.request("/courier-save", {

            method: "POST",
            body: JSON.stringify(profile)

        });

    },

    getCourier(id) {

        return this.request(

            `/courier-get?id=${encodeURIComponent(id)}`

        );

    },

    /* ======================================================
       Avaliações e reconhecimentos
    ====================================================== */

    submitRating(id, stars, date = null) {

        return this.request("/rating-submit", {

            method: "POST",
            body: JSON.stringify({ id, stars, date })

        });

    },

    submitTip(id, stars, amount, ratingDate, pending = false) {

        return this.request("/tip-submit", {

            method: "POST",
            body: JSON.stringify({ id, stars, amount, ratingDate, pending })

        });

    },

    /* ======================================================
       Confirmação automática de PIX
    ====================================================== */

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

    confirmTipManually(id, date) {

        return this.request("/pix-confirm", {

            method: "POST",
            body: JSON.stringify({ id, date })

        });

    }

};

export default CloudService;

/* ==========================================================
   TipQR
   Session Service
   Diferencia quem abre o app direto (entregador) de quem
   entra por um QR Code (cliente avaliando um atendimento).
========================================================== */

const PARAM = "avaliar";

const SessionService = {

    /* ======================================================
       true quando o app foi aberto a partir de um QR Code
       de um entregador (link com ?avaliar=1&id=...)
    ====================================================== */

    isCustomer() {

        const params = new URLSearchParams(location.search);

        return params.get(PARAM) === "1";

    },

    /* ======================================================
       ID do entregador vindo do link do QR Code
    ====================================================== */

    getCourierId() {

        return new URLSearchParams(location.search).get("id") || "";

    },

    /* ======================================================
       Monta o link do QR Code — só precisa do ID, porque os
       dados completos (nome, foto, PIX, recompensas) agora
       ficam na nuvem e são buscados por quem escanear
    ====================================================== */

    buildCourierLink(profile) {

        const params = new URLSearchParams();

        params.set(PARAM, "1");

        params.set("id", profile.id || "");

        return `${location.origin}${location.pathname}?${params.toString()}`;

    },

    /* ======================================================
       Compatibilidade com QR Codes antigos (gerados antes da
       nuvem existir), que ainda trazem os dados embutidos
       no próprio link
    ====================================================== */

    getLegacyCourierFromUrl() {

        const params = new URLSearchParams(location.search);

        if (!params.get("nome")) return null;

        return {

            id: params.get("id") || "",
            name: params.get("nome") || "",
            city: params.get("cidade") || "",
            vehicle: params.get("veiculo") || "",
            photo: params.get("foto") || "",
            pixKey: params.get("pix") || "",
            pixKeyType: params.get("pixtipo") || "",

            rewards: {

                1: Number(params.get("r1")) || 1.00,
                2: Number(params.get("r2")) || 1.50,
                3: Number(params.get("r3")) || 2.00,
                4: Number(params.get("r4")) || 2.50,
                5: Number(params.get("r5")) || 3.00

            }

        };

    },

    /* ======================================================
       Resolve os dados do entregador pra tela de avaliação:

       1. Nuvem (dados completos, de todos os aparelhos)
       2. Perfil local (se for o próprio entregador testando
          o QR dele, no mesmo aparelho)
       3. Link antigo (QR gerado antes da nuvem existir)
       4. Não encontrado
    ====================================================== */

    async resolveCourier(ProfileService, CloudService) {

        if (!this.isCustomer()) {

            return {

                source: "local",
                profile: ProfileService.get(),
                ratings: null,
                tips: null

            };

        }

        const id = this.getCourierId();

        if (id) {

            const cloud = await CloudService.getCourier(id);

            if (cloud && cloud.profile) {

                return {

                    source: "cloud",
                    profile: cloud.profile,
                    ratings: cloud.ratings || [],
                    tips: cloud.tips || []

                };

            }

        }

        const local = ProfileService.peek();

        if (local && local.id && id && local.id === id) {

            return {

                source: "local-fallback",
                profile: local,
                ratings: null,
                tips: null

            };

        }

        const legacy = this.getLegacyCourierFromUrl();

        if (legacy) {

            return {

                source: "url-legacy",
                profile: legacy,
                ratings: null,
                tips: null

            };

        }

        return { source: "none", profile: null, ratings: null, tips: null };

    },

    /* ======================================================
       Guarda o resultado já resolvido (nesta aba) pra outras
       telas (avaliação, reconhecimento, pix) não precisarem
       buscar de novo na nuvem a cada passo
    ====================================================== */

    cacheResolvedCourier(resolved) {

        try {

            sessionStorage.setItem(

                "tipqr_resolved_courier",
                JSON.stringify(resolved)

            );

        }

        catch {}

    },

    getCachedCourier() {

        try {

            const raw = sessionStorage.getItem("tipqr_resolved_courier");

            return raw ? JSON.parse(raw) : null;

        }

        catch {

            return null;

        }

    }

};

export default SessionService;

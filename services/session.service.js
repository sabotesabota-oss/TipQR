/* ==========================================================
   TipQR
   Session Service
   Diferencia quem abre o app direto (entregador) de quem
   entra por um QR Code (cliente avaliando um atendimento).
========================================================== */

const PARAM = "avaliar";

const SessionService = {

    isCustomer() {

        const params = new URLSearchParams(location.search);

        return params.get(PARAM) === "1";

    },

    getCourierId() {

        return new URLSearchParams(location.search).get("id") || "";

    },

    buildCourierLink(profile) {

        const params = new URLSearchParams();

        params.set(PARAM, "1");

        params.set("id", profile.publicId || profile.id || "");

        const base =
            (window.TipQR?.Config?.NETWORK?.PUBLIC_BASE_URL) ||
            `${location.origin}${location.pathname}`;

        return `${base}?${params.toString()}`;

    },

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
            isLegacy: true,

            rewards: {

                1: Number(params.get("r1")) || 1.00,
                2: Number(params.get("r2")) || 1.50,
                3: Number(params.get("r3")) || 2.00,
                4: Number(params.get("r4")) || 2.50,
                5: Number(params.get("r5")) || 3.00

            }

        };

    },

    async resolveCourier(ProfileService, CloudService) {

        if (!this.isCustomer()) {

            const localProfile = ProfileService.get();

            return {

                source: "local",
                profile: localProfile,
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
                    ratings: cloud.ratings ?? null,
                    tips: cloud.tips ?? null

                };

            }

        }

        const local = ProfileService.peek();

        if (local && local.id && id && (local.id === id || local.publicId === id)) {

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

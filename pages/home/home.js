/* ==========================================================
   TipQR
   Home
========================================================== */

import StorageService from "../../services/storage.service.js";
import ProfileService from "../../services/profile.service.js";
import SessionService from "../../services/session.service.js";
import CloudService from "../../services/cloud.service.js";
import RatingService from "../../services/rating.service.js";
import ReputationService from "../../services/reputation.service.js";

const COOLDOWN_MS = 60 * 1000;

const Home = {

    rating: 0,

    stars: [],

    button: null,

    courier: null,

    courierId: "",

    pendingDate: null,

    /* ======================================================
       Inicialização
    ====================================================== */

    async init() {

        this.stars = document.querySelectorAll(".star");

        this.button = document.getElementById("continueButton");

        this.bindEvents();

        await this.resolveAndRender();

    },

    /* ======================================================
       Resolve os dados do entregador (nuvem, aparelho local
       ou link antigo) e mostra a tela correspondente
    ====================================================== */

    async resolveAndRender() {

        const loading = document.getElementById("homeLoading");

        const notFound = document.getElementById("homeNotFound");

        const cooldown = document.getElementById("homeCooldown");

        const content = document.getElementById("homeContent");

        const isRemote = SessionService.isCustomer();

        if (isRemote) {

            loading.hidden = false;

        }

        const resolved = await SessionService.resolveCourier(

            ProfileService,
            CloudService

        );

        SessionService.cacheResolvedCourier(resolved);

        loading.hidden = true;

        if (!resolved.profile) {

            notFound.hidden = false;

            return;

        }

        this.courier = resolved.profile;

        this.courierId = this.courier.id || "";

        /* evita avaliações repetidas em sequência (por engano
           ou de má-fé) — só bloqueia quando é de fato outro
           cliente escaneando, não o próprio entregador testando */

        if (isRemote && this.isOnCooldown()) {

            cooldown.hidden = false;

            return;

        }

        content.hidden = false;

        this.renderProfile(resolved);

    },

    /* ======================================================
       Cooldown de reavaliação (1 minuto)
    ====================================================== */

    isOnCooldown() {

        if (!this.courierId) return false;

        const last = localStorage.getItem(

            `tipqr_last_rated_${this.courierId}`

        );

        if (!last) return false;

        return (Date.now() - Number(last)) < COOLDOWN_MS;

    },

    markCooldown() {

        if (!this.courierId) return;

        localStorage.setItem(

            `tipqr_last_rated_${this.courierId}`,
            String(Date.now())

        );

    },

    /* ======================================================
       Mostra os dados do entregador
    ====================================================== */

    renderProfile(resolved) {

        const title = document.getElementById("ratingTitle");

        const name = document.getElementById("courierName");

        const meta = document.getElementById("courierMeta");

        const photo = document.getElementById("courierPhoto");

        const badge = document.getElementById("courierRatingBadge");

        const courierName = this.courier.name || "Entregador TipQR";

        title.textContent = `Como foi sua experiência com ${courierName}?`;

        name.textContent = courierName;

        meta.textContent = [this.courier.vehicle, this.courier.city]

            .filter(Boolean)

            .join(" • ") || "TipQR";

        if (this.courier.photo) {

            photo.src = this.courier.photo;

        }

        photo.onerror = () => {

            photo.onerror = null;

            photo.src = "assets/images/avatar.png";

        };

        /* nota só aparece com pelo menos 20 avaliações (regra
           igual pro entregador e pro cliente) */

        const totalRatings = resolved.ratings

            ? resolved.ratings.filter(item => !item.tipped).length

            : (this.courier.totalRatings || 0);

        const averageRating = resolved.ratings

            ? this.averageFrom(resolved.ratings)

            : (this.courier.averageRating || 0);

        const level = ReputationService.getLevel(totalRatings);

        badge.textContent = level.showRating

            ? `⭐ ${averageRating.toFixed(1)} (${totalRatings} avaliações)`

            : "";

    },

    averageFrom(ratings) {

        const clean = ratings.filter(item => !item.tipped);

        if (clean.length === 0) return 0;

        const total = clean.reduce((sum, item) => sum + item.stars, 0);

        return total / clean.length;

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        this.stars.forEach(star => {

            star.addEventListener("click", () => {

                const value = Number(star.dataset.value);

                this.select(value);

            });

        });

        this.button.addEventListener("click", () => {

            this.continue();

        });

    },

    /* ======================================================
       Selecionar estrelas — grava (ou atualiza) a avaliação
       na hora, sem precisar confirmar em outra tela. Assim ela
       vale mesmo que o cliente feche o app em seguida.
    ====================================================== */

    select(value) {

        this.rating = value;

        this.stars.forEach(star => {

            const current = Number(star.dataset.value);

            star.classList.toggle("active", current <= value);

        });

        this.button.disabled = false;

        if (this.pendingDate === null) {

            const entry = RatingService.add(value);

            this.pendingDate = entry.date;

            this.markCooldown();

        }

        else {

            RatingService.update(this.pendingDate, value);

        }

        StorageService.save("tipqr_pending_rating_date", this.pendingDate);

        if (this.courierId) {

            CloudService.submitRating(

                this.courierId,
                value,
                this.pendingDate

            );

        }

    },

    /* ======================================================
       Continuar — a avaliação já foi salva, isso só leva
       pra próxima tela (enviar como está ou reconhecer)
    ====================================================== */

    continue() {

        StorageService.save("tipqr_rating", {

            stars: this.rating,

            date: this.pendingDate

        });

        TipQR.Router.go("rating");

    },

    /* ======================================================
       Limpeza
    ====================================================== */

    destroy() {

        this.rating = 0;

        this.pendingDate = null;

    }

};

export default Home;

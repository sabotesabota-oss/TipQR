/* ==========================================================
   TipQR
   Rating Service
========================================================== */

import StorageService from "./storage.service.js";
import ProfileService from "./profile.service.js";

const STORAGE_KEY = "tipqr_ratings";

const RatingService = {

    /* ======================================================
       Lista de avaliações
    ====================================================== */

    getAll() {

        return StorageService.get(STORAGE_KEY, []);

    },

    /* ======================================================
       Registrar avaliação

       "tipped" começa como false — só vira true se o cliente
       seguir e confirmar um reconhecimento (gorjeta) depois.
       Isso existe porque quem está prestes a dar uma gorjeta
       pode se sentir inclinado a dar nota mais alta por
       educação, então a estatística pública de nota média
       considera só as avaliações "puras" (sem gorjeta), pra
       não distorcer a reputação do entregador.
    ====================================================== */

    add(stars) {

        const ratings = this.getAll();

        const entry = {

            stars,

            date: Date.now(),

            tipped: false

        };

        ratings.push(entry);

        StorageService.save(STORAGE_KEY, ratings);

        this.updateProfile();

        return entry;

    },

    /* ======================================================
       Atualiza uma avaliação já existente (usado quando o
       cliente muda de ideia sobre quantas estrelas antes de
       sair da tela — evita criar uma avaliação nova a cada
       toque)
    ====================================================== */

    update(date, stars) {

        const ratings = this.getAll();

        const entry = ratings.find(item => item.date === date);

        if (!entry) return null;

        entry.stars = stars;

        StorageService.save(STORAGE_KEY, ratings);

        this.updateProfile();

        return entry;

    },

    /* ======================================================
       Marca uma avaliação como "acompanhada de gorjeta"
       (chamado quando o PIX é confirmado)
    ====================================================== */

    markTipped(date) {

        const ratings = this.getAll();

        const entry = ratings.find(item => item.date === date);

        if (!entry) return;

        entry.tipped = true;

        StorageService.save(STORAGE_KEY, ratings);

        this.updateProfile();

    },

    /* ======================================================
       Só as avaliações "puras" — usadas na estatística
    ====================================================== */

    getClean() {

        return this.getAll().filter(item => !item.tipped);

    },

    /* ======================================================
       Atualiza estatísticas (só com avaliações puras)
    ====================================================== */

    updateProfile() {

        const clean = this.getClean();

        const profile = ProfileService.get();

        profile.totalRatings = clean.length;

        const total = clean.reduce((sum, item) => {

            return sum + item.stars;

        }, 0);

        profile.averageRating =
            clean.length === 0
                ? 0
                : total / clean.length;

        ProfileService.save(profile);

    }

};

export default RatingService;
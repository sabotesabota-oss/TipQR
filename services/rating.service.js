/* ==========================================================
   TipQR
   Rating Service
========================================================== */

import StorageService from "./storage.service.js";
import ProfileService from "./profile.service.js";
import SessionService from "./session.service.js";

const COURIER_KEY = "tipqr_ratings";

const CUSTOMER_KEY = "tipqr_customer_ratings";

function storageKey() {

    return SessionService.isCustomer() ? CUSTOMER_KEY : COURIER_KEY;

}

const RatingService = {

    getAll() {

        return StorageService.get(storageKey(), []);

    },

    add(stars) {

        const ratings = this.getAll();

        const entry = {

            stars,

            date: Date.now(),

            tipped: false

        };

        ratings.push(entry);

        StorageService.save(storageKey(), ratings);

        if (!SessionService.isCustomer()) {

            this.updateProfile();

        }

        return entry;

    },

    update(date, stars) {

        const ratings = this.getAll();

        const entry = ratings.find(item => item.date === date);

        if (!entry) return null;

        entry.stars = stars;

        StorageService.save(storageKey(), ratings);

        if (!SessionService.isCustomer()) {

            this.updateProfile();

        }

        return entry;

    },

    markTipped(date) {

        const ratings = this.getAll();

        const entry = ratings.find(item => item.date === date);

        if (!entry) return;

        entry.tipped = true;

        StorageService.save(storageKey(), ratings);

        if (!SessionService.isCustomer()) {

            this.updateProfile();

        }

    },

    getClean() {

        return this.getAll().filter(item => !item.tipped);

    },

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

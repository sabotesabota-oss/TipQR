/* ==========================================================
   TipQR
   Tip Service
========================================================== */

import StorageService from "./storage.service.js";
import ProfileService from "./profile.service.js";
import SessionService from "./session.service.js";

const COURIER_KEY = "tipqr_tips";

const CUSTOMER_KEY = "tipqr_customer_tips";

function storageKey() {

    return SessionService.isCustomer() ? CUSTOMER_KEY : COURIER_KEY;

}

const TipService = {

    getAll() {

        return StorageService.get(storageKey(), []);

    },

    getConfirmed() {

        return this.getAll().filter(

            item => (item.status || "confirmed") === "confirmed"

        );

    },

    add(stars, amount, { pending = false, ratingDate = null } = {}) {

        const tips = this.getAll();

        const entry = {

            stars,

            amount,

            date: Date.now(),

            status: pending ? "pending" : "confirmed",

            ratingDate

        };

        tips.unshift(entry);

        StorageService.save(storageKey(), tips);

        if (!pending && !SessionService.isCustomer()) {

            this.updateProfile();

        }

        return entry;

    },

    confirm(date) {

        const tips = this.getAll();

        const entry = tips.find(item => item.date === date);

        if (!entry) return null;

        entry.status = "confirmed";

        StorageService.save(storageKey(), tips);

        if (!SessionService.isCustomer()) {

            this.updateProfile();

        }

        return entry;

    },

    updateProfile() {

        const tips = this.getConfirmed();

        const profile = ProfileService.get();

        profile.totalTips = tips.length;

        profile.totalAmount = tips.reduce((sum, item) => {

            return sum + Number(item.amount || 0);

        }, 0);

        ProfileService.save(profile);

    },

    getMonthTotal() {

        const now = new Date();

        return this.getConfirmed()

            .filter(item => {

                const date = new Date(item.date);

                return (

                    date.getMonth() === now.getMonth() &&
                    date.getFullYear() === now.getFullYear()

                );

            })

            .reduce((sum, item) => {

                return sum + Number(item.amount || 0);

            }, 0);

    }

};

export default TipService;

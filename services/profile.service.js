/* ==========================================================
   TipQR
   Profile Service
========================================================== */

import StorageService from "./storage.service.js";

const STORAGE_KEY = "tipqr_profile";

const DEFAULT_PROFILE = {

    id: "",

    createdAt: 0,

    completed: false,

    authToken: "",

    recoveryCode: "",

    name: "",

    photo: "",

    city: "",

    vehicle: "",

    pixKey: "",

    pixKeyType: "",

    qrCode: "",

    rewards: {

        1: 1.00,
        2: 1.50,
        3: 2.00,
        4: 2.50,
        5: 3.00

    },

    rewardsConfigured: false,

    monthlyGoal: 300,

    autoConfirmPix: false,

    webhookSecret: "",

    totalRatings: 0,

    averageRating: 0,

    totalTips: 0,

    totalAmount: 0,

    reputation: "Novo"

};

function generateId() {

    return String(

        Math.floor(100000 + Math.random() * 900000)

    );

}

function generateToken() {

    if (window.crypto && crypto.randomUUID) {

        return crypto.randomUUID().replace(/-/g, "");

    }

    return Array.from({ length: 32 }, () =>

        Math.floor(Math.random() * 16).toString(16)

    ).join("");

}

function generateRecoveryCode() {

    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    let out = "";

    for (let i = 0; i < 8; i++) {

        out += chars[Math.floor(Math.random() * chars.length)];

    }

    return `${out.slice(0, 4)}-${out.slice(4)}`;

}

const ProfileService = {

    get() {

        let profile = StorageService.get(STORAGE_KEY);

        if (!profile) {

            profile = structuredClone(DEFAULT_PROFILE);

            profile.id = generateId();

            profile.createdAt = Date.now();

            profile.authToken = generateToken();

            profile.recoveryCode = generateRecoveryCode();

            this.save(profile);

        }

        else {

            let changed = false;

            if (!profile.authToken) {

                profile.authToken = generateToken();

                changed = true;

            }

            if (!profile.recoveryCode) {

                profile.recoveryCode = generateRecoveryCode();

                changed = true;

            }

            if (changed) {

                this.save(profile);

            }

        }

        return profile;

    },

    peek() {

        return StorageService.get(STORAGE_KEY, null);

    },

    save(profile) {

        StorageService.save(

            STORAGE_KEY,

            profile

        );

    },

    update(field, value) {

        const profile = this.get();

        profile[field] = value;

        this.save(profile);

    },

    reset() {

        this.save(

            structuredClone(DEFAULT_PROFILE)

        );

    }

};

export default ProfileService;

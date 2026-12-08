/* ==========================================================
   TipQR
   Profile Service
========================================================== */

import StorageService from "./storage.service.js";

const STORAGE_KEY = "tipqr_profile";

const DEFAULT_PROFILE = {

    /* ======================================================
       Identificação
    ====================================================== */

    id: "",

    createdAt: 0,

    completed: false,

    /* ======================================================
       Dados do entregador
    ====================================================== */

    name: "",

    photo: "",

    city: "",

    vehicle: "",

    pixKey: "",

    pixKeyType: "",

    qrCode: "",

    /* ======================================================
       Reconhecimento
    ====================================================== */

    rewards: {

        1: 1.00,
        2: 1.50,
        3: 2.00,
        4: 2.50,
        5: 3.00

    },

    rewardsConfigured: false,

    monthlyGoal: 300,

    /* ======================================================
       Confirmação automática de PIX (via notificação do
       banco lida por um app tipo MacroDroid)
    ====================================================== */

    autoConfirmPix: false,

    webhookSecret: "",

    /* ======================================================
       Confirmação automática de PIX (via notificação do
       banco + MacroDroid)
    ====================================================== */

    autoConfirmPix: false,

    webhookSecret: "",

    /* ======================================================
       Estatísticas
    ====================================================== */

    totalRatings: 0,

    averageRating: 0,

    totalTips: 0,

    totalAmount: 0,

    reputation: "Novo"

};

/* ==========================================================
   Gera um código curto para identificar o entregador
   (uso local, sem backend — ex: "TipQR #482913")
========================================================== */

function generateId() {

    return String(

        Math.floor(100000 + Math.random() * 900000)

    );

}

const ProfileService = {

    /* ======================================================
       Buscar Perfil
    ====================================================== */

    get() {

        let profile = StorageService.get(STORAGE_KEY);

        if (!profile) {

            profile = structuredClone(DEFAULT_PROFILE);

            profile.id = generateId();

            profile.createdAt = Date.now();

            this.save(profile);

        }

        return profile;

    },

    /* ======================================================
       Lê o perfil local SEM criar um novo caso não exista
       (usado para checar, sem efeito colateral, se este
       aparelho já tem um entregador cadastrado)
    ====================================================== */

    peek() {

        return StorageService.get(STORAGE_KEY, null);

    },

    /* ======================================================
       Salvar Perfil
    ====================================================== */

    save(profile) {

        StorageService.save(

            STORAGE_KEY,

            profile

        );

    },

    /* ======================================================
       Atualizar Campo
    ====================================================== */

    update(field, value) {

        const profile = this.get();

        profile[field] = value;

        this.save(profile);

    },

    /* ======================================================
       Restaurar Perfil
    ====================================================== */

    reset() {

        this.save(

            structuredClone(DEFAULT_PROFILE)

        );

    }

};

export default ProfileService;
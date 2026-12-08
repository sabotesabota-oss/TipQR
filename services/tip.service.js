/* ==========================================================
   TipQR
   Tip Service
   Registra os reconhecimentos (gorjetas via PIX) recebidos.

   Cada reconhecimento tem um "status": "pending" (aguardando
   confirmação automática do pagamento) ou "confirmed" (já
   confirmado — manualmente ou pelo webhook do MacroDroid).
   Só os confirmados entram nas estatísticas.
========================================================== */

import StorageService from "./storage.service.js";
import ProfileService from "./profile.service.js";

const STORAGE_KEY = "tipqr_tips";

const TipService = {

    /* ======================================================
       Lista de reconhecimentos
    ====================================================== */

    getAll() {

        return StorageService.get(STORAGE_KEY, []);

    },

    /* ======================================================
       Só os confirmados (tratando entradas antigas sem status
       como confirmadas, já que antes tudo era autodeclarado)
    ====================================================== */

    getConfirmed() {

        return this.getAll().filter(

            item => (item.status || "confirmed") === "confirmed"

        );

    },

    /* ======================================================
       Registrar reconhecimento — começa pendente se o
       entregador tiver confirmação automática ativada
    ====================================================== */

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

        StorageService.save(STORAGE_KEY, tips);

        if (!pending) this.updateProfile();

        return entry;

    },

    /* ======================================================
       Confirma um reconhecimento pendente (webhook ou
       confirmação manual)
    ====================================================== */

    confirm(date) {

        const tips = this.getAll();

        const entry = tips.find(item => item.date === date);

        if (!entry) return null;

        entry.status = "confirmed";

        StorageService.save(STORAGE_KEY, tips);

        this.updateProfile();

        return entry;

    },

    /* ======================================================
       Atualiza estatísticas do perfil (só confirmados)
    ====================================================== */

    updateProfile() {

        const tips = this.getConfirmed();

        const profile = ProfileService.get();

        profile.totalTips = tips.length;

        profile.totalAmount = tips.reduce((sum, item) => {

            return sum + Number(item.amount || 0);

        }, 0);

        ProfileService.save(profile);

    },

    /* ======================================================
       Total recebido no mês corrente (só confirmados)
    ====================================================== */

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

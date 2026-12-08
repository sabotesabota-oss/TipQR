/* ==========================================================
   TipQR
   Histórico
========================================================== */

import RatingService from "../../services/rating.service.js";
import TipService from "../../services/tip.service.js";
import ProfileService from "../../services/profile.service.js";
import CloudService from "../../services/cloud.service.js";

const History = {

    activity: [],

    cleanRatings: [],

    filter: "all",

    async init() {

        this.load(RatingService.getAll(), TipService.getAll());

        this.renderSummary();

        this.renderList();

        this.bindEvents();

        const profile = ProfileService.get();

        if (profile.id) {

            const cloud = await CloudService.getCourier(profile.id);

            if (cloud) {

                this.load(cloud.ratings || [], cloud.tips || []);

                this.renderSummary();

                this.renderList();

            }

        }

    },

    /* ======================================================
       Carrega e combina avaliações + reconhecimentos
    ====================================================== */

    load(rawRatings, rawTips) {

        this.cleanRatings = rawRatings.filter(item => !item.tipped);

        const ratings = rawRatings.map(item => ({

            type: "rating",

            stars: item.stars,

            tipped: item.tipped,

            amount: 0,

            date: item.date

        }));

        const tips = rawTips.map(item => ({

            type: "tip",

            stars: item.stars,

            tipped: true,

            amount: item.amount,

            date: item.date

        }));

        this.activity = [...ratings, ...tips]

            .sort((a, b) => b.date - a.date);

    },

    /* ======================================================
       Cartões de resumo — a nota média considera só as
       avaliações puras (sem gorjeta), pra não distorcer a
       estatística, igual ao que aparece no dashboard
    ====================================================== */

    renderSummary() {

        const totalStars = this.cleanRatings.reduce(

            (sum, item) => sum + item.stars, 0

        );

        const average = this.cleanRatings.length === 0
            ? 0
            : totalStars / this.cleanRatings.length;

        const totalAmount = this.activity.reduce(

            (sum, item) => sum + (item.amount || 0), 0

        );

        document.getElementById("historyCount").textContent =

            this.activity.length;

        document.getElementById("historyAverage").textContent =

            average.toFixed(1);

        document.getElementById("historyTotal").textContent =

            this.formatMoney(totalAmount);

    },

    /* ======================================================
       Lista filtrada
    ====================================================== */

    renderList() {

        const container = document.getElementById("historyList");

        const items = this.activity.filter(item => {

            if (this.filter === "all") return true;

            return item.type === this.filter;

        });

        if (items.length === 0) {

            container.innerHTML = `
                <p class="empty">Nenhuma atividade encontrada.</p>
            `;

            return;

        }

        container.innerHTML = items.map(item => `

            <div class="activity-item">

                <span class="activity-icon">
                    ${item.type === "tip" ? "💰" : "⭐"}
                </span>

                <div class="activity-info">

                    <strong>${"⭐".repeat(item.stars)}</strong>

                    <span>

                        ${this.formatDate(item.date)}

                        ${item.type === "rating" && item.tipped
                            ? " · não entra na média (com gorjeta)"
                            : ""}

                    </span>

                </div>

                ${item.type === "tip"
                    ? `<span class="activity-value">${this.formatMoney(item.amount)}</span>`
                    : ""}

            </div>

        `).join("");

        if (window.TipQR?.Animations) {

            TipQR.Animations.cascade(

                container.querySelectorAll(".activity-item"),

                { delay: 45 }

            );

        }

    },

    /* ======================================================
       Eventos
    ====================================================== */

    bindEvents() {

        document.querySelector(".back-button")

            .addEventListener("click", () => {

                TipQR.Router.go("dashboard");

            });

        document.querySelectorAll(".filter").forEach(button => {

            button.addEventListener("click", () => {

                document.querySelectorAll(".filter").forEach(b => {

                    b.classList.remove("active");

                });

                button.classList.add("active");

                this.filter = button.dataset.filter;

                this.renderList();

            });

        });

    },

    /* ======================================================
       Helpers
    ====================================================== */

    formatMoney(value) {

        return `R$ ${Number(value || 0).toFixed(2).replace(".", ",")}`;

    },

    formatDate(timestamp) {

        return new Date(timestamp).toLocaleDateString("pt-BR", {

            day: "2-digit",

            month: "2-digit",

            year: "numeric"

        });

    },

    destroy() {

        this.activity = [];

    }

};

export default History;

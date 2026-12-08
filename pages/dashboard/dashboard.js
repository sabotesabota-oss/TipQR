/* ==========================================================
   TipQR
   Dashboard
========================================================== */

import ProfileService from "../../services/profile.service.js";
import RatingService from "../../services/rating.service.js";
import TipService from "../../services/tip.service.js";
import ReputationService from "../../services/reputation.service.js";
import CloudService from "../../services/cloud.service.js";

const POLL_MS = 25000;

const KNOWN_TIPS_KEY = "tipqr_known_confirmed_tips";

const Dashboard = {

    profile: null,

    ratings: [],

    tips: [],

    pollTimer: null,

    async init() {

        this.profile = ProfileService.get();

        this.ratings = RatingService.getAll();

        this.tips = TipService.getAll();

        this.renderAll();

        this.setupNotificationsButton();

        this.bindEvents();

        this.animateEntrance();

        await this.refreshFromCloud();

        this.startPolling();

    },

    setupNotificationsButton() {

        const btn = document.getElementById("enableNotifications");

        if (!btn || !("Notification" in window)) return;

        if (Notification.permission === "default") {

            btn.hidden = false;

            btn.addEventListener("click", async () => {

                try {

                    const perm = await Notification.requestPermission();

                    if (perm === "granted") {

                        btn.hidden = true;

                        TipQR.UI.showToast("🔔 Avisos de PIX ativados!");

                        this.playChime();

                    }

                    else if (perm === "denied") {

                        btn.hidden = true;

                    }

                }

                catch {}

            });

        }

    },

    async refreshFromCloud() {

        if (!this.profile || !this.profile.id) return;

        const cloud = await CloudService.getCourier(

            this.profile.id,
            this.profile.authToken

        );

        if (cloud) {

            this.ratings = cloud.ratings || [];

            this.tips = cloud.tips || [];

            this.checkNewlyConfirmedTips(this.tips);

            this.renderProfile();

            this.renderStats();

            this.renderGoal();

            this.renderActivity();

        }

    },

    /* ======================================================
       Detecta PIX recém-confirmados e dispara alerta visual,
       som curto, vibração e notificação do navegador
    ====================================================== */

    checkNewlyConfirmedTips(tips) {

        const confirmed = (tips || []).filter(

            item => (item.status || "confirmed") === "confirmed"

        );

        const rawKnown = localStorage.getItem(KNOWN_TIPS_KEY);

        const ids = confirmed.map(item => String(item.uid || item.date));

        if (rawKnown === null) {

            try {

                localStorage.setItem(KNOWN_TIPS_KEY, JSON.stringify(ids.slice(-100)));

            }

            catch {}

            return;

        }

        let knownSet;

        try {

            knownSet = new Set(JSON.parse(rawKnown));

        }

        catch {

            knownSet = new Set();

        }

        const fresh = confirmed.filter(

            item => !knownSet.has(String(item.uid || item.date))

        );

        if (fresh.length > 0) {

            try {

                localStorage.setItem(KNOWN_TIPS_KEY, JSON.stringify(ids.slice(-100)));

            }

            catch {}

            const latest = fresh[fresh.length - 1];

            this.notifyConfirmedTip(latest, fresh.length);

        }

    },

    notifyConfirmedTip(tip, count = 1) {

        const valueText = this.formatMoney(tip.amount);

        const message = count > 1
            ? `💰 ${count} novos PIX confirmados! Último: ${valueText}`
            : `💰 PIX de ${valueText} confirmado!`;

        TipQR.UI.showToast(message);

        TipQR.Helpers.vibrate([120, 60, 120]);

        this.playChime();

        const tipsCard = document.getElementById("tipsCard");

        if (tipsCard && window.TipQR?.Animations) {

            TipQR.Animations.pop(tipsCard);

        }

        if ("Notification" in window && Notification.permission === "granted") {

            try {

                new Notification("TipQR • PIX confirmado!", {

                    body: count > 1
                        ? `Você recebeu ${count} novos reconhecimentos via PIX.`
                        : `Você recebeu ${valueText} via PIX.`,
                    icon: "assets/logo/icon-192.png",
                    tag: `tipqr-pix-${tip.uid || tip.date}`

                });

            }

            catch {}

        }

    },

    playChime() {

        try {

            const AudioCtx = window.AudioContext || window.webkitAudioContext;

            if (!AudioCtx) return;

            const ctx = new AudioCtx();

            const now = ctx.currentTime;

            [587.33, 880].forEach((freq, idx) => {

                const osc = ctx.createOscillator();

                const gain = ctx.createGain();

                osc.type = "sine";

                osc.frequency.setValueAtTime(freq, now + idx * 0.11);

                gain.gain.setValueAtTime(0.08, now + idx * 0.11);

                gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.25);

                osc.connect(gain);

                gain.connect(ctx.destination);

                osc.start(now + idx * 0.11);

                osc.stop(now + idx * 0.11 + 0.26);

            });

        }

        catch {}

    },

    startPolling() {

        clearInterval(this.pollTimer);

        this.pollTimer = setInterval(() => {

            if (document.visibilityState === "visible") {

                this.refreshFromCloud();

            }

        }, POLL_MS);

    },

    renderAll() {

        this.renderProfile();

        this.renderStats();

        this.renderGoal();

        this.renderActivity();

    },

    animateEntrance() {

        if (!window.TipQR?.Animations) return;

        const cards = document.querySelectorAll(".stats-grid .card");

        const actions = document.querySelectorAll(".quick-actions button");

        TipQR.Animations.cascade(cards, { delay: 60 });

        TipQR.Animations.cascade(actions, { delay: 40 });

    },

    renderProfile() {

        const photo = document.getElementById("profilePhoto");

        const name = document.getElementById("profileName");

        const ratingValue = document.getElementById("profileRatingValue");

        const cityLine = document.getElementById("profileCityLine");

        const since = document.getElementById("profileSince");

        const badge = document.getElementById("profileBadge");

        photo.src = this.profile.photo || "assets/images/avatar.png";

        photo.onerror = () => {

            photo.onerror = null;

            photo.src = "assets/images/avatar.png";

        };

        name.textContent = this.profile.name || "Entregador TipQR";

        ratingValue.textContent =

            this.computeStats().averageRating.toFixed(1);

        if (this.profile.city) {

            cityLine.textContent = this.profile.city;

            cityLine.style.display = "block";

        }

        else {

            cityLine.style.display = "none";

        }

        since.textContent = this.formatMemberSince(this.profile.createdAt);

        const level = ReputationService.getLevel(

            this.computeStats().totalRatings

        );

        badge.textContent = `${level.icon} ${level.title}`;

    },

    formatMemberSince(createdAt) {

        if (!createdAt) return "Novo no TipQR";

        const days = Math.floor(

            (Date.now() - createdAt) / (1000 * 60 * 60 * 24)

        );

        if (days < 1) return "No TipQR desde hoje";

        if (days < 30) return `No TipQR há ${days} dia${days === 1 ? "" : "s"}`;

        const months = Math.floor(days / 30);

        if (months < 12) {

            return `No TipQR há ${months} ${months === 1 ? "mês" : "meses"}`;

        }

        const years = Math.floor(months / 12);

        return `No TipQR há ${years} ${years === 1 ? "ano" : "anos"}`;

    },

    computeStats() {

        const clean = this.ratings.filter(item => !item.tipped);

        const totalRatings = clean.length;

        const averageRating = totalRatings === 0
            ? 0
            : clean.reduce((sum, item) => sum + (Number(item.stars) || 0), 0) / totalRatings;

        const confirmed = this.tips.filter(

            item => (item.status || "confirmed") === "confirmed"

        );

        const pending = this.tips.filter(

            item => item.status === "pending"

        ).length;

        const totalTips = confirmed.length;

        const totalAmount = confirmed.reduce(

            (sum, item) => sum + Number(item.amount || 0), 0

        );

        return { totalRatings, averageRating, totalTips, totalAmount, pending };

    },

    getMonthTotal() {

        const now = new Date();

        return this.tips

            .filter(item => (item.status || "confirmed") === "confirmed")

            .filter(item => {

                const date = new Date(item.date);

                return (

                    date.getMonth() === now.getMonth() &&
                    date.getFullYear() === now.getFullYear()

                );

            })

            .reduce((sum, item) => sum + Number(item.amount || 0), 0);

    },

    renderStats() {

        const animate = window.TipQR?.Animations;

        const averageEl = document.getElementById("averageRating");

        const ratingsEl = document.getElementById("totalRatings");

        const tipsEl = document.getElementById("totalTips");

        const goalEl = document.getElementById("monthlyGoal");

        const stats = this.computeStats();

        const goal = this.profile.monthlyGoal || 300;

        const monthTotal = this.getMonthTotal();

        const percent = goal > 0
            ? Math.min(100, Math.round((monthTotal / goal) * 100))
            : 0;

        if (animate) {

            animate.countTo(averageEl, stats.averageRating, { decimals: 1 });

            animate.countTo(ratingsEl, stats.totalRatings, { decimals: 0 });

            animate.countTo(tipsEl, stats.totalAmount, {

                decimals: 2, prefix: "R$ ", comma: true

            });

            animate.countTo(goalEl, percent, { suffix: "%" });

        }

        else {

            averageEl.textContent = stats.averageRating.toFixed(1);

            ratingsEl.textContent = stats.totalRatings;

            tipsEl.textContent = this.formatMoney(stats.totalAmount);

            goalEl.textContent = `${percent}%`;

        }

        document.getElementById("profileRatingValue").textContent =

            stats.averageRating.toFixed(1);

    },

    renderGoal() {

        const goal = this.profile.monthlyGoal || 300;

        const monthTotal = this.getMonthTotal();

        const percent = goal > 0
            ? Math.min(100, (monthTotal / goal) * 100)
            : 0;

        const bar = document.getElementById("goalProgress");

        requestAnimationFrame(() => {

            bar.style.width = `${percent}%`;

        });

        document.getElementById("goalText").textContent =

            `${this.formatMoney(monthTotal)} de ${this.formatMoney(goal)}`;

    },

    renderActivity() {

        const clamp = TipQR.Helpers.clampStars;

        const ratings = this.ratings.map(item => ({

            type: "rating",

            stars: clamp(item.stars),

            amount: 0,

            date: item.date

        }));

        const tips = this.tips.map(item => ({

            type: "tip",

            stars: clamp(item.stars),

            amount: item.amount,

            date: item.date,

            pending: item.status === "pending"

        }));

        const activity = [...ratings, ...tips]

            .sort((a, b) => b.date - a.date)

            .slice(0, 8);

        const container = document.getElementById("recentActivity");

        if (activity.length === 0) {

            container.innerHTML = `
                <div class="empty">
                    <img
                        src="assets/mascot/dashboard.png"
                        alt=""
                        class="empty-mascot">
                    <p>Nenhuma atividade encontrada.</p>
                </div>
            `;

            return;

        }

        container.innerHTML = activity.map(item => `

            <div class="activity-item ${item.pending ? "pending" : ""}">

                <span class="activity-icon">
                    ${item.type === "tip" ? "💰" : "⭐"}
                </span>

                <div class="activity-info">

                    <strong>${"⭐".repeat(clamp(item.stars))}</strong>

                    <span>

                        ${this.formatDate(item.date)}
                        ${item.pending ? " · aguardando PIX" : ""}

                    </span>

                </div>

                ${item.type === "tip" && !item.pending
                    ? `<span class="activity-value">${this.formatMoney(item.amount)}</span>`
                    : ""}

            </div>

        `).join("");

    },

    bindEvents() {

        document.getElementById("btnProfile")

            .addEventListener("click", () => {

                TipQR.Router.go("summary");

            });

        document.getElementById("btnQr")

            .addEventListener("click", () => {

                TipQR.Router.go("share");

            });

        document.getElementById("btnPix")

            .addEventListener("click", () => {

                TipQR.Router.go("pixsetup");

            });

        document.getElementById("btnHistory")

            .addEventListener("click", () => {

                TipQR.Router.go("history");

            });

        document.getElementById("editGoal")

            .addEventListener("click", () => {

                this.openGoalEditor();

            });

    },

    openGoalEditor() {

        const current = this.profile.monthlyGoal || 300;

        TipQR.UI.showModal(`

            <div
                id="goalEditorBackdrop"
                style="

                    position:fixed; inset:0;
                    background:rgba(0,0,0,.75);
                    display:flex; align-items:center;
                    justify-content:center;
                    padding:24px; pointer-events:auto;
                    z-index:1000;

                    ">

                <div style="

                    background:var(--surface); border-radius:20px;
                    padding:24px; max-width:340px; width:100%;

                    ">

                    <h3 style="margin:0 0 14px; color:var(--text);">
                        Meta do mês
                    </h3>

                    <input
                        id="goalInput"
                        type="number"
                        min="0"
                        step="10"
                        value="${current}"
                        style="

                            width:100%; box-sizing:border-box;
                            height:48px; border-radius:12px;
                            background:var(--bg-secondary);
                            color:var(--text); padding:0 14px;
                            font-size:16px; margin-bottom:16px;

                            ">

                    <div style="display:flex; gap:10px;">

                        <button
                            id="goalCancel"
                            style="

                                flex:1; height:46px;
                                border-radius:12px;
                                background:var(--bg-secondary);
                                color:var(--text);

                                ">
                            Cancelar
                        </button>

                        <button
                            id="goalSave"
                            style="

                                flex:1; height:46px;
                                border-radius:12px;
                                background:var(--primary);
                                color:#fff; font-weight:700;

                                ">
                            Salvar
                        </button>

                    </div>

                </div>

            </div>

        `);

        document.getElementById("goalCancel")

            .addEventListener("click", () => TipQR.UI.closeModal());

        document.getElementById("goalEditorBackdrop")

            .addEventListener("click", event => {

                if (event.target.id === "goalEditorBackdrop") {

                    TipQR.UI.closeModal();

                }

            });

        document.getElementById("goalSave")

            .addEventListener("click", () => {

                const value = Number(

                    document.getElementById("goalInput").value

                );

                this.profile.monthlyGoal = value > 0 ? value : 300;

                ProfileService.save(this.profile);

                CloudService.saveCourier(this.profile);

                this.renderStats();

                this.renderGoal();

                TipQR.UI.closeModal();

                TipQR.UI.showToast("🎯 Meta atualizada!");

            });

    },

    formatMoney(value) {

        return `R$ ${Number(value || 0).toFixed(2).replace(".", ",")}`;

    },

    formatDate(timestamp) {

        return new Date(timestamp).toLocaleDateString("pt-BR", {

            day: "2-digit",

            month: "2-digit"

        });

    },

    destroy() {

        clearInterval(this.pollTimer);

        this.pollTimer = null;

        this.profile = null;

    }

};

export default Dashboard;

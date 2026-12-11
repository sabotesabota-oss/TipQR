/* ==========================================================
   TipQR
   Router v3 — sem query string cache-buster para o SW
   funcionar offline; history.pushState/popstate no Android.
========================================================== */

import SessionService from "../services/session.service.js";

window.TipQR = window.TipQR || {};

TipQR.Router = {

    app: null,

    current: null,

    history: [],

    currentStyle: null,

    currentModule: null,

    isFirstLoad: true,

    popstateBound: false,

    htmlCache: new Map(),

    styleCache: new Set(),

    courierOnlyPages: [

        "dashboard", "register", "pixsetup",
        "rewardsetup", "summary", "share", "history",
        "automation", "restore"

    ],

    async init() {

        this.app = document.getElementById("app");

        this.loaderBar = document.getElementById("route-loader");

        if (!this.popstateBound) {

            this.popstateBound = true;

            window.addEventListener("popstate", event => {

                const target = event.state && event.state.page;

                if (target && target !== "splash" && target !== this.current) {

                    this.go(target, { fromPopState: true });

                }

            });

        }

        this.bindAndroidBackButton();

        await this.go("splash");

    },

    bindAndroidBackButton() {

        const capApp = window.Capacitor?.Plugins?.App;

        if (!capApp || typeof capApp.addListener !== "function" || this.androidBackBound) {

            return;

        }

        this.androidBackBound = true;

        capApp.addListener("backButton", () => {

            const modalRoot = document.getElementById("modal-root");

            if (modalRoot && modalRoot.children.length > 0) {

                TipQR.UI?.closeModal?.();

                return;

            }

            const sheetRoot = document.getElementById("sheet-root");

            if (sheetRoot && sheetRoot.children.length > 0) {

                TipQR.UI?.closeSheet?.();

                return;

            }

            if (
                this.current &&
                this.current !== "dashboard" &&
                this.current !== "home" &&
                this.history.length > 1
            ) {

                this.back();

                return;

            }

            capApp.exitApp?.();

        });

    },

    async go(page, { fromPopState = false } = {}) {

        if (

            SessionService.isCustomer() &&
            this.courierOnlyPages.includes(page)

        ) {

            page = "home";

        }

        if (this.current === page)
            return;

        const previousPage = this.current;

        const target = page;

        const loaderTimer = setTimeout(() => this.showLoader(), 150);

        try {

            const preload = Promise.all([

                this.loadHTML(target),
                this.importJS(target)

            ]);

            await this.fadeOutCurrent();

            if (this.currentModule?.destroy) {

                await this.currentModule.destroy();

            }

            const [html, module] = await preload;

            await this.applyCSS(target);

            this.app.innerHTML = html;

            this.currentModule = module.default || module;

            this.app.style.opacity = "0";

            this.app.style.transform = "translateY(10px)";

            requestAnimationFrame(() => {

                TipQR.Animations.pageEnter(this.app);

            });

            if (this.currentModule?.init) {

                await this.currentModule.init();

            }

            this.current = target;

            if (!fromPopState) {

                this.history.push(target);

                if (this.isFirstLoad || previousPage === "splash") {

                    window.history.replaceState({ page: target }, "");

                }

                else {

                    window.history.pushState({ page: target }, "");

                }

            }

            this.isFirstLoad = false;

            window.dispatchEvent(new CustomEvent("tipqr:route-changed", { detail: { page: target } }));

        }

        catch (error) {

            console.error(`Erro ao carregar "${target}"`, error);

            this.app.innerHTML = `
                <div class="page center">
                    <h2>Erro ao abrir a página</h2>
                    <p>${target}</p>
                </div>
            `;

            this.app.style.opacity = "1";
            this.app.style.transform = "none";

        }

        finally {

            clearTimeout(loaderTimer);

            this.hideLoader();

        }

    },

    async fadeOutCurrent() {

        if (this.isFirstLoad || !this.app || !this.app.firstElementChild) {

            return;

        }

        await TipQR.Animations.pageLeave(this.app);

    },

    async loadHTML(page) {

        if (this.htmlCache.has(page)) {

            return this.htmlCache.get(page);

        }

        const response = await fetch(`pages/${page}/${page}.html`);

        if (!response.ok)
            throw new Error("HTML não encontrado.");

        const html = await response.text();

        this.htmlCache.set(page, html);

        return html;

    },

    applyCSS(page) {

        return new Promise(resolve => {

            const oldStyle = document.getElementById("page-style");

            const link = document.createElement("link");

            link.rel = "stylesheet";

            link.href = `pages/${page}/${page}.css`;

            link.onload = () => {

                if (oldStyle) oldStyle.remove();

                link.id = "page-style";

                this.currentStyle = link;

                this.styleCache.add(page);

                resolve();

            };

            link.onerror = () => resolve();

            document.head.appendChild(link);

        });

    },

    async importJS(page) {

        return import(`../pages/${page}/index.js`);

    },

    showLoader() {

        this.loaderBar?.classList.add("active");

    },

    hideLoader() {

        this.loaderBar?.classList.remove("active");

    },

    async back() {

        if (window.history.length > 1) {

            window.history.back();

            return;

        }

        if (this.history.length < 2)
            return;

        this.history.pop();

        const previous = this.history.pop();

        await this.go(previous);

    }

};

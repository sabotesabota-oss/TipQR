/* ==========================================================
   TipQR
   Router v2 — navegação fluida
   Fade Out -> pré-carrega em paralelo -> troca -> Fade In
   Integrado com history.pushState/popstate para o botão
   Voltar do Android funcionar sem fechar o app.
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

    /* token único por sessão — evita recarregar HTML/CSS/JS
       do zero a cada visita à mesma tela (cache do navegador
       passa a funcionar normalmente), mas ainda garante uma
       versão nova a cada abertura do app */

    sessionToken: Date.now(),

    /* cache em memória do HTML de cada tela já visitada */

    htmlCache: new Map(),

    styleCache: new Set(),

    /* páginas exclusivas do entregador — o cliente que entrou
       via QR Code nunca deve acessá-las */

    courierOnlyPages: [

        "dashboard", "register", "pixsetup",
        "rewardsetup", "summary", "share", "history",
        "automation"

    ],

    /* ======================================================
       Inicialização
    ====================================================== */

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

        await this.go("splash");

    },

    /* ======================================================
       Navegação
    ====================================================== */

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

            /* Preload roda em paralelo com o fade de saída —
               na segunda visita, isso já vem do cache local */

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

    /* ======================================================
       Saída suave da tela atual
    ====================================================== */

    async fadeOutCurrent() {

        if (this.isFirstLoad || !this.app || !this.app.firstElementChild) {

            return;

        }

        await TipQR.Animations.pageLeave(this.app);

    },

    /* ======================================================
       HTML (com cache em memória por sessão)
    ====================================================== */

    async loadHTML(page) {

        if (this.htmlCache.has(page)) {

            return this.htmlCache.get(page);

        }

        const response = await fetch(

            `pages/${page}/${page}.html?${this.sessionToken}`

        );

        if (!response.ok)
            throw new Error("HTML não encontrado.");

        const html = await response.text();

        this.htmlCache.set(page, html);

        return html;

    },

    /* ======================================================
       CSS — troca a folha de estilo e espera carregar,
       evitando flash de conteúdo sem estilo (FOUC)
    ====================================================== */

    applyCSS(page) {

        return new Promise((resolve, reject) => {

            const oldStyle = document.getElementById("page-style");

            const link = document.createElement("link");

            link.rel = "stylesheet";

            link.href = `pages/${page}/${page}.css?${this.sessionToken}`;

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

    /* ======================================================
       JavaScript — apenas importa (não inicializa ainda,
       isso só acontece depois que o HTML está na tela)
    ====================================================== */

    async importJS(page) {

        return import(

            `../pages/${page}/index.js?${this.sessionToken}`

        );

    },

    /* ======================================================
       Loader fino no topo — só aparece se a troca demorar
       mais que 150ms (evita "piscar" em telas locais rápidas)
    ====================================================== */

    showLoader() {

        this.loaderBar?.classList.add("active");

    },

    hideLoader() {

        this.loaderBar?.classList.remove("active");

    },

    /* ======================================================
       Voltar
    ====================================================== */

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

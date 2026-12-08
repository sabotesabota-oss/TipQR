/* ==========================================================
   TipQR
   Loader
========================================================== */

const Loader = {

    async render(container) {

        if (!container) return;

        await this.loadCSS();

        const response = await fetch(
            "components/loader/loader.html"
        );

        const html = await response.text();

        container.innerHTML = html;

    },

    async loadCSS() {

        if (document.getElementById("tipqr-loader-style"))
            return;

        const link = document.createElement("link");

        link.id = "tipqr-loader-style";

        link.rel = "stylesheet";

        link.href = "components/loader/loader.css";

        document.head.appendChild(link);

    },

    remove(container) {

        if (!container) return;

        container.innerHTML = "";

    }

};

export default Loader;
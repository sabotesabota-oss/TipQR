/* ==========================================================
   TipQR
   Brand
========================================================== */

const Brand = {

    async render(container) {

        if (!container) return;

        const response = await fetch(
            "components/brand/brand.html"
        );

        const html = await response.text();

        container.innerHTML = html;

        await this.loadCSS();

    },

    async loadCSS() {

        if (document.getElementById("tipqr-brand-style"))
            return;

        const link = document.createElement("link");

        link.id = "tipqr-brand-style";

        link.rel = "stylesheet";

        link.href = "components/brand/brand.css";

        document.head.appendChild(link);

    }

};

export default Brand;
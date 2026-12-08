/* ==========================================================
   TipQR
   Component Manager
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Components = {

    loaded: {},

    /* ======================================================
       Carregar componente
    ====================================================== */

    async load(name) {

        if (this.loaded[name]) {

            return true;

        }

        try {

            const folder = `components/${name}`;

            /* HTML */

            const html = await fetch(
                `${folder}/${name}.html`
            );

            if (html.ok) {

                const container =
                    document.createElement("div");

                container.innerHTML =
                    await html.text();

                document.body.appendChild(container);

            }

            /* CSS */

            if (!document.getElementById(`${name}-css`)) {

                const link =
                    document.createElement("link");

                link.id = `${name}-css`;

                link.rel = "stylesheet";

                link.href = `${folder}/${name}.css`;

                document.head.appendChild(link);

            }

            /* JS */

            if (!document.getElementById(`${name}-js`)) {

                await new Promise(resolve => {

                    const script =
                        document.createElement("script");

                    script.id = `${name}-js`;

                    script.src =
                        `${folder}/${name}.js`;

                    script.onload = resolve;

                    document.body.appendChild(script);

                });

            }

            /* INDEX */

            if (!document.getElementById(`${name}-index`)) {

                await new Promise(resolve => {

                    const script =
                        document.createElement("script");

                    script.id =
                        `${name}-index`;

                    script.src =
                        `${folder}/index.js`;

                    script.onload = resolve;

                    document.body.appendChild(script);

                });

            }

            this.loaded[name] = true;

            return true;

        } catch (e) {

            console.error(

                "Erro ao carregar componente:",

                name,

                e

            );

            return false;

        }

    },

    /* ======================================================
       Carregar vários
    ====================================================== */

    async loadMany(list = []) {

        for (const item of list) {

            await this.load(item);

        }

    }

};
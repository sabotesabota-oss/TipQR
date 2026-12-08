/* ==========================================================
   TipQR
   Progress
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Progress = {

    create({

        value = 0,

        max = 100,

        label = ""

    } = {}) {

        const root = document.createElement("div");

        root.className = "tipqr-progress";

        root.innerHTML = `

            <div class="tipqr-progress-track">

                <div class="tipqr-progress-fill"></div>

            </div>

            <div class="tipqr-progress-label">

                <span>${label}</span>

                <span class="progress-value">0%</span>

            </div>

        `;

        this.set(root, value, max);

        return root;

    },

    set(element, value, max = 100) {

        const percent = Math.min(
            100,
            Math.max(
                0,
                (value / max) * 100
            )
        );

        const fill = element.querySelector(
            ".tipqr-progress-fill"
        );

        const text = element.querySelector(
            ".progress-value"
        );

        fill.style.width = percent + "%";

        text.textContent =
            Math.round(percent) + "%";

    }

};
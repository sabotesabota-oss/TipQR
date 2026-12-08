/* ==========================================================
   TipQR
   ui.js
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.UI = {

    toastTimer: null,

    showToast(message) {

        const root = document.getElementById("toast-root");

        clearTimeout(this.toastTimer);

        root.innerHTML = `

            <div class="toast fade-up">

                ${message}

            </div>

        `;

        this.toastTimer = setTimeout(async () => {

            const el = root.querySelector(".toast");

            if (window.TipQR?.Animations && el) {

                await TipQR.Animations.pageLeave(el, 6);

            }

            root.innerHTML = "";

        }, TipQR.Config.ANIMATION.TOAST);

    },

    showModal(html) {

        const root = document.getElementById("modal-root");

        root.innerHTML = html;

        const card = root.querySelector(

            "[style*='border-radius']"

        );

        if (window.TipQR?.Animations && card) {

            card.animate([

                { opacity: 0, transform: "scale(.92)" },
                { opacity: 1, transform: "scale(1)" }

            ], {

                duration: TipQR.Animations.DURATION.modal,
                easing: TipQR.Animations.EASE

            });

        }

    },

    async closeModal() {

        const root = document.getElementById("modal-root");

        const el = root.firstElementChild;

        if (window.TipQR?.Animations && el) {

            await TipQR.Animations.pageLeave(el, 4);

        }

        root.innerHTML = "";

    },

    showSheet(html) {

        const root = document.getElementById("sheet-root");

        root.innerHTML = html;

    },

    closeSheet() {

        document.getElementById("sheet-root").innerHTML = "";

    }

};
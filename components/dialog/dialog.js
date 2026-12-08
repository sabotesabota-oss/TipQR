/* ==========================================================
   TipQR
   Dialog
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Dialog = {

    confirmCallback: null,

    init() {

        this.dialog =
            document.getElementById("tipqrDialog");

        this.title =
            document.getElementById("dialogTitle");

        this.message =
            document.getElementById("dialogMessage");

        document
            .getElementById("dialogCancel")
            ?.addEventListener("click", () => {

                this.hide();

            });

        document
            .getElementById("dialogConfirm")
            ?.addEventListener("click", () => {

                if (typeof this.confirmCallback === "function") {

                    this.confirmCallback();

                }

                this.hide();

            });

    },

    show(title, message, onConfirm = null) {

        this.title.textContent = title;

        this.message.textContent = message;

        this.confirmCallback = onConfirm;

        this.dialog.classList.add("show");

    },

    hide() {

        this.dialog.classList.remove("show");

        this.confirmCallback = null;

    }

};
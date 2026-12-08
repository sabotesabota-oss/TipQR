/* ==========================================================
   TipQR
   Toast
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Toast = {

    timer: null,

    message: null,

    init() {

        this.message = document.getElementById(
            "tipqrToastMessage"
        );

    },

    show(text, duration = 2500) {

        const toast =
            document.getElementById("tipqrToast");

        if (!toast) return;

        clearTimeout(this.timer);

        this.message.textContent = text;

        toast.classList.add("show");

        this.timer = setTimeout(() => {

            toast.classList.remove("show");

        }, duration);

    }

};
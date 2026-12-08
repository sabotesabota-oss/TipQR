/* ==========================================================
   TipQR
   Button
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Button = {

    create({

        text = "Botão",

        type = "primary",

        icon = "",

        disabled = false,

        onClick = null

    }) {

        const button = document.createElement("button");

        button.className =
            `tipqr-button ${type}`;

        button.disabled = disabled;

        button.innerHTML = `

            ${icon ? `<span>${icon}</span>` : ""}

            <span>${text}</span>

        `;

        if (typeof onClick === "function") {

            button.addEventListener(

                "click",

                onClick

            );

        }

        return button;

    }

};
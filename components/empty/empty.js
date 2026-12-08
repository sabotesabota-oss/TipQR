/* ==========================================================
   TipQR
   Empty
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Empty = {

    create({

        icon = "📭",

        title = "Nada encontrado",

        message = "Ainda não existem informações para exibir."

    } = {}) {

        const empty = document.createElement("div");

        empty.className = "tipqr-empty";

        empty.innerHTML = `

            <div class="tipqr-empty-icon">

                ${icon}

            </div>

            <div class="tipqr-empty-title">

                ${title}

            </div>

            <div class="tipqr-empty-message">

                ${message}

            </div>

        `;

        return empty;

    }

};
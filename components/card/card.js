/* ==========================================================
   TipQR
   Card
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Card = {

    create({

        icon = "📊",

        title = "Título",

        value = "",

        footer = ""

    } = {}) {

        const card = document.createElement("div");

        card.className = "tipqr-card";

        card.innerHTML = `

            <div class="tipqr-card-header">

                <span class="tipqr-card-icon">

                    ${icon}

                </span>

            </div>

            <div class="tipqr-card-title">

                ${title}

            </div>

            <div class="tipqr-card-value">

                ${value}

            </div>

            <div class="tipqr-card-footer">

                ${footer}

            </div>

        `;

        return card;

    }

};
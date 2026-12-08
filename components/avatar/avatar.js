/* ==========================================================
   TipQR
   Avatar
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Avatar = {

    create({

        src = "",

        alt = "Avatar",

        size = "medium"

    }) {

        const avatar = document.createElement("div");

        avatar.className =
            `tipqr-avatar ${size}`;

        const image = document.createElement("img");

        image.src = src || "assets/images/avatar.png";

        image.alt = alt;

        image.onerror = () => {

            image.src = "assets/images/avatar.png";

        };

        avatar.appendChild(image);

        return avatar;

    }

};
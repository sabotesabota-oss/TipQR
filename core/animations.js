/* ==========================================================
   TipQR
   Animation Manager
   Ponto único de animação do app — nada anima "por conta
   própria", tudo passa por aqui (fade, cascata, pop, etc).
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Animations = {

    /* Tempos padronizados (em ms) */

    DURATION: {

        touch: 100,
        button: 130,
        page: 240,
        modal: 250,
        sheet: 300,
        cascade: 320

    },

    EASE: "cubic-bezier(.22,.61,.36,1)",

    /* ======================================================
       Saída da tela atual (fade + leve deslocamento)
    ====================================================== */

    pageLeave(el, distance = 10) {

        if (!el || !el.animate) return Promise.resolve();

        const anim = el.animate([

            { opacity: 1, transform: "translateY(0)" },
            { opacity: 0, transform: `translateY(-${distance}px)` }

        ], {

            duration: this.DURATION.page,
            easing: this.EASE,
            fill: "forwards"

        });

        return anim.finished.catch(() => {});

    },

    /* ======================================================
       Entrada da nova tela
    ====================================================== */

    pageEnter(el, distance = 10) {

        if (!el || !el.animate) return Promise.resolve();

        const anim = el.animate([

            { opacity: 0, transform: `translateY(${distance}px)` },
            { opacity: 1, transform: "translateY(0)" }

        ], {

            duration: this.DURATION.page,
            easing: this.EASE,
            fill: "forwards"

        });

        return anim.finished.catch(() => {});

    },

    /* ======================================================
       Cascata — elementos surgem em sequência (cards, listas)
    ====================================================== */

    cascade(elements, { delay = 50, distance = 14 } = {}) {

        const list = Array.from(elements || []);

        list.forEach((el, index) => {

            if (!el || !el.animate) return;

            el.animate([

                { opacity: 0, transform: `translateY(${distance}px)` },
                { opacity: 1, transform: "translateY(0)" }

            ], {

                duration: this.DURATION.cascade,
                delay: index * delay,
                easing: this.EASE,
                fill: "backwards"

            });

        });

    },

    /* ======================================================
       Pop — escala rápida (sucesso, badges, ícones)
    ====================================================== */

    pop(el) {

        if (!el || !el.animate) return Promise.resolve();

        const anim = el.animate([

            { transform: "scale(1)" },
            { transform: "scale(1.12)" },
            { transform: "scale(1)" }

        ], {

            duration: this.DURATION.modal,
            easing: this.EASE

        });

        return anim.finished.catch(() => {});

    },

    /* ======================================================
       Contador numérico (saldo, nota, estatísticas)
    ====================================================== */

    countTo(el, target, { duration = 700, decimals = 0, prefix = "", suffix = "", comma = false } = {}) {

        if (!el) return;

        const start = 0;

        const startTime = performance.now();

        const step = now => {

            const progress = Math.min(

                1, (now - startTime) / duration

            );

            const eased = 1 - Math.pow(1 - progress, 3);

            const value = start + (target - start) * eased;

            let formatted = value.toFixed(decimals);

            if (comma) formatted = formatted.replace(".", ",");

            el.textContent = `${prefix}${formatted}${suffix}`;

            if (progress < 1) {

                requestAnimationFrame(step);

            }

        };

        requestAnimationFrame(step);

    },

    /* ======================================================
       Vibração curta (quando suportado)
    ====================================================== */

    tap(pattern = 10) {

        if (navigator.vibrate) {

            try { navigator.vibrate(pattern); } catch {}

        }

    }

};

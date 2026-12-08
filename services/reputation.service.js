/* ==========================================================
   TipQR
   Reputation Service

   Função pura: recebe o total de avaliações de quem quer que
   seja (entregador local OU um entregador resolvido da nuvem/
   link do QR) — nunca lê o perfil local por conta própria.
   Isso é o que garante que a regra "só mostra a nota com pelo
   menos 20 avaliações" funcione igual para o entregador e
   para o cliente, não importa de onde os dados vieram.
========================================================== */

const ReputationService = {

    MIN_RATINGS: 20,

    /* ======================================================
       Retorna o nível a partir de um total de avaliações
    ====================================================== */

    getLevel(totalRatings = 0) {

        const total = totalRatings || 0;

        if (total < this.MIN_RATINGS) {

            return {

                level: 0,
                title: "Começando agora",
                icon: "🚀",
                color: "#9CA3AF",
                showRating: false

            };

        }

        if (total < 100) {

            return {

                level: 1,
                title: "Reconhecido",
                icon: "⭐",
                color: "#22C55E",
                showRating: true

            };

        }

        if (total < 500) {

            return {

                level: 2,
                title: "Profissional Reconhecido",
                icon: "🏅",
                color: "#3B82F6",
                showRating: true

            };

        }

        if (total < 1000) {

            return {

                level: 3,
                title: "Destaque TipQR",
                icon: "🏆",
                color: "#F59E0B",
                showRating: true

            };

        }

        return {

            level: 4,
            title: "Excelência TipQR",
            icon: "👑",
            color: "#F97316",
            showRating: true

        };

    },

    /* ======================================================
       Pode mostrar a nota?
    ====================================================== */

    canShowRating(totalRatings = 0) {

        return this.getLevel(totalRatings).showRating;

    },

    /* ======================================================
       Mensagem sobre o status da reputação
    ====================================================== */

    getMessage(totalRatings = 0) {

        if ((totalRatings || 0) < this.MIN_RATINGS) {

            return "Sua reputação está sendo construída. Continue oferecendo um ótimo atendimento!";

        }

        return "Sua reputação já está visível para os clientes.";

    }

};

export default ReputationService;

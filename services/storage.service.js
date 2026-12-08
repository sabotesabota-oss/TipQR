/* ==========================================================
   TipQR
   Storage Service
========================================================== */

const StorageService = {

    /* ======================================================
       Salvar
    ====================================================== */

    save(key, value) {

        try {

            localStorage.setItem(

                key,

                JSON.stringify(value)

            );

            return true;

        }

        catch (error) {

            console.error(

                "Erro ao salvar:",

                key,

                error

            );

            return false;

        }

    },

    /* ======================================================
       Buscar
    ====================================================== */

    get(key, defaultValue = null) {

        try {

            const value = localStorage.getItem(key);

            if (value === null)
                return defaultValue;

            return JSON.parse(value);

        }

        catch (error) {

            console.error(

                "Erro ao ler:",

                key,

                error

            );

            return defaultValue;

        }

    },

    /* ======================================================
       Remover
    ====================================================== */

    remove(key) {

        localStorage.removeItem(key);

    },

    /* ======================================================
       Existe?
    ====================================================== */

    has(key) {

        return localStorage.getItem(key) !== null;

    },

    /* ======================================================
       Limpar tudo
    ====================================================== */

    clear() {

        localStorage.clear();

    }

};

export default StorageService;
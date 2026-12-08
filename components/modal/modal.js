/* ==========================================================
   TipQR
   Modal
========================================================== */

window.TipQR = window.TipQR || {};

TipQR.Modal = {

    modal:null,

    header:null,

    body:null,

    init(){

        this.modal=document.getElementById("tipqrModal");

        this.header=document.getElementById("modalHeader");

        this.body=document.getElementById("modalBody");

        document
            .getElementById("modalClose")
            ?.addEventListener("click",()=>{

                this.hide();

            });

    },

    show(title,content){

        this.header.textContent=title;

        this.body.innerHTML=content;

        this.modal.classList.add("show");

    },

    hide(){

        this.modal.classList.remove("show");

    }

};
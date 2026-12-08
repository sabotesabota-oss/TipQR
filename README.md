# TipQR

> **Status: Fase Experimental**  
> Este projeto está em **fase experimental**, sendo utilizado por **poucas pessoas** em ambiente de testes para validar o fluxo, a experiência de uso no celular e a estabilidade das integrações.

**TipQR** é um Progressive Web App (PWA) criado para facilitar a avaliação de atendimentos e o envio de gorjetas opcionais via **PIX** a partir de um **QR Code** ou link compartilhável.

---

## Como funciona

O aplicativo possui dois fluxos principais:

### 1. Para o entregador / atendente
1. **Cadastro (`register`):** Criação do perfil básico do prestador.
2. **Configuração do PIX (`pixsetup`):** Cadastro da chave PIX, nome e cidade para recebimento.
3. **Configuração de recompensas (`rewardsetup`):** Definição dos valores sugeridos de gorjeta.
4. **Compartilhamento (`share`):** Geração do link e QR Code para apresentar aos clientes.
5. **Painel e Histórico (`dashboard` / `history` / `automation`):** Acompanhamento das avaliações recebidas, histórico de gorjetas e automações.

### 2. Para o cliente
1. **Acesso via QR Code (`home` / `recognize`):** O cliente escaneia o QR Code e identifica o atendente.
2. **Avaliação (`rating`):** Escolha de 1 a 5 estrelas para o atendimento.
3. **Gorjeta via PIX (`pix`):** Opção de enviar uma gorjeta via PIX com valores sugeridos proporcionais à avaliação.
4. **Resumo e Agradecimento (`summary` / `thanks`):** Confirmação do envio e tela final de agradecimento.

---

## Estrutura do projeto

- `index.html`, `manifest.json`, `sw.js` — Base do PWA e registro do Service Worker.
- `core/` — Motor da aplicação (`app.js`, `config.js`, `router.js`, `storage.js`, `events.js`, `ui.js`, `animations.js`, `helpers.js`).
- `components/` — Componentes reutilizáveis de interface (`avatar`, `brand`, `button`, `card`, `dialog`, `empty`, `loader`, `modal`, `progress`, `toast`).
- `pages/` — Telas da aplicação (`splash`, `home`, `register`, `pixsetup`, `rewardsetup`, `share`, `dashboard`, `history`, `automation`, `recognize`, `rating`, `pix`, `summary`, `thanks`).
- `services/` — Serviços de dados, PIX, perfil, reputação, sessão e integração em nuvem.
- `css/` — Estilos globais, tema escuro (`#0F1115`), animações e responsividade mobile.
- `netlify/functions/` & `netlify.toml` — Funções serverless (`courier-get`, `courier-save`, `pix-confirm`, `pix-status`, `pix-webhook`, `rating-submit`, `tip-submit`, `ping`) usando `@netlify/blobs`.
- `assets/` — Logotipos, ícones do PWA e ilustrações do mascote *(arquivos binários `.png`)*.

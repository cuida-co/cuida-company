// cuida: ponto único do e-mail de contato. Todo link com data-mail recebe este endereço.
// Próximo: oi@cuidacompany.com.br. Só trocar depois que essa caixa RECEBER um e-mail de teste.
// O HTML guarda o endereço atual como reserva para quem navega sem JavaScript.
// Ao trocar aqui, rodar também: python3 tools/monta.py (atualiza a reserva no HTML e o llms.txt).
(function () {
  var EMAIL = "oi@cuidacompany.com.br";
  window.CUIDA_EMAIL = EMAIL;
  // WhatsApp público (o mesmo do moziverso, confirmado pela Mozi em 10/11/2026). Só número, com DDI.
  window.CUIDA_WHATS = { numero: "5571996551316", texto: "(71) 99655-1316" };
  function aplica(raiz) {
    raiz.querySelectorAll("a[data-mail]").forEach(function (a) {
      var s = a.getAttribute("data-assunto");
      a.href = "mailto:" + EMAIL + (s ? "?subject=" + encodeURIComponent(s) : "");
      if (a.hasAttribute("data-mostra")) a.textContent = EMAIL;
    });
  }
  window.CUIDA_APLICA_EMAIL = aplica;
  aplica(document);
})();

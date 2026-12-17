// cuida: ponto único do e-mail de contato. Todo link com data-mail recebe este endereço.
// Próximo: oi@cuidacompany.com.br. Só trocar depois que essa caixa RECEBER um e-mail de teste.
// O HTML guarda o endereço atual como reserva para quem navega sem JavaScript.
// Ao trocar aqui, rodar também: python3 tools/monta.py (atualiza a reserva no HTML e o llms.txt).
(function () {
  var EMAIL = "oi@cuidacompany.com.br";
  window.CUIDA_EMAIL = EMAIL;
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

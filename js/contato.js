// cuida: ponto único do e-mail de contato. Todo link com data-mail recebe este endereço.
// Próximo: oi@cuidacompany.com.br. Só trocar depois que essa caixa RECEBER um e-mail de teste.
// O HTML guarda o endereço atual como reserva para quem navega sem JavaScript.
// Ao trocar aqui, rodar também: python3 tools/monta.py (atualiza a reserva no HTML e o llms.txt).
(function () {
  var EMAIL = "oi@cuidacompany.com.br";
  window.CUIDA_EMAIL = EMAIL;
  // WhatsApp público (o mesmo do moziverso, confirmado pela Mozi em 10/11/2026). Só número, com DDI.
  window.CUIDA_WHATS = { numero: "5571996551316", texto: "(71) 99655-1316" };
  // se a pessoa já fez o quiz, a mensagem do WhatsApp é o resultado dele (guardado só neste navegador, por js/quiz.js)
  function textoQuiz() {
    try {
      var q = JSON.parse(sessionStorage.getItem("cuida-quiz") || "null");
      return q && q.resumo ? "Oi, Cuida! Fiz o quiz do site.\n\n" + q.resumo + "\n\nQuero falar sobre esse caminho." : "";
    } catch (e) { return ""; }
  }
  function aplica(raiz) {
    raiz.querySelectorAll("a[data-mail]").forEach(function (a) {
      var s = a.getAttribute("data-assunto");
      a.href = "mailto:" + EMAIL + (s ? "?subject=" + encodeURIComponent(s) : "");
      if (a.hasAttribute("data-mostra")) a.textContent = EMAIL;
    });
    // botão de WhatsApp: abre a conversa com a mensagem já escrita (data-texto, ou um oi com a página de onde a pessoa veio)
    raiz.querySelectorAll("a[data-whats]").forEach(function (a) {
      var texto = a.getAttribute("data-texto") || textoQuiz() || "Oi, Cuida! Vim pelo site (" + (document.title || location.pathname).replace(/\s*·\s*Cuida$/, "").split(":")[0] + ") e queria conversar.";
      a.href = "https://wa.me/" + window.CUIDA_WHATS.numero + "?text=" + encodeURIComponent(texto);
      a.target = "_blank";
      if (a.hasAttribute("data-mostra")) a.textContent = window.CUIDA_WHATS.texto;
    });
  }
  window.CUIDA_APLICA_EMAIL = aplica;
  aplica(document);
})();

// cuida: formulário de /contato/. Espelha o do moziverso: sem backend, monta a mensagem e abre o
// WhatsApp público (js/contato.js, CUIDA_WHATS) com o texto pronto. Falta só a pessoa apertar enviar lá.
// Vindo do quiz (?de=quiz), a mensagem já traz o resumo do resultado.
(function () {
  var form = document.getElementById("contato-form");
  if (!form) return;
  var status = document.getElementById("form-status");
  var W = window.CUIDA_WHATS;

  var assunto = new URLSearchParams(location.search).get("assunto");
  if (assunto && !form.msg.value) form.msg.value = "Quero conversar sobre: " + assunto + ".\n\nO que eu faço e onde trava:\n";
  if (/[?&]de=quiz\b/.test(location.search)) {
    try {
      var q = JSON.parse(sessionStorage.getItem("cuida-quiz") || "null");
      if (q && q.resumo) form.msg.value = (form.msg.value ? form.msg.value + "\n\n" : "") + q.resumo + "\n\nQuero falar sobre esse caminho.";
    } catch (e) { /* sem resumo, o campo fica em branco */ }
  }

  function aviso(texto, erro) {
    status.hidden = false; status.textContent = texto;
    status.classList.toggle("is-erro", !!erro);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    form.querySelectorAll(".campo").forEach(function (c) { c.classList.remove("tem-erro"); });
    var falta = Array.prototype.filter.call(form.elements, function (f) { return f.required && !f.checkValidity(); });
    if (falta.length) {
      falta.forEach(function (f) { f.closest(".campo").classList.add("tem-erro"); });
      aviso("Faltou preencher algum campo. Confere e tenta de novo.", true);
      falta[0].focus();
      return;
    }
    var nome = form.nome.value.trim(), email = form.email.value.trim(), msg = form.msg.value.trim();
    var corpo = "Oi, Cuida! Sou " + nome + ".\n\n" + msg + "\n\n—\n" + nome + "\n" + email;
    var url = "https://wa.me/" + W.numero + "?text=" + encodeURIComponent(corpo);
    aviso("Abrindo o WhatsApp com a mensagem pronta. É só enviar por lá.", false);
    if (!window.open(url, "_blank", "noopener")) window.location.href = url;
  });
})();

/* cuida: banner de desconto depois de um tempo parado na home.
   Aparece uma vez por sessão, depois de PARADO_MS sem mouse, rolagem, toque ou tecla. Fechou, não volta por 24 h.
   Tudo o que muda (tempo, oferta, prazo, link) está em OFERTA. */
(function () {
  "use strict";
  var OFERTA = {
    ativa: false,                       // desligada até a Mozi confirmar desconto, prazo e link
    paradoMs: 40000,
    ate: "2026-12-25T23:59:00-03:00",
    selo: "Só até 25/12",
    titulo: "Antes de ir: tem desconto pra começar.",
    texto: "Os kits da Cuida estão com preço de fim de ano até o dia 25. Pagamento único, sem assinatura.",
    destaque: "XX% OFF",               // PREENCHER
    cta: "Quero o desconto",
    href: "/ajeita-meu-insta/",
    volta: "Ver os kits",
    hrefVolta: "/kits/"
  };
  if (!OFERTA.ativa) return;
  var CHAVE = "cuida-oferta-fechada";
  try { if (sessionStorage.getItem("cuida-oferta-vista") || Date.now() - Number(localStorage.getItem(CHAVE) || 0) < 864e5) return; } catch (e) {}
  var fim = Date.parse(OFERTA.ate);
  if (fim && fim < Date.now()) return;

  var parado, el, antes;
  var eventos = ["mousemove", "scroll", "keydown", "touchstart", "click"];
  function arma() { clearTimeout(parado); parado = setTimeout(mostra, OFERTA.paradoMs); }
  eventos.forEach(function (e) { addEventListener(e, arma, { passive: true }); });
  arma();

  function dois(n) { return (n < 10 ? "0" : "") + n; }
  function mostra() {
    if (el) return;
    eventos.forEach(function (e) { removeEventListener(e, arma); });
    try { sessionStorage.setItem("cuida-oferta-vista", "1"); } catch (e) {}
    antes = document.activeElement;
    el = document.createElement("div");
    el.className = "oferta";
    el.innerHTML =
      '<div class="oferta__caixa" role="dialog" aria-modal="true" aria-labelledby="oferta-t" tabindex="-1">' +
      '<button class="oferta__x" type="button" aria-label="Fechar">×</button>' +
      '<p class="oferta__selo mono">' + OFERTA.selo + '</p>' +
      '<p class="oferta__num" aria-hidden="true">' + OFERTA.destaque + '</p>' +
      '<h2 id="oferta-t">' + OFERTA.titulo + '</h2>' +
      '<p class="oferta__txt">' + OFERTA.texto + '</p>' +
      (fim ? '<p class="oferta__tempo mono" aria-live="off"><span data-t></span></p>' : '') +
      '<p class="oferta__acoes"><a class="cta cta--branco" href="' + OFERTA.href + '">' + OFERTA.cta + '</a> <a class="cta" href="' + OFERTA.hrefVolta + '">' + OFERTA.volta + '</a></p>' +
      '</div>';
    document.body.appendChild(el);
    var caixa = el.querySelector(".oferta__caixa");
    requestAnimationFrame(function () { el.classList.add("is-aberta"); caixa.focus(); });
    var t = el.querySelector("[data-t]");
    function conta() {
      var s = Math.max(0, Math.floor((fim - Date.now()) / 1000));
      t.textContent = Math.floor(s / 86400) + " d  " + dois(Math.floor(s % 86400 / 3600)) + " h  " + dois(Math.floor(s % 3600 / 60)) + " min  " + dois(s % 60) + " s";
    }
    var tick;
    if (t) { conta(); tick = setInterval(conta, 1000); }
    function fecha() {
      clearInterval(tick); el.classList.remove("is-aberta");
      try { localStorage.setItem(CHAVE, String(Date.now())); } catch (e) {}
      setTimeout(function () { el.remove(); if (antes && antes.focus) antes.focus(); }, 250);
      removeEventListener("keydown", tecla);
    }
    function tecla(ev) {
      if (ev.key === "Escape") return fecha();
      if (ev.key !== "Tab") return;
      var f = caixa.querySelectorAll("a, button"), a = f[0], z = f[f.length - 1];
      if (ev.shiftKey && (document.activeElement === a || document.activeElement === caixa)) { ev.preventDefault(); z.focus(); }
      else if (!ev.shiftKey && document.activeElement === z) { ev.preventDefault(); a.focus(); }
    }
    addEventListener("keydown", tecla);
    el.querySelector(".oferta__x").addEventListener("click", fecha);
    el.addEventListener("click", function (ev) { if (ev.target === el) fecha(); });
  }
})();

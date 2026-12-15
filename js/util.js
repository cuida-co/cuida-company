/* cuida: utilidades compartilhadas pelas duas versões do site (montar elementos, formatar reais). */
(function () {
  "use strict";

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (attrs[k] === true) n.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  var brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
  function money(v) { return brl.format(v).replace(/\s/g, " "); }

  /* mantido para os textos dos dados passarem por um lugar só */
  function fill(s) { return String(s); }

  /* botão-link. c = { texto, destino, nome?, nomeVisivel?, pendente? }. "pendente" marca destino ainda não confirmado. */
  function cta(c, extra) {
    var a = el("a", { class: "cta " + (extra || ""), href: c.destino });
    if (/^mailto:/.test(c.destino)) { a.setAttribute("data-mail", ""); a.setAttribute("data-assunto", c.nome || "Contato"); }
    if (c.nome && c.nomeVisivel) a.appendChild(el("span", { class: "cta__txt", text: c.texto + ", " + c.nome }));
    else {
      a.appendChild(document.createTextNode(c.texto));
      if (c.nome) a.appendChild(el("span", { class: "sr", text: ", " + c.nome }));
    }
    if (c.pendente) a.setAttribute("data-pendente", c.pendente);
    return a;
  }

  window.CUIDA_UTIL = { el: el, money: money, fill: fill, cta: cta };
})();

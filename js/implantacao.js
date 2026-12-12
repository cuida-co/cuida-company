/* cuida — monta a seção "portfólio por setor + Implantação Cuida + aplicação" a partir de js/dados.js.
   Para trocar texto, preço, status ou destino, edite js/dados.js, não este arquivo. */
(function () {
  "use strict";
  var D = window.CUIDA_DADOS;
  if (!D) return;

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
  function money(v) { return brl.format(v).replace(/ /g, " "); }
  function fill(s) {
    return s.replace("{implantacao}", money(D.oferta.implantacao.valor)).replace(/\{faixaAlta\}/g, money(D.oferta.faixaAlta));
  }
  function sentence(list) {
    if (list.length < 2) return list.join("");
    return list.slice(0, -1).join(", ") + " e " + list[list.length - 1];
  }
  function cta(c, extra) {
    var a = el("a", { class: "cta " + (extra || ""), href: c.destino });
    a.appendChild(document.createTextNode(c.texto));
    if (c.nome) a.appendChild(el("span", { class: "sr", text: ", " + c.nome }));
    if (c.pendente) a.setAttribute("data-pendente", c.pendente);
    return a;
  }

  /* ---------- A. portfólio por setor ---------- */
  var app = document.getElementById("setores-app");
  if (app) {
    app.textContent = "";
    var lista = el("div", { class: "setor__lista", role: "group", "aria-label": "setor" });
    var cards = el("div", { class: "setor__cards", id: "setor-cards" });
    var anuncio = el("p", { class: "sr", "aria-live": "polite", id: "setor-anuncio" });
    var botoes = [], paineis = [];

    D.setores.forEach(function (s, i) {
      var btn = el("button", { type: "button", class: "setor__btn", "aria-pressed": i === 0 ? "true" : "false", "aria-controls": "setor-" + s.id, text: s.rotulo });
      botoes.push(btn); lista.appendChild(btn);

      var capa = el("div", { class: "setor-card__capa", "data-tom": s.tom });
      if (s.imagem) {
        capa.classList.add("tem-imagem");
        capa.appendChild(el("img", { src: s.imagem, alt: s.alt, loading: "lazy" }));
      }
      capa.appendChild(el("h3", { class: "setor-card__nome", text: s.iniciativa }));
      capa.appendChild(el("p", { class: "setor-card__funcao", text: s.funcao }));
      capa.appendChild(el("p", { class: "setor-card__status mono" }, [el("span", { class: "sr", text: "status: " }), s.status]));

      var texto = el("div", { class: "setor-card__texto" }, [
        el("h4", { class: "mono", text: "o problema" }), el("p", { text: s.problema }),
        el("h4", { class: "mono", text: "o que foi construído" }), el("p", { text: s.construido })
      ]);
      var saidas = el("div", { class: "setor-card__saidas" });
      s.ctasPrincipais.forEach(function (c) { saidas.appendChild(cta(c, "cta--cheio")); });
      var sec = el("a", { class: "link-seta", href: s.ctaSecundario.destino }, [
        el("span", { class: "mono", text: "implantação cuida" }), el("span", { class: "link-seta__txt", text: s.ctaSecundario.texto.toLowerCase() })
      ]);
      sec.appendChild(el("span", { class: "sr", text: ": aplicar à implantação" }));
      texto.appendChild(saidas); texto.appendChild(sec);

      var painel = el("article", { class: "setor-card" + (i === 0 ? " is-ativo" : ""), id: "setor-" + s.id, "aria-label": s.rotulo }, [capa, texto]);
      paineis.push(painel); cards.appendChild(painel);
    });

    function ativar(i, anunciar) {
      botoes.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      paineis.forEach(function (p, j) { p.classList.toggle("is-ativo", j === i); });
      if (anunciar) anuncio.textContent = "setor: " + D.setores[i].rotulo + ", " + D.setores[i].iniciativa + ", " + D.setores[i].status;
    }
    botoes.forEach(function (b, i) { b.addEventListener("click", function () { ativar(i, true); }); });
    app.appendChild(lista); app.appendChild(cards); app.appendChild(anuncio);
  }

  /* ---------- C. oferta ---------- */
  var O = D.oferta;
  var entra = document.getElementById("oferta-entra");
  if (entra) { entra.textContent = ""; O.entregaveis.forEach(function (t) { entra.appendChild(el("li", { text: t })); }); }
  var fora = document.getElementById("oferta-fora");
  if (fora) { fora.textContent = ""; fora.appendChild(el("p", { text: sentence(O.exclusoes).replace(/^./, function (c) { return c.toUpperCase(); }) + ". " + O.exclusoesFecho })); }
  var ficha = document.getElementById("oferta-ficha");
  if (ficha) {
    ficha.textContent = "";
    [["diagnóstico", O.diagnostico], ["implantação", O.implantacao], ["sustentação", O.sustentacao]].forEach(function (par) {
      var v = par[1];
      ficha.appendChild(el("li", {}, [
        el("span", { class: "ficha__nome mono", text: par[0] }),
        el("span", { class: "ficha__valor" }, [money(v.valor), v.sufixo ? el("span", { class: "ficha__sufixo", text: v.sufixo }) : null]),
        el("span", { class: "ficha__nota mono", text: v.nota })
      ]));
    });
    ficha.appendChild(el("li", { class: "ficha__cond mono", text: O.condicoes }));
  }
  var aviso = document.getElementById("oferta-aviso"); if (aviso) aviso.textContent = O.avisoBotao;
  var comp = document.getElementById("oferta-compromisso"); if (comp) comp.textContent = O.compromisso;
  var linha = document.getElementById("oferta-linha");
  if (linha) { linha.textContent = ""; O.linhaDoTempo.forEach(function (f) {
    linha.appendChild(el("li", {}, [el("span", { class: "mono", text: f.rotulo }), el("span", { text: f.texto })]));
  }); }
  var espera = document.getElementById("aplic-espera"); if (espera) espera.textContent = D.aplicacao.listaDeEspera;

  /* ---------- D. aplicação ---------- */
  var form = document.getElementById("aplic-form");
  if (!form) return;
  var A = D.aplicacao;
  form.textContent = "";
  var refs = {};

  A.campos.forEach(function (c) {
    var wrap, id = "f-" + c.id, erroId = id + "-erro", ajudaId = id + "-ajuda";
    var describedby = [];
    var erro = el("p", { class: "campo__erro", id: erroId, hidden: true });
    var ajuda = c.ajuda ? el("p", { class: "campo__ajuda mono", id: ajudaId, text: c.ajuda }) : null;
    if (ajuda) describedby.push(ajudaId);
    describedby.push(erroId);

    if (c.tipo === "radio") {
      wrap = el("fieldset", { class: "campo", "aria-describedby": describedby.join(" ") });
      wrap.appendChild(el("legend", { class: "campo__rotulo", text: c.rotulo }));
      var grupo = el("div", { class: "opcoes" });
      c.opcoes.forEach(function (o, i) {
        var texto = fill(o);
        var inp = el("input", { type: "radio", name: c.id, value: texto, id: id + "-" + i, required: false });
        grupo.appendChild(el("label", { class: "opcao", for: id + "-" + i }, [inp, el("span", { text: texto })]));
      });
      wrap.appendChild(grupo);
      if (ajuda) wrap.appendChild(ajuda);
      if (c.abaixoDaFaixa != null) {
        var av = el("p", { class: "campo__aviso", id: id + "-aviso", role: "status", hidden: true });
        var kits = el("span", {}, [" ", el("a", { href: "#kitcore", text: "Kit Core" }), ", ", el("a", { href: "#editai", text: "Edit AI" }), "."]);
        av.appendChild(document.createTextNode(A.avisoAbaixoDaFaixa)); av.appendChild(kits);
        wrap.appendChild(av);
        grupo.addEventListener("change", function () {
          var marcado = form.querySelector('input[name="' + c.id + '"]:checked');
          var idx = marcado ? Array.prototype.indexOf.call(grupo.querySelectorAll("input"), marcado) : -1;
          av.hidden = idx !== c.abaixoDaFaixa;
        });
      }
      wrap.appendChild(erro);
    } else {
      wrap = el("div", { class: "campo" });
      wrap.appendChild(el("label", { class: "campo__rotulo", for: id, text: c.rotulo }));
      if (ajuda) wrap.appendChild(ajuda);
      var ctl;
      if (c.tipo === "textarea") ctl = el("textarea", { id: id, name: c.id, rows: "5" });
      else if (c.tipo === "select") {
        ctl = el("select", { id: id, name: c.id }, [el("option", { value: "", text: "escolha uma opção" })].concat(c.opcoes.map(function (o) { return el("option", { value: o, text: o }); })));
      } else ctl = el("input", { id: id, name: c.id, type: c.tipo, autocomplete: c.autocomplete || "off" });
      ctl.setAttribute("aria-describedby", describedby.join(" "));
      wrap.appendChild(ctl); wrap.appendChild(erro);
    }
    refs[c.id] = { campo: c, wrap: wrap, erro: erro };
    form.appendChild(wrap);
  });

  var estado = el("p", { class: "aplic__estado", role: "status", hidden: true, tabindex: "-1" });
  form.appendChild(el("button", { type: "submit", class: "cta cta--cheio cta--largo", text: "Enviar aplicação" }));
  form.appendChild(estado);
  form.appendChild(el("p", { class: "aplic__priv mono", text: A.privacidade }));

  function valor(c) {
    if (c.tipo === "radio") { var m = form.querySelector('input[name="' + c.id + '"]:checked'); return m ? m.value : ""; }
    return form.elements[c.id].value.trim();
  }
  function validar() {
    var primeiro = null;
    A.campos.forEach(function (c) {
      var r = refs[c.id], v = valor(c), msg = "";
      if (c.obrigatorio && !v) msg = c.tipo === "radio" || c.tipo === "select" ? "escolha uma opção." : "preencha este campo.";
      else if (c.tipo === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) msg = "confira o e-mail: falta algo, por exemplo o @ ou o domínio.";
      r.erro.hidden = !msg; r.erro.textContent = msg ? "erro: " + msg : "";
      var alvo = c.tipo === "radio" ? r.wrap.querySelector("input") : form.elements[c.id];
      if (c.tipo === "radio") r.wrap.setAttribute("aria-invalid", msg ? "true" : "false"); else alvo.setAttribute("aria-invalid", msg ? "true" : "false");
      r.wrap.classList.toggle("tem-erro", !!msg);
      if (msg && !primeiro) primeiro = alvo;
    });
    return primeiro;
  }
  function dados() {
    var o = {}; A.campos.forEach(function (c) { o[c.id] = valor(c); }); return o;
  }
  function mostrar(msg, tipo) {
    estado.hidden = false; estado.className = "aplic__estado " + (tipo || ""); estado.textContent = msg; estado.focus();
  }
  function sucesso() {
    form.hidden = true;
    var ok = document.getElementById("aplic-ok");
    if (ok) { ok.textContent = A.textoSucesso; ok.hidden = false; ok.focus(); }
  }

  form.setAttribute("novalidate", "");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var invalido = validar();
    if (invalido) { mostrar("tem campo para ajustar. confira os avisos em vermelho.", "is-erro"); invalido.focus(); return; }
    var d = A.destino || {}, v = dados();
    if (d.tipo === "mailto" && d.valor) {
      var corpo = A.campos.map(function (c) { return c.rotulo + ": " + v[c.id]; }).join("\n");
      window.location.href = "mailto:" + d.valor + "?subject=" + encodeURIComponent("Aplicação Implantação Cuida: " + v.nome) + "&body=" + encodeURIComponent(corpo);
      sucesso();
    } else if (d.tipo === "post" && d.valor) {
      mostrar("enviando…", "");
      fetch(d.valor, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(v) })
        .then(function (r) { if (!r.ok) throw new Error("status " + r.status); sucesso(); })
        .catch(function () { mostrar("não deu para enviar agora. tente de novo daqui a pouco.", "is-erro"); });
    } else {
      // sem destino confirmado: não finge sucesso e não manda para lugar nenhum
      mostrar("{{confirmar: destino do formulário de aplicação}} o formulário está pronto, mas o envio ainda não está ligado a nenhum destino. nada foi enviado.", "is-aviso");
    }
  });
})();

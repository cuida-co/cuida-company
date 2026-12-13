/* cuida: monta a VERSÃO ALTERNATIVA (alternativo/index.html) a partir de js/dados-v2.js.
   Para trocar texto, status, preço, novidade ou pergunta, edite os arquivos de dados, não este. */
(function () {
  "use strict";
  var D = window.CUIDA_V2, U = window.CUIDA_UTIL;
  if (!D || !U) return;
  var el = U.el, fill = U.fill, cta = U.cta, money = U.money;
  function $(id) { return document.getElementById(id); }
  function limpa(n) { n.textContent = ""; return n; }
  /* atributos de um nome de exibição: nomes de D.grafiaFixa mantêm a caixa (CSS: [data-grafia="fixa"]) */
  function nomeAttrs(classe, texto) {
    var a = { class: classe, text: texto };
    if ((D.grafiaFixa || []).indexOf(texto) > -1) a["data-grafia"] = "fixa";
    return a;
  }

  /* ---------- 1. cabeçalho: menu recolhido no celular ---------- */
  var tog = $("menu-toggle"), nav = $("menu-nav");
  if (tog && nav) {
    function fecha() { tog.setAttribute("aria-expanded", "false"); nav.classList.remove("is-aberto"); }
    tog.addEventListener("click", function () {
      var abre = tog.getAttribute("aria-expanded") !== "true";
      tog.setAttribute("aria-expanded", abre ? "true" : "false");
      nav.classList.toggle("is-aberto", abre);
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) fecha(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && nav.classList.contains("is-aberto")) { fecha(); tog.focus(); } });
  }

  /* ---------- 3. novidades, com expiração ---------- */
  var nov = $("novidades-app");
  if (nov) {
    var q = new URLSearchParams(window.location.search).get("hoje");   // ?hoje=2027-01-10 para conferir a expiração
    var hoje = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? new Date(q + "T12:00:00") : new Date();
    var vivas = D.novidades.filter(function (n) { return !n.expira || new Date(n.expira + "T23:59:59") >= hoje; });
    limpa(nov);
    vivas.forEach(function (n) {
      nov.appendChild(el("article", { class: "nov__item" }, [
        el("h3", { text: n.titulo }), el("p", { text: n.texto }), cta(n.cta, "cta--branco")
      ]));
    });
    if (!vivas.length) { var sec = $("novidades"); if (sec) sec.hidden = true; }
  }

  /* ---------- 4. comece por aqui ---------- */
  var pf = $("perfis-app");
  if (pf) {
    limpa(pf);
    var grupo = el("div", { class: "perfil__lista", role: "group", "aria-label": "quem você é" });
    var painel = el("div", { class: "perfil__painel", id: "perfil-painel", role: "region", "aria-live": "polite", "aria-label": "solução indicada" });
    var bts = D.perfis.map(function (p, i) {
      var b = el("button", { type: "button", class: "setor__btn", "aria-pressed": i === 0 ? "true" : "false", "aria-controls": "perfil-painel", text: p.rotulo });
      b.addEventListener("click", function () { mostra(i); });
      grupo.appendChild(b); return b;
    });
    function mostra(i) {
      var p = D.perfis[i];
      bts.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i ? "true" : "false"); });
      limpa(painel);
      painel.appendChild(el("div", { class: "perfil__dor" }, [el("p", { class: "mono", text: "a dor" }), el("p", { class: "perfil__frase", text: p.dor })]));
      painel.appendChild(el("div", { class: "perfil__sol" }, [
        el("p", { class: "mono", text: "a solução indicada" }),
        el("h3", nomeAttrs("perfil__nome", p.iniciativa)),
        el("p", { text: p.solucao }),
        el("p", { class: "mono", text: "status: " + p.status }),
        el("p", { class: "perfil__ctas" }, p.ctas.map(function (c) { return cta(c, "cta--cheio"); }))
      ]));
    }
    pf.appendChild(grupo); pf.appendChild(painel); mostra(0);
  }

  /* ---------- 5. seis iniciativas: bloco inteiro clicável ---------- */
  var ini = $("iniciativas-app");
  if (ini) {
    limpa(ini);
    D.iniciativas.forEach(function (n) {
      var ctas = el("p", { class: "ini2__ctas" }, n.ctas.map(function (c, i) { return cta(c, i === 0 ? "ini2__principal" : "ini2__extra"); }));
      ini.appendChild(el("article", { class: "ini2 reveal", id: n.id, "data-tom": n.tom }, [
        el("p", { class: "mono", "aria-hidden": "true", text: n.num }),
        el("h3", nomeAttrs("ini2__nome", n.nome)),
        el("p", { class: "ini2__funcao", text: n.funcao }),
        el("p", { class: "ini2__status mono" }, [el("span", { class: "sr", text: "status: " }), n.status]),
        ctas
      ]));
    });
  }

  /* ---------- 6. plataformas: painel e conversa de exemplo ---------- */
  var pl = D.plataformas, painelEl = $("plat-painel"), chat = $("plat-chat"), fichas = $("plat-fichas");
  if (painelEl) {
    limpa(painelEl);
    painelEl.appendChild(el("p", { class: "plat__rotulo mono" }, [pl.painel.rotulo, el("span", { class: "plat__exemplo", text: pl.painel.aviso })]));
    pl.painel.blocos.forEach(function (b) {
      painelEl.appendChild(el("div", { class: "plat__bloco" }, [
        el("h4", { class: "mono", text: b.titulo }),
        el("ul", {}, b.itens.map(function (t) { return el("li", { text: t }); }))
      ]));
    });
    painelEl.appendChild(el("dl", { class: "plat__numeros" }, pl.painel.numeros.map(function (n) {
      return el("div", {}, [el("dt", { class: "mono", text: n.rotulo }), el("dd", { text: n.valor })]);
    })));
  }
  if (chat) {
    limpa(chat);
    chat.appendChild(el("p", { class: "plat__rotulo mono", text: pl.conversaRotulo }));
    pl.conversa.forEach(function (m) {
      chat.appendChild(el("p", { class: "balao balao--" + m.de }, [el("span", { class: "sr", text: m.de === "cuida" ? "cuida: " : "pessoa: " }), m.texto]));
    });
  }
  if (fichas) { limpa(fichas); pl.fichas.forEach(function (f) { fichas.appendChild(el("li", { class: "mono", text: f })); }); }

  /* ---------- 7. catálogo expansível, um item aberto por vez ---------- */
  var cat = $("catalogo-app");
  if (cat) {
    limpa(cat);
    var itens = [];
    D.catalogo.forEach(function (c, i) {
      var id = "cat-" + (i + 1), num = String(i + 1).padStart(2, "0");
      var painelC = el("div", { class: "cat__painel", id: id, hidden: true }, [
        el("ul", { class: "cat__marcas" }, c.marcadores.map(function (m) { return el("li", { text: m }); })),
        el("p", {}, [cta(c.cta, "cta--cheio")])
      ]);
      var btn = el("button", { type: "button", class: "cat__btn", "aria-expanded": "false", "aria-controls": id }, [
        el("span", { class: "mono cat__num", "aria-hidden": "true", text: num }),
        el("span", nomeAttrs("cat__nome", c.nome)),
        el("span", { class: "cat__funcao", text: fill(c.funcao) }),
        el("span", { class: "cat__selo mono" }, [el("span", { class: "sr", text: "status: " }), c.selo])
      ]);
      var li = el("li", { class: "cat__item" }, [el("h3", {}, [btn]), painelC]);
      btn.addEventListener("click", function () { abre(i, btn.getAttribute("aria-expanded") !== "true"); });
      itens.push({ li: li, btn: btn, painel: painelC });
      cat.appendChild(li);
    });
    function abre(i, on) {
      itens.forEach(function (it, j) {
        var ativo = j === i && on;
        it.btn.setAttribute("aria-expanded", ativo ? "true" : "false");
        it.painel.hidden = !ativo;
        it.li.classList.toggle("is-aberto", ativo);
      });
    }
    abre(0, true);
  }

  /* ---------- 8. calculadora de horas devolvidas ---------- */
  var calc = $("calc-app");
  if (calc) {
    var C = D.calculadora, vals = {}, saidas = {};
    limpa(calc);
    var controles = el("div", { class: "calc__campos" });
    C.campos.forEach(function (f) {
      var id = "calc-" + f.id;
      var inp = el("input", { type: "range", id: id, min: f.min, max: f.max, step: f.passo, value: f.padrao });
      // campo numérico ao lado: quem não acerta o controle deslizante (toque, leitor de tela, teclado) digita o valor
      var num = el("input", { type: "number", class: "calc__num", id: id + "-n", min: f.min, max: f.max, step: f.passo, value: f.padrao, inputmode: "numeric", "aria-label": f.rotulo + ", digitar o valor" });
      var un = el("span", { class: "calc__un mono", "aria-hidden": "true", text: f.unidade });
      vals[f.id] = f.padrao; saidas[f.id] = { range: inp, num: num };
      function define(v, fala) {
        if (!isFinite(v)) return;
        v = Math.min(f.max, Math.max(f.min, v));
        vals[f.id] = v; inp.value = v;
        atualiza(fala);
      }
      inp.addEventListener("input", function () { num.value = inp.value; define(Number(inp.value), false); });
      inp.addEventListener("change", function () { define(Number(inp.value), true); });
      num.addEventListener("input", function () { if (num.value !== "") define(Number(num.value), false); });
      num.addEventListener("change", function () { if (num.value === "") num.value = vals[f.id]; define(Number(num.value), true); num.value = vals[f.id]; });
      controles.appendChild(el("div", { class: "calc__campo" }, [el("label", { for: id, text: f.rotulo }), el("div", { class: "calc__linha" }, [inp, el("span", { class: "calc__digita" }, [un, num])])]));
    });
    var fmtH = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
    var res = {
      horas: el("p", { class: "calc__res-valor", id: "calc-r-horas" }),
      mes: el("p", { class: "calc__res-valor", id: "calc-r-mes" }),
      ano: el("p", { class: "calc__res-valor", id: "calc-r-ano" })
    };
    var anuncio = el("p", { class: "sr", role: "status", "aria-live": "polite" });
    function atualiza(fala) {
      var horas = vals.horas * (vals.parte / 100) * C.semanasPorMes;
      var mes = horas * vals.valor, ano = mes * 12;
      res.horas.textContent = fmtH.format(horas) + " h"; res.mes.textContent = money(Math.round(mes)); res.ano.textContent = money(Math.round(ano));
      if (fala) anuncio.textContent = "estimativa: " + fmtH.format(horas) + " horas devolvidas por mês, " + money(Math.round(mes)) + " por mês, " + money(Math.round(ano)) + " em um ano.";
    }
    var resultado = el("div", { class: "calc__res" }, [
      el("div", {}, [el("p", { class: "mono", text: "horas devolvidas por mês" }), res.horas]),
      el("div", {}, [el("p", { class: "mono", text: "valor dessas horas por mês" }), res.mes]),
      el("div", {}, [el("p", { class: "mono", text: "valor em um ano" }), res.ano])
    ]);
    calc.appendChild(controles); calc.appendChild(resultado); calc.appendChild(anuncio);
    calc.appendChild(el("p", { class: "calc__honesto", text: C.honestidade }));
    atualiza(false);
  }

  /* ---------- 9. como funciona ---------- */
  var passos = $("passos-app");
  if (passos) {
    limpa(passos);
    D.passos.forEach(function (p, i) {
      passos.appendChild(el("li", { class: "passo" }, [
        el("span", { class: "mono passo__num", "aria-hidden": "true", text: String(i + 1).padStart(2, "0") }),
        el("h3", { text: p.titulo }), el("p", { text: p.texto })
      ]));
    });
  }

  /* ---------- 11. dados e limites ---------- */
  var lim = $("limites-app");
  if (lim) { limpa(lim); D.limites.forEach(function (l) { lim.appendChild(el("article", { class: "ficha2" }, [el("h3", { text: l.titulo }), el("p", { text: l.texto })])); }); }

  /* ---------- 12. por que a Cuida ---------- */
  var cont = $("contadores-app");
  if (cont) { limpa(cont); D.contadores.forEach(function (c) { cont.appendChild(el("div", { class: "contador" }, [el("dt", { class: "mono", text: c.rotulo }), el("dd", { class: "contador__valor", text: c.valor })])); }); }
  var dif = $("diferenciais-app");
  if (dif) { limpa(dif); D.diferenciais.forEach(function (d) { dif.appendChild(el("article", { class: "dif" }, [el("h3", { text: d.titulo }), el("p", { text: d.texto })])); }); }

  /* ---------- 14. parceiros ---------- */
  var par = $("parceiros-app");
  if (par) { limpa(par); D.parceiros.forEach(function (p) { par.appendChild(el("article", { class: "dif" }, [el("h3", { text: p.nome }), el("p", { text: p.papel })])); }); }

  /* ---------- 17. perguntas frequentes: uma aberta por vez (atributo name do <details>) ---------- */
  var faq = $("faq-app");
  if (faq) {
    limpa(faq);
    D.faq.forEach(function (f, i) {
      var d = el("details", { class: "faq__item", name: "faq" }, [el("summary", { text: f.p }), el("p", { text: fill(f.r) })]);
      if (f.pendente) d.setAttribute("data-pendente", f.pendente);
      faq.appendChild(d);
    });
    // navegadores sem suporte a name=: fecha as outras à mão
    faq.addEventListener("toggle", function (e) {
      if (!e.target.open) return;
      Array.prototype.forEach.call(faq.querySelectorAll("details[open]"), function (d) { if (d !== e.target) d.open = false; });
    }, true);
  }

  /* ---------- 18. conteúdos e lista ---------- */
  var cg = $("conteudos-app");
  if (cg) {
    if (!D.conteudos.length) { cg.hidden = true; }
    else {
      limpa(cg);
      D.conteudos.slice(0, 3).forEach(function (c) {
        cg.appendChild(el("article", { class: "dif" }, [el("p", { class: "mono", text: c.data }), el("h3", {}, [el("a", { href: c.link, text: c.titulo })])]));
      });
    }
  }
  var lf = $("lista-form"), lstatus = $("lista-estado");
  if (lf && lstatus) {
    lf.setAttribute("novalidate", "");
    lf.addEventListener("submit", function (e) {
      e.preventDefault();
      var inp = lf.elements.email, v = inp.value.trim();
      function msg(t, cls) { lstatus.hidden = false; lstatus.className = "aplic__estado " + (cls || ""); lstatus.textContent = t; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { inp.setAttribute("aria-invalid", "true"); msg("erro: confira o e-mail, falta algo, por exemplo o @ ou o domínio.", "is-erro"); inp.focus(); return; }
      inp.setAttribute("aria-invalid", "false");
      var d = D.lista.destino || {};
      if (d.tipo === "mailto" && d.valor) {
        window.location.href = "mailto:" + d.valor + "?subject=" + encodeURIComponent("Lista de vaga de implantação") + "&body=" + encodeURIComponent(v);
        msg(D.lista.textoMailto || "abrimos o seu e-mail para você confirmar o envio.");
      } else if (d.tipo === "post" && d.valor) {
        fetch(d.valor, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: v }) })
          .then(function (r) { if (!r.ok) throw new Error(); msg("pronto. quando abrir vaga ou lançar produto, a gente avisa."); })
          .catch(function () { msg("não deu para enviar agora. tente de novo daqui a pouco.", "is-erro"); });
      } else {
        // sem destino configurado: não coleta e-mail e não finge sucesso
        msg(D.lista.textoSemDestino || "não deu para abrir o envio por aqui. use o e-mail do rodapé.", "is-aviso");
      }
    });
  }
})();

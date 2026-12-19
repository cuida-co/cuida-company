// cuida: módulos do Embalo, entrega 3c (blocos RITMO & VIDA e SISTEMA).
// Rotina (matriz sem punição), Visão 26/27, Dados & roadmap, Configurações e o botão "Anotar ajuste".
// Régua TDAH: uma próxima ação no topo, marcar em 1 clique, dia que passou em branco é só branco.
// Tudo do dia a dia mora no workspace local (routines, habitRows, visionPhotos, lifeAreas, notes).
// Teto de horas e metas vão pro config do BM (BM.salvarConfig), que é o que o indicador de esforço lê.
(function () {
  "use strict";
  var EMB = window.CUIDA_EMBALO;
  if (!EMB || !EMB.registrar) return;
  var U = EMB.util, painel = U.painel, cabeca = U.cabeca, botao = U.botao, ws = U.ws, grava = U.grava, falha = U.falha, toast = U.toast, hoje = U.hoje, soma = U.soma, uid = U.uid;

  var tela = { worker: null, workerEm: 0 };
  var BLOCOS = [["manha", "Manhã"], ["noite", "Noite"], ["semanal", "Semanal"]];
  var SUGESTOES = {
    manha: ["Beber água", "Tomar o remédio", "Abrir o Embalo e escolher o foco"],
    noite: ["Fechar o dia no Início", "Deixar a roupa de amanhã separada"],
    semanal: ["Olhar o caixa", "Planejar a semana"]
  };

  /* ============================================================ Helpers */
  function pills(k, ops, atual, fn, rotulo) {
    return k.el("div", { class: "emb-m-pills", role: "group", "aria-label": rotulo || "escolher" }, ops.map(function (o) {
      var on = atual === o[0];
      var b = k.el("button", { type: "button", class: "emb-m-pill" + (on ? " is-on" : ""), "aria-pressed": String(on) }, [k.el("span", { text: o[1] })]);
      b.addEventListener("click", function () { fn(o[0]); });
      return b;
    }));
  }
  function proxima(k, kicker, titulo, acoes) {
    return k.el("section", { class: "emb-t-prox emb-r-prox", "aria-label": "próxima ação" }, [
      k.el("div", { class: "emb-t-prox__txt" }, [
        k.el("span", { class: "bm-mono bm-muted", text: kicker }),
        k.el("strong", { class: "emb-t-prox__tit", text: titulo })
      ]),
      acoes && acoes.length ? k.el("div", { class: "emb-t-prox__acoes" }, acoes.filter(Boolean)) : null
    ]);
  }
  function addInline(k, placeholder, rotulo, fn) {
    var inp = k.el("input", { class: "bm-input emb-t-add__in", placeholder: placeholder, "aria-label": rotulo, autocomplete: "off" });
    function vai() { var t = inp.value.trim(); if (!t) { inp.focus(); return; } inp.value = ""; fn(t); }
    inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); vai(); } });
    return k.el("div", { class: "emb-t-add" }, [inp, botao(k, "+", "bm-btn--sm", vai, { "aria-label": rotulo })]);
  }
  function barra(k, pct, rotulo) {
    var p = Math.max(0, Math.min(100, Math.round(pct || 0)));
    return k.el("div", { class: "emb-t-barra", role: "progressbar", "aria-valuenow": String(p), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": rotulo || "progresso" }, [k.el("span", { style: "width:" + p + "%" })]);
  }
  function ehCelular() { return window.matchMedia && window.matchMedia("(max-width: 760px)").matches; }

  /* ============================================================ Rotina */
  function rotinas(w) {
    var r = w.routines || {};
    return { manha: r.manha || [], noite: r.noite || [], semanal: r.semanal || [], feitos: r.feitos || {} };
  }
  function chaveDia(bloco) { return bloco === "semanal" ? "s" + U.iso(U.deIso(segundaDe(hoje()))) : hoje(); }
  function segundaDe(s) { var d = U.deIso(s), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return U.iso(d); }
  function feito(r, bloco, id) { var f = r.feitos[chaveDia(bloco)] || {}; return !!f[id]; }
  function marcaRotina(k, bloco, id, on) {
    var w = ws(k), r = rotinas(w), ch = chaveDia(bloco);
    var f = Object.assign({}, r.feitos), dia = Object.assign({}, f[ch] || {});
    if (on) dia[id] = 1; else delete dia[id];
    f[ch] = dia;
    // guarda só os últimos 60 dias pra não inchar o armazenamento
    var corte = soma(hoje(), -60);
    Object.keys(f).forEach(function (c) { if (c[0] !== "s" && c < corte) delete f[c]; });
    grava(k, { routines: Object.assign({}, w.routines, { feitos: f }) });
  }
  function addRotina(k, bloco, titulo) {
    var w = ws(k), patch = Object.assign({}, w.routines);
    patch[bloco] = (patch[bloco] || []).concat([{ id: uid(), titulo: titulo }]);
    grava(k, { routines: patch });
  }
  function tiraRotina(k, bloco, id) {
    var w = ws(k), patch = Object.assign({}, w.routines);
    patch[bloco] = (patch[bloco] || []).filter(function (x) { return x.id !== id; });
    grava(k, { routines: patch });
  }
  function blocoAgora() { var h = new Date().getHours(); return h < 14 ? "manha" : "noite"; }

  function viewRotina(k) {
    var w = ws(k), r = rotinas(w), hab = w.habitRows || [];
    var out = [cabeca(k, "ritmo & vida · sem placar de culpa", "Rotina")];

    // próxima ação: primeiro item do bloco da hora que ainda não foi marcado
    var ordem = blocoAgora() === "manha" ? ["manha", "noite", "semanal"] : ["noite", "manha", "semanal"];
    var prox = null;
    ordem.some(function (b) { var it = r[b].filter(function (x) { return !feito(r, b, x.id); })[0]; if (it) { prox = { b: b, it: it }; return true; } return false; });
    var habHoje = hab.filter(function (h) { return !(h.dias || {})[hoje()]; })[0];
    if (prox) {
      out.push(proxima(k, "agora · " + BLOCOS.filter(function (b) { return b[0] === prox.b; })[0][1].toLowerCase(), prox.it.titulo, [
        botao(k, "feito", "bm-btn--primario", function () { marcaRotina(k, prox.b, prox.it.id, true); k.pintar(); })
      ]));
    } else if (habHoje) {
      out.push(proxima(k, "hábito de hoje", habHoje.nome, [
        botao(k, "feito hoje", "bm-btn--primario", function () { marcaHabito(k, habHoje.id, hoje()); k.pintar(); })
      ]));
    } else if (r.manha.length + r.noite.length + r.semanal.length + hab.length) {
      out.push(proxima(k, "hoje", "Tá tudo marcado. Pode descansar.", []));
    } else {
      out.push(proxima(k, "começa pequeno", "Põe uma coisa só na rotina da manhã.", [
        botao(k, "+ Beber água", "bm-btn--primario", function () { addRotina(k, "manha", "Beber água"); k.pintar(); })
      ]));
    }

    // checklist de hoje
    var cols = BLOCOS.map(function (b) {
      var itens = r[b[0]];
      var lista = k.el("ul", { class: "emb-r-check" }, itens.map(function (it) {
        var on = feito(r, b[0], it.id);
        var c = k.el("input", { type: "checkbox", class: "bm-check", "aria-label": it.titulo });
        c.checked = on;
        c.addEventListener("change", function () { marcaRotina(k, b[0], it.id, c.checked); k.pintar(); });
        var x = k.el("button", { type: "button", class: "emb-t-x emb-r-x", "aria-label": "tirar " + it.titulo, title: "tirar da rotina", text: "×" });
        x.addEventListener("click", function () { tiraRotina(k, b[0], it.id); k.pintar(); toast(k, "Tirei “" + it.titulo + "”.", [["desfazer", function () { addRotina(k, b[0], it.titulo); k.pintar(); }]]); });
        return k.el("li", { class: on ? "is-feito" : "" }, [k.el("label", { class: "emb-r-check__lbl" }, [c, k.el("span", { text: it.titulo })]), x]);
      }));
      var sug = !itens.length ? k.el("div", { class: "emb-r-sug" }, SUGESTOES[b[0]].map(function (t) {
        return botao(k, "+ " + t, "bm-btn--sm bm-btn--ghost", function () { addRotina(k, b[0], t); k.pintar(); });
      })) : null;
      var feitos = itens.filter(function (it) { return feito(r, b[0], it.id); }).length;
      return k.el("div", { class: "emb-r-col" }, [
        k.el("div", { class: "emb-r-col__head" }, [k.el("strong", { text: b[1] }), itens.length ? k.el("span", { class: "bm-mono bm-faint", text: feitos + " de " + itens.length + (b[0] === "semanal" ? " na semana" : "") }) : null]),
        lista, sug,
        addInline(k, "nova rotina " + b[1].toLowerCase(), "adicionar em " + b[1].toLowerCase(), function (t) { addRotina(k, b[0], t); k.pintar(); })
      ]);
    });
    out.push(painel(k, "Hoje", k.el("span", { class: "bm-mono bm-faint", text: U.diaCurto(hoje()) }), [k.el("div", { class: "emb-r-cols" }, cols)]));

    // matriz sem punição: 16 dias (8 no celular), branco é só branco
    var nDias = ehCelular() ? 8 : 16;
    var dias = []; for (var i = nDias - 1; i >= 0; i--) dias.push(soma(hoje(), -i));
    var grade = k.el("div", { class: "emb-r-matriz", style: "--emb-r-dias:" + nDias, role: "table", "aria-label": "matriz de hábitos, últimos " + nDias + " dias" }, [
      k.el("div", { class: "emb-r-matriz__linha emb-r-matriz__topo", role: "row" }, [k.el("span", { role: "columnheader", class: "emb-r-matriz__nome", text: "hábito" })].concat(dias.map(function (d) {
        return k.el("span", { role: "columnheader", class: "emb-r-matriz__dia" + (d === hoje() ? " is-hoje" : ""), title: U.diaCurto(d), text: d.slice(8) });
      })))
    ].concat(hab.map(function (h) {
      var nome = k.el("span", { role: "rowheader", class: "emb-r-matriz__nome" }, [k.el("span", { text: h.nome })]);
      var x = k.el("button", { type: "button", class: "emb-t-x emb-r-x", "aria-label": "tirar hábito " + h.nome, text: "×" });
      x.addEventListener("click", function () {
        var antes = ws(k).habitRows || [];
        grava(k, { habitRows: antes.filter(function (y) { return y.id !== h.id; }) }); k.pintar();
        toast(k, "Hábito tirado.", [["desfazer", function () { grava(k, { habitRows: antes }); k.pintar(); }]]);
      });
      nome.appendChild(x);
      return k.el("div", { class: "emb-r-matriz__linha", role: "row" }, [nome].concat(dias.map(function (d) {
        var on = !!(h.dias || {})[d];
        var b = k.el("button", { type: "button", role: "cell", class: "emb-r-celula" + (on ? " is-on" : "") + (d === hoje() ? " is-hoje" : ""), "aria-pressed": String(on), "aria-label": h.nome + ", " + U.diaCurto(d) + (on ? ", feito" : "") });
        b.addEventListener("click", function () { marcaHabito(k, h.id, d); k.pintar(); });
        return b;
      })));
    })));
    out.push(painel(k, "Matriz sem punição", k.el("span", { class: "bm-mono bm-faint", text: "dia em branco é só um dia" }), [
      hab.length ? k.el("div", { class: "emb-r-matriz__rolo" }, [grade]) : k.el("p", { class: "bm-muted", style: "margin:0;", text: "Nenhum hábito ainda. Começa com um que você já faz quase sempre." }),
      addInline(k, "novo hábito (ex.: caminhar 10 min)", "novo hábito", function (t) { grava(k, { habitRows: (ws(k).habitRows || []).concat([{ id: uid(), nome: t, dias: {} }]) }); k.pintar(); })
    ]));

    // como está indo: 6 meses, só contagem, sem meta vermelha
    if (hab.length) {
      var meses = []; var base = new Date();
      for (var j = 5; j >= 0; j--) { var dm = new Date(base.getFullYear(), base.getMonth() - j, 1); meses.push(dm.getFullYear() + "-" + String(dm.getMonth() + 1).padStart(2, "0")); }
      out.push(k.el("div", { class: "emb-r-indo" }, hab.map(function (h) {
        var cont = meses.map(function (m) { return Object.keys(h.dias || {}).filter(function (d) { return d.slice(0, 7) === m; }).length; });
        var max = Math.max(1, Math.max.apply(null, cont));
        var ult = cont[5], ant = cont[4];
        var frase = ult === 0 ? "Mês novo, folha em branco." : ult >= ant ? ult + " dias neste mês. Tá no embalo." : ult + " dias neste mês. Cada marcação conta.";
        return k.el("div", { class: "bm-painel emb-r-indo__card" }, [
          k.el("strong", { text: h.nome }),
          k.el("div", { class: "emb-r-barras", "aria-hidden": "true" }, cont.map(function (c, ix) {
            return k.el("span", { class: "emb-r-barras__b", title: meses[ix] + ": " + c, style: "height:" + Math.max(4, Math.round(c / max * 100)) + "%" });
          })),
          k.el("span", { class: "bm-muted emb-r-indo__frase", text: frase })
        ]);
      })));
    }
    return out;
  }
  function marcaHabito(k, id, dia) {
    grava(k, { habitRows: (ws(k).habitRows || []).map(function (h) {
      if (h.id !== id) return h;
      var d = Object.assign({}, h.dias || {}); if (d[dia]) delete d[dia]; else d[dia] = 1;
      return Object.assign({}, h, { dias: d });
    }) });
  }

  /* ============================================================ Visão 26/27 */
  function areas(w) { return (w.lifeAreas || []).slice(0, 3); }
  function salvaArea(k, id, patch) {
    grava(k, { lifeAreas: (ws(k).lifeAreas || []).map(function (a) { return a.id === id ? Object.assign({}, a, patch) : a; }) });
  }
  function viewVisao(k) {
    var w = ws(k), ar = areas(w), fotos = w.visionPhotos || [];
    var out = [cabeca(k, "ritmo & vida · pra onde isso tudo vai", "Visão 26/27")];

    var semPasso = ar.filter(function (a) { return !a.passo; })[0];
    var comPasso = ar.filter(function (a) { return a.passo; })[0];
    if (comPasso) {
      out.push(proxima(k, "próximo passo · " + comPasso.nome.toLowerCase(), comPasso.passo, [
        botao(k, "feito", "bm-btn--primario", function () { concluiPasso(k, comPasso); })
      ]));
    } else if (semPasso) {
      out.push(proxima(k, "escolhe um passo", "Qual o próximo passo em " + semPasso.nome + "?", [
        botao(k, "escrever passo", "bm-btn--primario", function () { var inp = document.getElementById("emb-r-passo-" + semPasso.id); if (inp) inp.focus(); })
      ]));
    }

    // 3 áreas, um passo cada
    out.push(k.el("div", { class: "emb-r-areas" }, ar.map(function (a) {
      var inPasso = k.el("input", { id: "emb-r-passo-" + a.id, class: "bm-input", value: a.passo || "", placeholder: "começa com um verbo…", "aria-label": "próximo passo em " + a.nome, autocomplete: "off" });
      function salvaPasso() { var t = inPasso.value.trim(); if (t === (a.passo || "")) return; salvaArea(k, a.id, { passo: t }); k.pintar(); }
      inPasso.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); salvaPasso(); } });
      inPasso.addEventListener("change", salvaPasso);
      var rng = k.el("input", { type: "range", min: "0", max: "100", step: "5", value: String(a.pct || 0), class: "emb-r-range", "aria-label": "quanto já andou em " + a.nome });
      var pctTxt = k.el("span", { class: "bm-mono", text: (a.pct || 0) + "%" });
      rng.addEventListener("input", function () { pctTxt.textContent = rng.value + "%"; });
      rng.addEventListener("change", function () { salvaArea(k, a.id, { pct: +rng.value }); });
      var ta = k.el("textarea", { class: "bm-textarea", rows: "3", placeholder: "ideias soltas, sem compromisso", "aria-label": "ideias de " + a.nome });
      ta.value = a.ideias || "";
      ta.addEventListener("change", function () { salvaArea(k, a.id, { ideias: ta.value }); });
      var feitos = (a.metas || []).filter(function (m) { return m.feito; });
      return k.el("section", { class: "bm-painel emb-r-area" }, [
        k.el("div", { class: "emb-r-area__head" }, [k.el("h2", { class: "bm-painel__titulo", text: a.nome }), pctTxt]),
        barra(k, a.pct, "progresso em " + a.nome),
        k.el("label", { class: "bm-label", for: "emb-r-passo-" + a.id, text: "próximo passo" }),
        k.el("div", { class: "emb-r-area__passo" }, [inPasso, a.passo ? botao(k, "feito", "bm-btn--sm", function () { concluiPasso(k, a); }) : null]),
        k.el("details", { class: "emb-r-mais" }, [
          k.el("summary", { text: "ajustar · ideias" + (feitos.length ? " · " + feitos.length + " passos feitos" : "") }),
          k.el("div", { class: "emb-r-mais__corpo" }, [
            k.el("label", { class: "bm-label", text: "quanto já andou" }), rng, ta,
            feitos.length ? k.el("ul", { class: "emb-m-lista" }, feitos.slice(-5).reverse().map(function (m) { return k.el("li", { text: "✓ " + m.titulo }); })) : null
          ])
        ])
      ]);
    })));

    // colagem
    var arq = k.el("input", { type: "file", accept: "image/*", class: "emb-r-oculto", "aria-label": "escolher foto" });
    arq.addEventListener("change", function () {
      var f = arq.files && arq.files[0]; if (!f) return;
      falha(k, async function () {
        var src = await U.reduzImagem(f);
        grava(k, { visionPhotos: (ws(k).visionPhotos || []).concat([{ id: uid(), src: src, rot: Math.round(Math.random() * 8 - 4) }]) });
        k.pintar();
      });
    });
    var btFoto = botao(k, "+ Adicionar foto", "bm-btn--sm", function () { arq.click(); });
    var mural = fotos.length ? k.el("div", { class: "emb-r-colagem" }, fotos.map(function (p) {
      var x = k.el("button", { type: "button", class: "emb-r-colagem__x", "aria-label": "tirar foto", text: "×" });
      x.addEventListener("click", function () {
        var antes = ws(k).visionPhotos || [];
        grava(k, { visionPhotos: antes.filter(function (y) { return y.id !== p.id; }) }); k.pintar();
        toast(k, "Foto tirada.", [["desfazer", function () { grava(k, { visionPhotos: antes }); k.pintar(); }]]);
      });
      return k.el("figure", { class: "emb-r-colagem__foto", style: "--rot:" + (p.rot || 0) + "deg" }, [k.el("img", { src: p.src, alt: "", loading: "lazy" }), x]);
    })) : k.el("p", { class: "bm-muted", style: "margin:0;", text: "Sem foto ainda. Bota uma imagem do lugar, da casa ou do trabalho que você quer ver em 2027." });
    out.push(painel(k, "Mural", k.el("div", {}, [btFoto, arq]), [mural]));
    return out;
  }
  function concluiPasso(k, a) {
    var metas = (a.metas || []).concat([{ id: uid(), titulo: a.passo, feito: true, em: hoje() }]);
    salvaArea(k, a.id, { passo: "", metas: metas, pct: Math.min(100, (a.pct || 0) + 5) });
    k.pintar();
    toast(k, "Feito. Quando quiser, escreve o próximo.");
    setTimeout(function () { var inp = document.getElementById("emb-r-passo-" + a.id); if (inp) inp.focus(); }, 40);
  }

  /* ============================================================ Dados & roadmap */
  var WORKER = "http://127.0.0.1:4335";
  function checaWorker(k, alvo) {
    if (tela.worker && Date.now() - tela.workerEm < 30000) { pintaWorker(k, alvo); return; }
    tela.worker = "checando"; pintaWorker(k, alvo);
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 1500);
    fetch(WORKER + "/", { mode: "no-cors", cache: "no-store", signal: ctl ? ctl.signal : undefined })
      .then(function () { tela.worker = "on"; })
      .catch(function () { tela.worker = "off"; })
      .then(function () { clearTimeout(t); tela.workerEm = Date.now(); pintaWorker(k, alvo); });
  }
  function pintaWorker(k, alvo) {
    if (!alvo) return;
    var st = tela.worker;
    alvo.replaceChildren(
      k.el("span", { class: "bm-tag" + (st === "on" ? " bm-tag--ok" : ""), text: st === "on" ? "ligado" : st === "off" ? "desligado" : "checando…" }),
      k.el("span", { class: "bm-muted", text: st === "on" ? "MP4 9:16 sai do seu Mac." : st === "off" ? "Tudo bem: o Studio segue em modo web. Pra MP4 real, roda bash cuida-studio/run.sh --porta 4335." : "" })
    );
  }
  function viewDados(k) {
    var e = k.estado || {}, w = ws(k), modo = k.API && k.API.modo === "local" ? "LOCAL" : "SUPABASE";
    var contas = [
      ["projetos", (e.projetos || []).length], ["demandas", (e.demandas || []).length], ["clientes", (e.clientes || []).length],
      ["negócios", (e.negocios || []).length], ["cobranças", (e.cobrancas || []).length], ["custos", (e.custos || []).length],
      ["roteiros (studio)", (w.scripts || []).length], ["quadros", ((w.wb || {}).boards || []).length]
    ];
    var out = [cabeca(k, "sistema · o que tá guardado e onde", "Dados & roadmap")];
    out.push(proxima(k, "segurança", "Baixa um backup antes de mexer em coisa grande.", [
      botao(k, "Baixar backup JSON", "bm-btn--primario", function () { exportar(k); })
    ]));
    out.push(k.el("div", { class: "emb-r-dados" }, [
      painel(k, "Modo", k.el("span", { class: "bm-tag" + (modo === "LOCAL" ? "" : " bm-tag--ok"), text: modo }), [
        k.el("p", { class: "bm-muted", style: "margin:0;", text: modo === "LOCAL" ? "Tudo fica neste navegador. Bom pra testar; não sincroniza com outro aparelho." : "Negócio no Supabase. Rotina, visão e quadros ficam neste navegador." }),
        k.el("ul", { class: "emb-r-contas" }, contas.map(function (c) { return k.el("li", {}, [k.el("strong", { text: String(c[1]) }), k.el("span", { class: "bm-mono bm-muted", text: c[0] })]); }))
      ]),
      (function () {
        var alvo = k.el("div", { class: "emb-r-worker", role: "status" });
        setTimeout(function () { checaWorker(k, alvo); }, 0);
        var re = botao(k, "checar de novo", "bm-btn--sm bm-btn--ghost", function () { tela.workerEm = 0; checaWorker(k, alvo); });
        return painel(k, "Worker do Studio :4335", re, [alvo]);
      })()
    ]));
    // importar
    var arq = k.el("input", { type: "file", accept: "application/json,.json", class: "emb-r-oculto", "aria-label": "escolher backup" });
    arq.addEventListener("change", function () { var f = arq.files && arq.files[0]; if (f) importar(k, f); arq.value = ""; });
    out.push(painel(k, "Backup", null, [
      k.el("p", { class: "bm-muted", style: "margin:0;", text: "O backup leva o negócio (projetos, demandas, cobranças…) e o dia a dia (rotina, visão, quadros, anotações). Importar devolve o dia a dia; o negócio fica no arquivo pra consulta." }),
      k.el("div", { class: "emb-r-acoes" }, [botao(k, "Importar backup", "bm-btn--ghost", function () { arq.click(); }), arq])
    ]));
    out.push(k.el("div", { class: "emb-r-dados" }, [
      painel(k, "No ar agora", null, [k.el("ul", { class: "emb-m-lista" }, ["Início, semana, demandas e agenda", "Projetos, conteúdo · Studio, whiteboard, comercial e caixa", "Rotina, visão 26/27, dados e configurações", "Anotar ajuste em qualquer tela"].map(function (t) { return k.el("li", { text: t }); }))]),
      painel(k, "Vem depois (onda 3+)", null, [k.el("ul", { class: "emb-m-lista" }, ["Rotina e visão sincronizadas no Supabase", "Google Agenda e Gmail puxando sozinhos", "Backup automático semanal"].map(function (t) { return k.el("li", { text: t }); }))])
    ]));
    return out;
  }
  function exportar(k) {
    var dados = { app: "embalo", versao: 1, exportado_em: new Date().toISOString(), modo: k.API && k.API.modo, negocio: k.estado, workspace: ws(k) };
    k.baixarTexto("embalo-backup-" + hoje() + ".json", JSON.stringify(dados, null, 2), "application/json;charset=utf-8");
    k.notifica("Backup baixado.");
  }
  function importar(k, f) {
    var leitor = new FileReader();
    leitor.onload = function () {
      var j; try { j = JSON.parse(leitor.result); } catch (e) { k.notifica("Esse arquivo não é um backup do Embalo.", true); return; }
      var wsIn = j && (j.workspace || (j.app ? null : j));
      if (!wsIn || typeof wsIn !== "object") { k.notifica("Não achei o dia a dia nesse backup.", true); return; }
      k.abreModal("Importar backup?", [
        k.el("p", { class: "bm-muted", style: "margin:0;", text: "Troca rotina, visão, quadros e anotações deste navegador pelo que tá no arquivo" + (j.exportado_em ? " (de " + k.dataBr(j.exportado_em) + ")" : "") + ". O negócio não muda." })
      ], [
        botao(k, "cancelar", "bm-btn--ghost", function () { k.fechaModal(); }),
        botao(k, "importar", "bm-btn--primario", function () { grava(k, wsIn); k.fechaModal(); k.notifica("Backup importado."); k.pintar(); })
      ]);
    };
    leitor.readAsText(f);
  }

  /* ============================================================ Configurações */
  /* ============================================================ Propósito (8 camadas, lidas de baixo pra cima) */
  var CAMADAS = [
    ["proposito", 8, "Propósito", "pra onde", "o que você quer da vida e o que você tá fazendo da vida"],
    ["planos", 7, "Planos de vida", "o que você quer", "os objetivos e o sentimento que vem junto de cada um"],
    ["corpo", 6, "Registro corporal", "o que o corpo guarda", "a sensação física que aparece junto do gatilho"],
    ["mindset", 5, "Mindset", "o que você acredita", "a frase de escassez que você repete e a de abundância que entra no lugar"],
    ["cla", 4, "Padrão herdado", "o que se repete", "o padrão que atravessa gerações e a narrativa reescrita"],
    ["blindagens", 3, "Blindagens", "o que trava", "os mecanismos que aparecem quando a coisa aperta"],
    ["ferida", 2, "Ferida primária", "a raiz", "a necessidade que foi mais negligenciada"],
    ["crencas", 1, "Mapa de crenças", "de onde vem", "a frase que você ouviu, o que entendeu dela e a crença que ficou"]
  ];
  function viewProposito(k) {
    var pr = Object.assign({}, ws(k).proposito || {});
    var out = [cabeca(k, "ritmo & vida · sete camadas, lidas de baixo pra cima", "Propósito")];
    var vazia = CAMADAS.slice().reverse().filter(function (c) { return !String(pr[c[0]] || "").trim(); })[0];
    out.push(proxima(k, vazia ? "próxima camada · " + vazia[1] : "camadas", vazia ? vazia[2] + ": " + vazia[4] : "Todas preenchidas. Relê de baixo pra cima."));
    out.push(k.el("div", { class: "emb-r-camadas" }, CAMADAS.map(function (c) {
      var ta = k.el("textarea", { class: "bm-textarea", rows: "3", placeholder: c[4], "aria-label": c[2] });
      ta.value = pr[c[0]] || "";
      var tm = null;
      ta.addEventListener("input", function () {
        clearTimeout(tm);
        tm = setTimeout(function () { var atual = Object.assign({}, ws(k).proposito || {}); atual[c[0]] = ta.value; grava(k, { proposito: atual }); }, 400);
      });
      return painel(k, c[1] + " · " + c[2], k.el("span", { class: "bm-mono bm-muted", text: c[3] }), [ta]);
    })));
    out.push(k.el("p", { class: "bm-mono bm-faint", text: "salva sozinho enquanto você escreve." }));
    return out;
  }

  function viewConfig(k) {
    var cfg = Object.assign({}, k.estado && k.estado.config || {});
    var tema = k.temaAtual ? k.temaAtual() : "claro";
    var out = [cabeca(k, "sistema · ajustes que mudam o resto", "Configurações")];
    var inTeto = k.el("input", { class: "bm-input", type: "number", min: "1", max: "80", step: "1", value: String(cfg.teto_horas_semana != null ? cfg.teto_horas_semana : 25) });
    var inCiclo = k.el("input", { class: "bm-input", type: "number", min: "0", step: "1000", value: String(cfg.meta_ciclo != null ? cfg.meta_ciclo : 150000) });
    var inSitio = k.el("input", { class: "bm-input", type: "number", min: "0", step: "1000", value: String(cfg.meta_sitio != null ? cfg.meta_sitio : 70000) });
    var btSalva = botao(k, "Salvar", "bm-btn--primario", function () {
      btSalva.disabled = true;
      falha(k, async function () {
        await k.BM.salvarConfig(Object.assign({}, cfg, { teto_horas_semana: inTeto.value, meta_ciclo: inCiclo.value, meta_sitio: inSitio.value }));
        await k.recarregar("Salvo. O indicador da semana já usa o teto novo.");
      }).then(function () { btSalva.disabled = false; });
    });
    var inNome = k.el("input", { class: "bm-input", value: ws(k).nome || "", placeholder: "como você quer ser chamada", autocomplete: "given-name" });
    var btNome = botao(k, "Salvar nome", "bm-btn--primario", function () {
      grava(k, { nome: inNome.value.trim() });
      k.notifica("Nome salvo.");
      k.pintar();
    });
    out.push(painel(k, "Seu nome", null, [k.campo("nome que aparece no Início", inNome), k.el("div", { class: "emb-r-acoes emb-r-acoes--fim" }, [btNome])]));
    out.push(proxima(k, "tema", tema === "escuro" ? "Escuro estúdio ligado" : "Claro editorial ligado", [
      pills(k, [["claro", "Claro editorial"], ["escuro", "Escuro estúdio"]], tema, function (t) { if (k.aplicaTema) { k.aplicaTema(t); k.pintar(); } }, "tema")
    ]));
    out.push(k.el("div", { class: "emb-r-dados" }, [
      painel(k, "Ritmo da semana", null, [
        k.campo("teto de horas por semana", inTeto),
        k.el("p", { class: "bm-muted", style: "margin:0;", text: "É o que o indicador de carga usa. 25h é o padrão sustentável. Agora: " + (k.m ? k.m.horasTotal + "h marcadas." : "") })
      ]),
      painel(k, "Metas", null, [
        k.el("div", { class: "bm-field-row" }, [k.campo("meta do ciclo (R$)", inCiclo), k.campo("entrada do Sítio (R$)", inSitio)]),
        k.el("p", { class: "bm-muted", style: "margin:0;", text: "% pro Sítio e custos ficam em Caixa & métricas." })
      ])
    ]));
    out.push(k.el("div", { class: "emb-r-acoes emb-r-acoes--fim" }, [btSalva]));
    out.push(painel(k, "Conexões", null, [k.el("ul", { class: "emb-m-lista" }, [
      "Supabase: " + (k.API && k.API.modo === "local" ? "desligado neste modo local." : "ligado, negócio sincroniza."),
      "Google Agenda e Gmail: ainda manual. Entra numa próxima onda.",
      "Studio: " + (k.studioHref ? k.studioHref() : "/studio/")
    ].map(function (t) { return k.el("li", { text: t }); }))]));
    return out;
  }

  /* ============================================================ Anotar ajuste (FAB) */
  var TIPOS = [["ajustar", "Ajustar"], ["gostei", "Gostei"], ["tirar", "Tirar"], ["adicionar", "Adicionar"]];
  function nomeTela(k, sec) { return (EMB.TITULOS && EMB.TITULOS[sec]) || sec || "Início"; }
  function resumo(k) {
    var ns = ws(k).notes || [];
    if (!ns.length) return "";
    var por = {};
    ns.forEach(function (n) { (por[n.tela] = por[n.tela] || []).push(n); });
    var linhas = ["Ajustes no Embalo (" + ns.length + "):", ""];
    Object.keys(por).forEach(function (t) {
      linhas.push("## " + t);
      por[t].forEach(function (n) { linhas.push("- [" + n.tipo + "] " + n.texto); });
      linhas.push("");
    });
    return linhas.join("\n").trim() + "\n";
  }
  function modalAjuste(k) {
    var sec = (location.hash.split("/")[2] || k.secao || "inicio").split("?")[0];
    var tipo = "ajustar";
    var telaNome = nomeTela(k, sec);
    var ta = k.el("textarea", { class: "bm-textarea", rows: "3", placeholder: "o que mudar nesta tela?", "aria-label": "ajuste" });
    var tiposBox = k.el("div");
    function pintaTipos() { tiposBox.replaceChildren(pills(k, TIPOS, tipo, function (t) { tipo = t; pintaTipos(); }, "tipo de ajuste")); }
    pintaTipos();
    var listaBox = k.el("div", { class: "emb-r-notas" });
    function pintaLista() {
      var ns = ws(k).notes || [];
      listaBox.replaceChildren(ns.length ? k.el("ul", { class: "emb-r-notas__lista" }, ns.map(function (n) {
        var x = k.el("button", { type: "button", class: "emb-t-x emb-r-x", "aria-label": "apagar anotação", text: "×" });
        x.addEventListener("click", function () { grava(k, { notes: (ws(k).notes || []).filter(function (y) { return y.id !== n.id; }) }); pintaLista(); });
        return k.el("li", {}, [k.el("span", { class: "bm-mono bm-faint", text: n.tela + " · " + n.tipo }), k.el("span", { text: n.texto }), x]);
      })) : k.el("p", { class: "bm-faint bm-mono", style: "margin:0;", text: "nada anotado ainda" }));
    }
    pintaLista();
    function guarda() {
      var t = ta.value.trim(); if (!t) { ta.focus(); return false; }
      grava(k, { notes: (ws(k).notes || []).concat([{ id: uid(), tela: telaNome, tipo: tipo, texto: t, em: new Date().toISOString() }]) });
      ta.value = ""; pintaLista(); ta.focus();
      return true;
    }
    ta.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); guarda(); } });
    k.abreModal("Anotar ajuste", [
      k.el("span", { class: "bm-mono bm-muted", text: "tela: " + telaNome }),
      tiposBox, ta, listaBox
    ], [
      botao(k, "Copiar resumo pro chat", "bm-btn--ghost emb-r-copiar", function () {
        if (ta.value.trim()) guarda();
        var r = resumo(k);
        if (!r) { k.notifica("Anota alguma coisa antes de copiar.", true); return; }
        window.__embResumo = r;
        k.copiarTexto(r, "Resumo copiado. Cola no chat.");
      }),
      botao(k, "guardar", "bm-btn--primario", guarda, { title: "Cmd/Ctrl+Enter" })
    ]);
    setTimeout(function () { ta.focus(); }, 30);
  }
  function fab(k) {
    var n = (ws(k).notes || []).length;
    var b = k.el("button", { type: "button", class: "emb-r-fab", "aria-label": "anotar ajuste nesta tela" + (n ? " (" + n + " anotados)" : "") }, [
      k.el("span", { "aria-hidden": "true", text: "✎" }), k.el("span", { class: "emb-r-fab__txt", text: "Anotar ajuste" }),
      k.el("span", { class: "emb-r-fab__n", "aria-hidden": "true", text: String(n) })
    ]);
    b.addEventListener("click", function () { modalAjuste(k); });
    return b;
  }

  EMB.registrar("proposito", viewProposito);
  EMB.registrar("rotina", viewRotina);
  EMB.registrar("visao", viewVisao);
  EMB.registrar("dados", viewDados);
  EMB.registrar("config", viewConfig);
  EMB.fab = fab;
})();

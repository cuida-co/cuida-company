// cuida: módulos do Embalo dentro do Business Manager (entrega 3a: bloco HOJE).
// Início, Sua Semana, Tarefas & Demandas e Agenda. Os dados do negócio vêm de cuida.* (BM);
// o dia a dia (humor, pomodoro, Big Three, agenda, triagem) fica no workspace local (cuida-embalo-ws-v1).
// business-app.js chama CUIDA_EMBALO.render(secao, kit) e monta a sidebar com CUIDA_EMBALO.NAV.
(function () {
  "use strict";

  /* ============================================================ Navegação (4 blocos) */
  // [secao, nome, svg paths]. "href" opcional sobrescreve #/bm/<secao>. Itens sem tela ainda ficam fora.
  var I = {
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z"/>',
    semana: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 15h3"/>',
    demandas: '<path d="M4 6h16M4 12h11M4 18h8"/><path d="m16 16 2 2 4-4"/>',
    agenda: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    projetos: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16"/>',
    studio: '<rect x="3" y="5" width="15" height="14" rx="2"/><path d="m18 10 4-2v8l-4-2"/>',
    comercial: '<path d="M3 17 9 11l4 4 8-8"/><path d="M16 7h5v5"/>',
    caixa: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>'
  };
  var NAV = [
    { id: "hoje", rotulo: "hoje", itens: [
      { secao: "inicio", nome: "Início", icone: I.inicio, alias: ["mesa"] },
      { secao: "semana", nome: "Sua semana", icone: I.semana },
      { secao: "demandas", nome: "Tarefas & demandas", icone: I.demandas },
      { secao: "agenda", nome: "Agenda", icone: I.agenda }
    ] },
    { id: "trabalho", rotulo: "embalo · trabalho", itens: [
      { secao: "projetos", nome: "Projetos & clientes", icone: I.projetos },
      { secao: "studio", nome: "Conteúdo · Studio", icone: I.studio, externo: true },
      { secao: "comercial", nome: "Comercial & cobranças", icone: I.comercial },
      { secao: "caixa", nome: "Caixa & métricas", icone: I.caixa }
    ] },
    { id: "ritmo", rotulo: "ritmo & vida", itens: [] }, // rotina e visão chegam na 3c
    { id: "sistema", rotulo: "sistema", itens: [] }     // tema e menu entram aqui pelo business-app
  ];
  var TITULOS = {
    inicio: "Início", mesa: "Início", semana: "Sua semana", demandas: "Tarefas & demandas", agenda: "Agenda",
    projetos: "Projetos & clientes", comercial: "Comercial & cobranças", caixa: "Caixa & métricas"
  };

  /* ============================================================ Datas */
  var DIAS_CURTO = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function deIso(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function soma(s, n) { var d = deIso(s); d.setDate(d.getDate() + n); return iso(d); }
  function hoje() { return iso(new Date()); }
  function segunda(s) { var d = deIso(s), w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); }
  function diaCurto(s) { var d = deIso(s); return DIAS_CURTO[d.getDay()] + " " + pad(d.getDate()) + "/" + pad(d.getMonth() + 1); }
  function uid() { return "w" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ============================================================ Estado de tela (sobrevive ao re-render) */
  var tela = {
    demFiltro: "hoje", demPrio: "todas", demProj: "todos", demBusca: "",
    agModo: "semana", agBase: null,
    studio: null, studioPedido: false
  };
  var pomo = { restante: 1500, rodando: false, timer: null };

  /* ============================================================ Helpers de UI */
  function painel(k, titulo, direita, filhos, cls) {
    return k.el("section", { class: "bm-painel emb-m-painel" + (cls ? " " + cls : "") }, [
      k.el("div", { class: "bm-painel__head" }, [k.el("h2", { class: "bm-painel__titulo", text: titulo })].concat(direita ? [direita] : []))
    ].concat(filhos));
  }
  function cabeca(k, kicker, titulo, acoes) {
    return k.el("div", { class: "bm-head" }, [
      k.el("div", {}, [
        k.el("div", { class: "bm-mono bm-muted", text: kicker }),
        k.el("h1", { class: "bm-h1", tabindex: "-1", text: titulo })
      ]),
      acoes && acoes.length ? k.el("div", { class: "bm-head__acoes" }, acoes) : null
    ]);
  }
  function botao(k, texto, cls, fn, extra) {
    var b = k.el("button", Object.assign({ type: "button", class: "bm-btn " + (cls || ""), text: texto }, extra || {}));
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function ws(k) { return k.BM.carregarWorkspace(); }
  function grava(k, patch) {
    try { return k.BM.salvarWorkspace(patch); }
    catch (e) { k.notifica(e.message, true); return ws(k); }
  }
  async function falha(k, fn) {
    try { await fn(); } catch (e) { k.notifica(e.message || "Não deu certo. Tenta de novo.", true); }
  }

  function demandasAbertas(k) { return (k.estado.demandas || []).filter(function (d) { return d.status !== "feita"; }); }
  function demPorId(k) { var m = {}; (k.estado.demandas || []).forEach(function (d) { m[d.id] = d; }); return m; }
  function atrasada(d) { return d.status !== "feita" && d.prazo && d.prazo < hoje(); }

  // Big Three: ids de demandas ou de tarefas rápidas, no máximo 3
  function alternaBig(k, id) {
    var w = ws(k), big = w.bigThreeIds.slice(), i = big.indexOf(id);
    if (i >= 0) big.splice(i, 1);
    else {
      if (big.length >= 3) { k.notifica("O foco do dia já tem 3. Tira um antes de pôr outro.", true); return false; }
      big.push(id);
    }
    grava(k, { bigThreeIds: big });
    return true;
  }

  /* ============================================================ Studio (aprovações pendentes, best effort) */
  function carregaStudio(k) {
    if (tela.studioPedido) return;
    tela.studioPedido = true;
    var S = window.CUIDA_STUDIO_API;
    if (!S || typeof S.boot !== "function") { tela.studio = { pendentes: 0, ajustes: [], ok: false }; return; }
    Promise.resolve().then(function () { return S.boot(); }).then(function (st) {
      var pendentes = 0, ajustes = [];
      (st && st.projetos || []).forEach(function (p) {
        (p.pecas || []).forEach(function (pc) {
          var s = String(pc.status || "");
          if (/aprova|revis/.test(s)) pendentes++;
          if (/ajuste/.test(s) || pc.ajuste) ajustes.push({ projeto: p.titulo || p.nome || "conteúdo", peca: pc.titulo || pc.nome || "peça" });
        });
      });
      tela.studio = { pendentes: pendentes, ajustes: ajustes, ok: true };
    }).catch(function () {
      tela.studio = { pendentes: 0, ajustes: [], ok: false };
    }).then(function () {
      var sec = (location.hash.split("/")[2] || "");
      if (/^#\/bm(\/(inicio|mesa))?\/?$/.test(location.hash) || sec === "inicio" || sec === "mesa") k.pintar();
    });
  }

  /* ============================================================ Pomodoro */
  function fmtPomo(s) { return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function pintaPomo() {
    var t = document.getElementById("emb-pomo-tempo");
    if (t) t.textContent = fmtPomo(pomo.restante);
    var b = document.getElementById("emb-pomo-play");
    if (b) { b.textContent = pomo.rodando ? "❚❚" : "▶"; b.setAttribute("aria-label", pomo.rodando ? "pausar foco" : "começar foco"); }
  }
  function fimPomo(k) {
    clearInterval(pomo.timer); pomo.timer = null; pomo.rodando = false; pomo.restante = 1500;
    var w = ws(k), p = Object.assign({ seconds: 1500, streakDays: 0 }, w.pomodoro || {}), h = hoje();
    if (p.ultimoDia !== h) p.streakDays = p.ultimoDia === soma(h, -1) ? (p.streakDays || 0) + 1 : 1;
    p.ultimoDia = h; p.hojeCiclos = (p.diaCiclos === h ? (p.hojeCiclos || 0) : 0) + 1; p.diaCiclos = h;
    grava(k, { pomodoro: p });
    k.notifica("25 minutos de foco feitos. Levanta, bebe água.");
    var s = document.getElementById("emb-pomo-streak");
    if (s) s.textContent = p.streakDays + "d";
    pintaPomo();
  }
  function blocoPomodoro(k) {
    var w = ws(k), p = w.pomodoro || {};
    var streak = p.ultimoDia === hoje() || p.ultimoDia === soma(hoje(), -1) ? (p.streakDays || 0) : 0;
    var play = botao(k, pomo.rodando ? "❚❚" : "▶", "bm-btn--sm emb-m-pomo__bt", function () {
      if (pomo.rodando) { clearInterval(pomo.timer); pomo.timer = null; pomo.rodando = false; }
      else {
        pomo.rodando = true;
        pomo.timer = setInterval(function () {
          pomo.restante--;
          if (pomo.restante <= 0) fimPomo(k); else pintaPomo();
        }, 1000);
      }
      pintaPomo();
    }, { id: "emb-pomo-play", "aria-label": pomo.rodando ? "pausar foco" : "começar foco" });
    var reset = botao(k, "↺", "bm-btn--sm bm-btn--ghost emb-m-pomo__bt", function () {
      clearInterval(pomo.timer); pomo.timer = null; pomo.rodando = false; pomo.restante = 1500; pintaPomo();
    }, { "aria-label": "zerar foco" });
    return k.el("div", { class: "emb-m-pomo", role: "group", "aria-label": "pomodoro" }, [
      k.el("span", { class: "emb-m-pomo__tempo", id: "emb-pomo-tempo", "aria-live": "off", text: fmtPomo(pomo.restante) }),
      play, reset,
      k.el("span", { class: "bm-tag", title: "dias seguidos com pelo menos um foco de 25 min" }, [
        k.el("span", { text: "sequência " }), k.el("strong", { id: "emb-pomo-streak", text: streak + "d" })
      ])
    ]);
  }

  /* ============================================================ Carinhas (Como você tá?) */
  var HUMORES = [
    [1, "pesada", "M8 17c1.2-1.6 2.5-2.2 4-2.2s2.8.6 4 2.2", '<path d="M8 9.5l2 1M16 9.5l-2 1"/>'],
    [2, "cansada", "M8.5 16.2c1-.6 2.2-.9 3.5-.9s2.5.3 3.5.9", '<path d="M8 10h2.4M13.6 10H16"/>'],
    [3, "ok", "M8.5 15.5h7", ""],
    [4, "bem", "M8.5 14.5c1 1.3 2.2 1.9 3.5 1.9s2.5-.6 3.5-1.9", ""],
    [5, "no embalo", "M7.8 13.8c1.1 2 2.5 3 4.2 3s3.1-1 4.2-3Z", '<path d="M8.6 9.2c.5-.7 1.3-.7 1.8 0M13.6 9.2c.5-.7 1.3-.7 1.8 0"/>']
  ];
  function carinha(k, h) {
    var olhos = h[3] || '<circle cx="9.5" cy="10" r=".9" fill="currentColor"/><circle cx="14.5" cy="10" r=".9" fill="currentColor"/>';
    var preenche = h[0] === 5 ? ' fill="currentColor" fill-opacity=".14"' : "";
    return k.svg('<circle cx="12" cy="12" r="9"/>' + olhos + '<path d="' + h[2] + '"' + preenche + '/>', 30);
  }
  function blocoHumor(k) {
    var w = ws(k), h = hoje(), atual = (w.moodByDay || {})[h] || 0;
    var grupo = k.el("div", { class: "emb-m-humor", role: "radiogroup", "aria-label": "como você tá hoje" }, HUMORES.map(function (hm) {
      var b = k.el("button", {
        type: "button", role: "radio", class: "emb-m-humor__bt" + (atual === hm[0] ? " is-on" : ""),
        "aria-checked": String(atual === hm[0]), "aria-label": hm[1], title: hm[1]
      }, [carinha(k, hm), k.el("span", { text: hm[1] })]);
      b.addEventListener("click", function () {
        var mb = Object.assign({}, ws(k).moodByDay || {});
        if (mb[h] === hm[0]) delete mb[h]; else mb[h] = hm[0];
        grava(k, { moodByDay: mb });
        k.pintar();
      });
      return b;
    }));
    // últimos 7 dias, pontinhos
    var trilha = k.el("div", { class: "emb-m-humor__trilha", "aria-label": "humor dos últimos 7 dias" }, [6, 5, 4, 3, 2, 1, 0].map(function (n) {
      var d = soma(h, -n), v = (w.moodByDay || {})[d] || 0;
      return k.el("span", { class: "emb-m-humor__ponto", "data-v": String(v), title: diaCurto(d) + (v ? " · " + HUMORES[v - 1][1] : " · sem registro") });
    }));
    return painel(k, "Como você tá?", k.el("span", { class: "bm-mono bm-faint", text: atual ? "anotado hoje" : "um toque" }), [grupo, trilha]);
  }

  /* ============================================================ Faixa da semana (7 dias) */
  function faixaSemana(k, onDia) {
    var w = ws(k), h = hoje(), sel = w.selectedDay || h, seg = segunda(h);
    var porDia = {};
    (w.agendaItems || []).forEach(function (a) { porDia[a.dia] = (porDia[a.dia] || 0) + 1; });
    (k.estado.demandas || []).forEach(function (d) { if (d.prazo && d.status !== "feita") porDia[d.prazo] = (porDia[d.prazo] || 0) + 1; });
    return k.el("div", { class: "emb-m-faixa", role: "group", "aria-label": "dias desta semana" }, [0, 1, 2, 3, 4, 5, 6].map(function (n) {
      var d = soma(seg, n), dt = deIso(d);
      var b = k.el("button", {
        type: "button",
        class: "emb-m-faixa__dia" + (d === h ? " is-hoje" : "") + (d === sel ? " is-sel" : ""),
        "aria-pressed": String(d === sel),
        "aria-label": diaCurto(d) + (porDia[d] ? ", " + porDia[d] + " itens" : "")
      }, [
        k.el("span", { class: "emb-m-faixa__sem", text: DIAS_CURTO[dt.getDay()] }),
        k.el("strong", { text: String(dt.getDate()) }),
        k.el("span", { class: "emb-m-faixa__ponto" + (porDia[d] ? " is-on" : "") })
      ]);
      b.addEventListener("click", function () { grava(k, { selectedDay: d }); if (onDia) onDia(d); k.pintar(); });
      return b;
    }));
  }

  /* ============================================================ Itens de agenda de um dia */
  function itensDoDia(k, dia) {
    var w = ws(k), lista = [];
    (w.agendaItems || []).forEach(function (a) { if (a.dia === dia) lista.push({ tipo: "bloco", hora: a.hora || "", titulo: a.titulo, conta: a.conta || "cuida", ref: a }); });
    (k.estado.demandas || []).forEach(function (d) { if (d.prazo === dia && d.status !== "feita") lista.push({ tipo: "prazo", hora: "", titulo: d.titulo, conta: "prazo", dem: d }); });
    (k.estado.projetos || []).forEach(function (p) { if (p.prazo === dia && p.status !== "concluido") lista.push({ tipo: "marco", hora: "", titulo: p.nome + (p.proximo_marco ? " · " + p.proximo_marco : ""), conta: "projeto" }); });
    lista.sort(function (a, b) { return (a.hora || "99").localeCompare(b.hora || "99"); });
    return lista;
  }
  var LABEL_CONTA = { cuida: "Cuida", pessoal: "Pessoal", cliente: "Cliente", prazo: "prazo", projeto: "marco" };

  /* ============================================================ Modal de bloco de agenda */
  function modalBloco(k, bloco, diaPadrao) {
    var b = bloco || {};
    var inTit = k.el("input", { class: "bm-input", value: b.titulo || "", placeholder: "ex.: call com a Dossiê de Orí" });
    var inDia = k.el("input", { class: "bm-input", type: "date", value: b.dia || diaPadrao || hoje() });
    var inHora = k.el("input", { class: "bm-input", type: "time", value: b.hora || "09:00" });
    var selConta = k.selectDe([["cuida", "Cuida"], ["pessoal", "Pessoal"], ["cliente", "Cliente"]], b.conta || "cuida");
    var err = k.el("div", { class: "bm-mono", style: "color:#e25f5b;" });
    var salvar = botao(k, bloco ? "Salvar bloco" : "Criar bloco", "bm-btn--primario", function () {
      var t = inTit.value.trim();
      if (!t) { err.textContent = "Falta o título do bloco."; inTit.focus(); return; }
      var lista = (ws(k).agendaItems || []).slice();
      if (bloco) lista = lista.map(function (x) { return x.id === bloco.id ? Object.assign({}, x, { titulo: t, dia: inDia.value, hora: inHora.value, conta: selConta.value }) : x; });
      else lista.push({ id: uid(), titulo: t, dia: inDia.value || hoje(), hora: inHora.value, conta: selConta.value });
      grava(k, { agendaItems: lista });
      k.fechaModal();
      k.notifica(bloco ? "Bloco atualizado." : "Bloco na agenda.");
      k.pintar();
    });
    var rodape = [salvar];
    if (bloco) rodape.unshift(botao(k, "Apagar", "bm-btn--perigo", function () {
      grava(k, { agendaItems: (ws(k).agendaItems || []).filter(function (x) { return x.id !== bloco.id; }) });
      k.fechaModal(); k.notifica("Bloco apagado."); k.pintar();
    }));
    k.abreModal(bloco ? "Editar bloco" : "Novo bloco", [
      k.campo("o que é", inTit),
      k.el("div", { class: "bm-field-row3" }, [k.campo("dia", inDia), k.campo("hora", inHora), k.campo("conta", selConta)]),
      err
    ], rodape);
  }

  function linhaAgenda(k, it) {
    var conteudo = [
      k.el("span", { class: "emb-m-ag__hora bm-mono", text: it.hora || "—" }),
      k.el("span", { class: "emb-m-ag__tit", text: it.titulo }),
      k.el("span", { class: "emb-m-conta emb-m-conta--" + it.conta, text: LABEL_CONTA[it.conta] || it.conta })
    ];
    if (it.tipo === "bloco") {
      var b = k.el("button", { type: "button", class: "emb-m-ag__linha", "aria-label": "editar bloco " + it.titulo }, conteudo);
      b.addEventListener("click", function () { modalBloco(k, it.ref); });
      return b;
    }
    if (it.dem) {
      var d = k.el("button", { type: "button", class: "emb-m-ag__linha" }, conteudo);
      d.addEventListener("click", function () { k.modalDemanda(it.dem); });
      return d;
    }
    return k.el("div", { class: "emb-m-ag__linha" }, conteudo);
  }

  /* ============================================================ Captura rápida */
  function blocoCaptura(k) {
    var input = k.el("input", { class: "bm-input emb-m-captura__in", placeholder: "o que tá na sua cabeça?", "aria-label": "captura rápida" });
    function proHoje() {
      var t = input.value.trim(); if (!t) { input.focus(); return; }
      var w = ws(k), q = { id: uid(), titulo: t, feita: false, dia: hoje() };
      var big = w.bigThreeIds.slice(), foiBig = big.length < 3;
      if (foiBig) big.push(q.id);
      grava(k, { quickTasks: (w.quickTasks || []).concat([q]), bigThreeIds: big });
      k.notifica(foiBig ? "Entrou no foco do dia." : "Anotado pra hoje. O foco já tem 3, então ficou na lista do dia.");
      k.pintar();
    }
    async function viraDemanda() {
      var t = input.value.trim(); if (!t) { input.focus(); return; }
      await falha(k, async function () {
        await k.BM.salvarDemanda({ titulo: t, status: "nova", prioridade: "media", peso: "M", origem: "captura rápida" });
        await k.recarregar("Virou demanda em Tarefas & demandas.");
      });
    }
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); ev.shiftKey ? viraDemanda() : proHoje(); } });
    return k.el("div", { class: "emb-m-captura" }, [
      input,
      botao(k, "pro hoje", "bm-btn--primario", proHoje, { title: "Enter" }),
      botao(k, "vira demanda", "", viraDemanda, { title: "Shift + Enter" })
    ]);
  }

  /* ============================================================ Big Three */
  function blocoBigThree(k) {
    var w = ws(k), mapa = demPorId(k), quick = {};
    (w.quickTasks || []).forEach(function (q) { quick[q.id] = q; });
    var itens = w.bigThreeIds.map(function (id) {
      if (mapa[id]) return { id: id, titulo: mapa[id].titulo, feita: mapa[id].status === "feita", dem: mapa[id] };
      if (quick[id]) return { id: id, titulo: quick[id].titulo, feita: !!quick[id].feita, q: quick[id] };
      return null;
    }).filter(Boolean);
    var lista = k.el("ol", { class: "emb-m-big" }, itens.map(function (it, i) {
      var chk = k.el("input", { type: "checkbox", class: "bm-check", "aria-label": "feito: " + it.titulo });
      chk.checked = it.feita;
      chk.addEventListener("change", async function () {
        if (it.dem) await falha(k, async function () {
          await k.BM.atualizarDemandaParcial(it.dem.id, { status: chk.checked ? "feita" : "em_andamento" });
          await k.recarregar(chk.checked ? "Feito. Um a menos." : "");
        });
        else {
          grava(k, { quickTasks: (ws(k).quickTasks || []).map(function (q) { return q.id === it.id ? Object.assign({}, q, { feita: chk.checked }) : q; }) });
          k.pintar();
        }
      });
      var tirar = botao(k, "×", "bm-btn--sm bm-btn--ghost", function () { alternaBig(k, it.id); k.pintar(); }, { "aria-label": "tirar do foco: " + it.titulo });
      return k.el("li", { class: "emb-m-big__item" + (it.feita ? " is-feita" : "") }, [
        k.el("span", { class: "emb-m-big__n bm-mono", text: String(i + 1) }),
        chk,
        it.dem ? k.el("button", { type: "button", class: "emb-m-big__tit emb-m-link", text: it.titulo }) : k.el("span", { class: "emb-m-big__tit", text: it.titulo }),
        tirar
      ]);
    }));
    lista.querySelectorAll("button.emb-m-big__tit").forEach(function (b, idx) {
      var it = itens.filter(function (x) { return x.dem; })[idx];
      if (it) b.addEventListener("click", function () { k.modalDemanda(it.dem); });
    });
    var filhos = [];
    if (!itens.length) filhos.push(k.el("p", { class: "bm-muted emb-m-vazio", text: "Nada escolhido pra hoje. Escreve acima ou marca ★ em até 3 demandas." }));
    else filhos.push(lista);
    var resto = demandasAbertas(k).length - itens.filter(function (x) { return x.dem && !x.feita; }).length;
    filhos.push(k.el("div", { class: "emb-m-rodape" }, [
      k.el("span", { class: "bm-mono bm-faint", text: resto > 0 ? "+" + resto + " demandas guardadas em tarefas & demandas" : "nenhuma demanda aberta fora do foco" }),
      k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/demandas", text: "escolher →" })
    ]));
    return painel(k, "Foco do dia · Big Three", k.el("span", { class: "bm-mono bm-faint", text: itens.filter(function (x) { return x.feita; }).length + " de " + itens.length + " feitos" }), filhos);
  }

  /* ============================================================ Termômetros */
  function blocoTermometros(k) {
    var m = k.m;
    var projAtivos = (k.estado.projetos || []).filter(function (p) { return p.status === "ativo"; }).length;
    var cargaCls = m.pctCarga > 100 ? "is-acento" : m.pctCarga > 80 ? "is-aviso" : "";
    var st = tela.studio;
    var pctMes = (m.recebidoMes + m.aReceberMes) > 0 ? Math.round((m.recebidoMes / (m.recebidoMes + m.aReceberMes)) * 100) : 0;
    function linha(rot, val, sub, pct, cls, href) {
      return k.el(href ? "a" : "div", { class: "emb-m-termo", href: href || null, target: href && /^https?:|^\//.test(href) ? "_blank" : null, rel: href && /^https?:|^\//.test(href) ? "noopener noreferrer" : null }, [
        k.el("div", { class: "emb-m-termo__topo" }, [k.el("span", { class: "bm-mono bm-muted", text: rot }), k.el("strong", { text: val })]),
        pct != null ? k.el("div", { class: "bm-barra" }, [k.el("div", { class: "bm-barra__fill " + (cls || ""), style: "width:" + Math.max(0, Math.min(100, pct)) + "%;" })]) : null,
        sub ? k.el("span", { class: "emb-m-termo__sub", text: sub }) : null
      ]);
    }
    return painel(k, "Embalo · frentes", null, [
      linha("esforço da semana", m.horasTotal + "h / " + m.teto + "h", m.horasTotal > m.teto ? "acima do teto. tira algo antes de começar." : "folga de " + Math.round((m.teto - m.horasTotal) * 10) / 10 + "h", m.pctCarga, cargaCls, "#/bm/demandas"),
      linha("projetos em andamento", String(projAtivos), "ver carteira", null, null, "#/bm/projetos"),
      linha("conteúdo · studio", st ? (st.ok ? st.pendentes + " pra aprovar" : "studio offline") : "checando…", st && st.ajustes.length ? st.ajustes.length + " pedidos de ajuste de cliente" : "abrir o studio", null, null, k.studioHref()),
      linha("caixa do mês", k.brl(m.recebidoMes), "a receber " + k.brl(m.aReceberMes) + (m.atrasadoTotal > 0 ? " · atrasado " + k.brl(m.atrasadoTotal) : ""), pctMes, m.atrasadoTotal > 0 ? "is-aviso" : "", "#/bm/caixa")
    ]);
  }

  /* ============================================================ Hábitos compactos */
  function blocoHabitos(k) {
    var w = ws(k), seg = segunda(hoje()), dias = [0, 1, 2, 3, 4, 5, 6].map(function (n) { return soma(seg, n); });
    var linhas = (w.habitRows || []).map(function (hb) {
      return k.el("div", { class: "emb-m-hab__linha" }, [k.el("span", { class: "emb-m-hab__nome", text: hb.nome })].concat(dias.map(function (d) {
        var on = !!(hb.dias && hb.dias[d]);
        var b = k.el("button", { type: "button", class: "emb-m-hab__dia" + (on ? " is-on" : "") + (d === hoje() ? " is-hoje" : ""), "aria-pressed": String(on), "aria-label": hb.nome + ", " + diaCurto(d) });
        b.addEventListener("click", function () {
          grava(k, { habitRows: (ws(k).habitRows || []).map(function (x) {
            if (x.id !== hb.id) return x;
            var nd = Object.assign({}, x.dias || {}); if (nd[d]) delete nd[d]; else nd[d] = true;
            return Object.assign({}, x, { dias: nd });
          }) });
          k.pintar();
        });
        return b;
      })));
    });
    var inNovo = k.el("input", { class: "bm-input", placeholder: "novo hábito (ex.: caminhar)", "aria-label": "novo hábito" });
    function addHab() {
      var t = inNovo.value.trim(); if (!t) return;
      grava(k, { habitRows: (ws(k).habitRows || []).concat([{ id: uid(), nome: t, dias: {} }]) });
      k.pintar();
    }
    inNovo.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); addHab(); } });
    var cab = k.el("div", { class: "emb-m-hab__linha emb-m-hab__cab" }, [k.el("span", {})].concat(dias.map(function (d) {
      return k.el("span", { class: "bm-mono bm-faint", text: DIAS_CURTO[deIso(d).getDay()].slice(0, 1) });
    })));
    return painel(k, "Hábitos da semana", null, [
      linhas.length ? k.el("div", { class: "emb-m-hab" }, [cab].concat(linhas)) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Sem hábito marcado. Sem punição: põe um que você já faz." }),
      k.el("div", { class: "emb-m-captura" }, [inNovo, botao(k, "+", "bm-btn--sm", addHab, { "aria-label": "adicionar hábito" })])
    ]);
  }

  /* ============================================================ Aguardando você */
  function blocoAguardando(k) {
    var pend = (k.m.pendencias || []).slice();
    var st = tela.studio;
    if (st && st.ajustes.length && pend.length < 3) {
      pend.push({ urgencia: "aviso", badge: st.ajustes.length + " ajuste" + (st.ajustes.length > 1 ? "s" : "") + " de cliente", titulo: st.ajustes[0].projeto + " · " + st.ajustes[0].peca, detalhe: "A cliente pediu ajuste no Studio.", acao: "abrir studio →", href: k.studioHref() });
    }
    if (!pend.length) return null;
    return k.el("section", { class: "emb-m-aguardando", "aria-label": "aguardando você" }, [
      k.el("div", { class: "bm-painel__head" }, [
        k.el("h2", { class: "bm-painel__titulo", text: "Aguardando você" }),
        k.el("span", { class: "bm-mono bm-faint", text: "no máximo 3" + (k.m.totalPendencias > 3 ? " · " + k.m.totalPendencias + " no total" : "") })
      ]),
      k.el("div", { class: "bm-grid-3" }, pend.slice(0, 3).map(function (pd) {
        var tagCls = pd.urgencia === "acento" ? "bm-tag bm-tag--acento" : pd.urgencia === "aviso" ? "bm-tag bm-tag--aviso" : "bm-tag";
        return k.el("a", { class: "bm-pend" + (pd.urgencia === "acento" ? " bm-pend--acento" : ""), href: pd.href }, [
          k.el("div", { style: "display:grid;gap:8px;" }, [
            k.el("div", {}, [k.el("span", { class: tagCls, text: pd.badge })]),
            k.el("div", { class: "bm-pend__titulo", text: pd.titulo }),
            k.el("div", { class: "bm-pend__det", text: pd.detalhe })
          ]),
          k.el("span", { class: "bm-pend__acao", text: pd.acao })
        ]);
      }))
    ]);
  }

  /* ============================================================ Tela: Início */
  function viewInicio(k) {
    carregaStudio(k);
    var hr = new Date().getHours();
    var saud = hr < 12 ? "bom dia" : hr < 18 ? "boa tarde" : "boa noite";
    var nome = String((k.perfil && (k.perfil.nome || k.perfil.email)) || "mozi").split(/[@\s.]/)[0].toLowerCase() || "mozi";
    if (nome === "admin" || nome === "local") nome = "mozi";
    var dt = new Date();
    var w = ws(k), sel = w.selectedDay || hoje();
    var agendaDia = itensDoDia(k, sel);

    var head = k.el("div", { class: "bm-head emb-m-saud" }, [
      k.el("div", {}, [
        k.el("div", { class: "bm-mono bm-muted", text: DIAS_CURTO[dt.getDay()] + ", " + dt.getDate() + " de " + MESES[dt.getMonth()] }),
        k.el("h1", { class: "bm-h1", tabindex: "-1" }, [saud + ", ", k.el("span", { class: "emb-m-acento", text: nome + "." })])
      ]),
      blocoPomodoro(k)
    ]);

    var agenda = painel(k, sel === hoje() ? "Agenda de hoje" : "Agenda · " + diaCurto(sel),
      botao(k, "+ bloco", "bm-btn--sm bm-btn--ghost", function () { modalBloco(k, null, sel); }),
      [agendaDia.length ? k.el("div", { class: "emb-m-ag" }, agendaDia.map(function (it) { return linhaAgenda(k, it); }))
        : k.el("p", { class: "bm-muted emb-m-vazio", text: "Dia livre na agenda." }),
       k.el("div", { class: "emb-m-rodape" }, [k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/agenda", text: "agenda completa →" })])]);

    var esq = k.el("div", { class: "emb-m-col" }, [faixaSemana(k), blocoCaptura(k), blocoBigThree(k), agenda]);
    var dir = k.el("div", { class: "emb-m-col" }, [blocoHumor(k), blocoTermometros(k), blocoHabitos(k)]);
    return [head, blocoAguardando(k), k.el("div", { class: "emb-split-home emb-m-home" }, [esq, dir])].filter(Boolean);
  }

  /* ============================================================ Tela: Sua Semana */
  var PERGUNTAS = [
    ["q1", "o que não pode escapar essa semana?"],
    ["q2", "o que dá pra largar ou adiar?"],
    ["q3", "se só uma coisa andar, qual é?"]
  ];
  function reduzImagem(arquivo) {
    return new Promise(function (ok, erro) {
      var leitor = new FileReader();
      leitor.onerror = function () { erro(new Error("Não consegui ler a imagem.")); };
      leitor.onload = function () {
        var img = new Image();
        img.onerror = function () { erro(new Error("Esse arquivo não é uma imagem.")); };
        img.onload = function () {
          var max = 720, esc = Math.min(1, max / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL("image/jpeg", .72));
        };
        img.src = leitor.result;
      };
      leitor.readAsDataURL(arquivo);
    });
  }
  async function addFotos(k, arquivos) {
    var fotos = (ws(k).semana.photos || []).slice();
    for (var i = 0; i < arquivos.length; i++) {
      if (!/^image\//.test(arquivos[i].type)) continue;
      try { fotos.push({ id: uid(), src: await reduzImagem(arquivos[i]), leg: "" }); }
      catch (e) { k.notifica(e.message, true); }
    }
    var s = Object.assign({}, ws(k).semana, { photos: fotos });
    grava(k, { semana: s });
    k.pintar();
  }

  function viewSemana(k) {
    var w = ws(k), s = Object.assign({ mode: "organizada", photos: [] }, w.semana || {});
    var seg = segunda(hoje());
    var modo = k.el("div", { class: "bm-tabs", role: "group", "aria-label": "modo da semana" }, [["organizada", "Semana organizada"], ["mural", "Mural solto"]].map(function (t) {
      var b = k.el("button", { type: "button", class: "bm-tab" + (s.mode === t[0] ? " is-ativa" : ""), "aria-pressed": String(s.mode === t[0]), text: t[1] });
      b.addEventListener("click", function () { grava(k, { semana: Object.assign({}, ws(k).semana, { mode: t[0] }) }); k.pintar(); });
      return b;
    }));
    var blocos = [cabeca(k, "semana de " + diaCurto(seg) + " a " + diaCurto(soma(seg, 4)), "Sua semana", [modo])];

    // triagem de segunda
    var campos = PERGUNTAS.map(function (p) {
      var ta = k.el("textarea", { class: "bm-textarea emb-m-tri__ta", placeholder: "escreve curto", "aria-label": p[1] });
      ta.value = s[p[0]] || "";
      var t;
      ta.addEventListener("input", function () {
        clearTimeout(t);
        t = setTimeout(function () { var o = {}; o[p[0]] = ta.value; grava(k, { semana: Object.assign({}, ws(k).semana, o) }); }, 350);
      });
      ta.addEventListener("blur", function () { var o = {}; o[p[0]] = ta.value; grava(k, { semana: Object.assign({}, ws(k).semana, o) }); });
      return k.el("label", { class: "emb-m-tri__q" }, [k.el("span", { class: "bm-label", text: p[1] }), ta]);
    });
    var inFoto = k.el("input", { type: "file", accept: "image/*", multiple: "", class: "emb-m-sr", id: "emb-semana-foto" });
    inFoto.addEventListener("change", function () { addFotos(k, Array.prototype.slice.call(inFoto.files || [])); });
    var drop = k.el("label", { class: "emb-m-drop", for: "emb-semana-foto" }, [
      k.el("strong", { text: "+ fotos do rolo da câmera" }),
      k.el("span", { class: "bm-mono bm-faint", text: "arrasta aqui ou toca pra escolher" })
    ]);
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("drag-over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove("drag-over"); }); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); addFotos(k, Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || [])); });
    blocos.push(painel(k, "Triagem de segunda", k.el("span", { class: "bm-mono bm-faint", text: "salva sozinha" }), [
      k.el("div", { class: "emb-m-tri" }, campos), inFoto, drop
    ]));

    function fotoCard(f, i) {
      var x = botao(k, "×", "bm-btn--sm bm-btn--ghost emb-m-polar__x", function () {
        grava(k, { semana: Object.assign({}, ws(k).semana, { photos: (ws(k).semana.photos || []).filter(function (p) { return p.id !== f.id; }) }) });
        k.pintar();
      }, { "aria-label": "tirar foto" });
      return k.el("figure", { class: "emb-m-polar", style: "--rot:" + ((i % 2 ? 1 : -1) * (1 + (i * 7) % 4)) + "deg;" }, [k.el("img", { src: f.src, alt: f.leg || "foto da semana", loading: "lazy" }), x]);
    }

    if (s.mode === "mural") {
      var notas = PERGUNTAS.filter(function (p) { return (s[p[0]] || "").trim(); }).map(function (p, i) {
        return k.el("div", { class: "emb-m-polar emb-m-polar--nota", style: "--rot:" + (i % 2 ? 2 : -2) + "deg;" }, [
          k.el("span", { class: "bm-mono bm-faint", text: p[1] }), k.el("p", { text: s[p[0]] })
        ]);
      });
      var cards = notas.concat((s.photos || []).map(fotoCard));
      blocos.push(cards.length ? k.el("div", { class: "emb-m-mural" }, cards) : k.el("div", { class: "bm-painel" }, [k.el("p", { class: "bm-muted", text: "Mural vazio. Responde a triagem ou sobe umas fotos." })]));
      return blocos;
    }

    // semana organizada: faixa SEG..SEX
    var colunas = [0, 1, 2, 3, 4].map(function (n) {
      var d = soma(seg, n), its = itensDoDia(k, d);
      return k.el("a", { class: "emb-m-semcol" + (d === hoje() ? " is-hoje" : ""), href: "#/bm/agenda", "aria-label": diaCurto(d) + ", " + its.length + " itens" }, [
        k.el("span", { class: "bm-mono", text: DIAS_CURTO[deIso(d).getDay()].toUpperCase() + " " + deIso(d).getDate() }),
        k.el("ul", {}, its.slice(0, 4).map(function (it) { return k.el("li", { text: (it.hora ? it.hora + " " : "") + it.titulo }); })),
        its.length > 4 ? k.el("span", { class: "bm-mono bm-faint", text: "+" + (its.length - 4) }) : null
      ]);
    });
    blocos.push(k.el("div", { class: "emb-m-semstrip" }, colunas));

    var foco1 = (s.q3 || "").trim();
    if (!foco1) { var big = ws(k).bigThreeIds, mp = demPorId(k); foco1 = big.length && mp[big[0]] ? mp[big[0]].titulo : ""; }
    var m = k.m;
    var conteudoSem = (k.estado.projetos || []).filter(function (p) { return p.status === "ativo" && (p.tipo === "conteudo" || p.studio_slug); });
    var demsSem = (k.estado.demandas || []).filter(function (d) { return d.na_semana && d.status !== "feita"; });
    blocos.push(k.el("div", { class: "emb-grid-2" }, [
      painel(k, "Foco #1 da semana", null, [foco1 ? k.el("p", { class: "emb-m-foco1", text: foco1 }) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Responde “se só uma coisa andar, qual é?” na triagem." }),
        k.el("span", { class: "bm-mono bm-faint", text: demsSem.length + " demandas marcadas pra semana · " + m.horasTotal + "h / " + m.teto + "h" })]),
      painel(k, "O negócio", k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/caixa", text: "caixa →" }), [
        k.el("ul", { class: "emb-m-lista" }, [
          k.el("li", { text: "recebido no mês: " + k.brl(m.recebidoMes) }),
          k.el("li", { text: "a receber: " + k.brl(m.aReceberMes) }),
          m.atrasadoTotal > 0 ? k.el("li", { class: "emb-m-acento", text: "em atraso: " + k.brl(m.atrasadoTotal) }) : null,
          k.el("li", { text: (k.estado.negocios || []).filter(function (n) { return ["conversa", "diagnostico", "proposta", "contrato"].indexOf(n.etapa) >= 0; }).length + " conversas abertas no comercial" })
        ].filter(Boolean))
      ]),
      painel(k, "Precisa de você", null, [(m.pendencias || []).length ? k.el("ul", { class: "emb-m-lista" }, m.pendencias.map(function (p) {
        return k.el("li", {}, [k.el("a", { href: p.href, text: p.titulo })]);
      })) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Nada travado esperando você." })]),
      painel(k, "Conteúdo da semana", k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: k.studioHref(), target: "_blank", rel: "noopener noreferrer", text: "studio ↗" }), [
        conteudoSem.length ? k.el("ul", { class: "emb-m-lista" }, conteudoSem.map(function (p) { return k.el("li", { text: p.nome + (p.proximo_marco ? " · " + p.proximo_marco : "") }); }))
          : k.el("p", { class: "bm-muted emb-m-vazio", text: "Nenhum projeto de conteúdo ativo." })
      ])
    ]));
    if ((s.photos || []).length) blocos.push(painel(k, "Fotos da semana", null, [k.el("div", { class: "emb-m-mural emb-m-mural--mini" }, s.photos.map(fotoCard))]));
    return blocos;
  }

  /* ============================================================ Tela: Tarefas & Demandas */
  function viewDemandas(k) {
    var m = k.m, w = ws(k), big = w.bigThreeIds, dems = k.estado.demandas || [], h = hoje();
    var cargaCls = m.pctCarga > 100 ? "is-acento" : m.pctCarga > 80 ? "is-aviso" : "";
    var blocos = [cabeca(k, "cuida.demandas · foco do dia e da semana", "Tarefas & demandas", [
      botao(k, "+ Nova demanda", "bm-btn--primario", function () { k.modalDemanda(null); })
    ])];

    blocos.push(k.el("div", { class: "bm-kpi" }, [
      k.el("div", { class: "bm-kpi__rot" }, [k.el("span", { text: "esforço sustentável · projetos " + m.horasProjetos + "h + demandas da semana " + m.horasDemandas + "h" }), k.el("span", { text: m.horasTotal + "h / " + m.teto + "h" })]),
      k.el("div", { class: "bm-barra" }, [k.el("div", { class: "bm-barra__fill " + cargaCls, style: "width:" + Math.min(100, m.pctCarga) + "%;" })]),
      k.el("div", { class: "bm-kpi__sub", text: m.horasTotal > m.teto ? "acima do teto em " + Math.round((m.horasTotal - m.teto) * 10) / 10 + "h. tira algo da semana." : "P = 1h · M = 3h · G = 6h" })
    ]));

    var FILTROS = [
      ["hoje", "Hoje · Big Three", function (d) { return big.indexOf(d.id) >= 0; }],
      ["semana", "Esta semana", function (d) { return d.na_semana && d.status !== "feita"; }],
      ["aguardando", "Aguardando você", function (d) { return d.status === "aguardando_mozi"; }],
      ["andamento", "Em andamento", function (d) { return d.status === "em_andamento"; }],
      ["atrasadas", "Atrasadas", atrasada],
      ["backlog", "Sem data / backlog", function (d) { return d.status !== "feita" && (d.status === "backlog" || (!d.prazo && !d.na_semana)); }],
      ["feitas", "Feitas", function (d) { return d.status === "feita"; }],
      ["todas", "Todas", function () { return true; }]
    ];
    var pills = k.el("div", { class: "emb-m-pills", role: "group", "aria-label": "filtro" }, FILTROS.map(function (f) {
      var n = dems.filter(f[2]).length;
      var b = k.el("button", { type: "button", class: "emb-m-pill" + (tela.demFiltro === f[0] ? " is-on" : ""), "aria-pressed": String(tela.demFiltro === f[0]) }, [
        k.el("span", { text: f[1] }), k.el("span", { class: "emb-m-pill__n", text: String(n) })
      ]);
      b.addEventListener("click", function () { tela.demFiltro = f[0]; k.pintar(); });
      return b;
    }));
    var projs = {};
    dems.forEach(function (d) { if (d.projeto) projs[d.projeto] = 1; });
    var selPrio = k.selectDe([["todas", "prioridade: todas"], ["alta", "alta"], ["media", "média"], ["baixa", "baixa"]], tela.demPrio);
    selPrio.setAttribute("aria-label", "prioridade");
    selPrio.addEventListener("change", function () { tela.demPrio = selPrio.value; k.pintar(); });
    var selProj = k.selectDe([["todos", "projeto: todos"]].concat(Object.keys(projs).sort().map(function (p) { return [p, p]; })), tela.demProj);
    selProj.setAttribute("aria-label", "projeto");
    selProj.addEventListener("change", function () { tela.demProj = selProj.value; k.pintar(); });
    var busca = k.el("input", { class: "bm-input", type: "search", value: tela.demBusca, placeholder: "buscar…", "aria-label": "buscar demanda" });
    var tBusca;
    busca.addEventListener("input", function () {
      clearTimeout(tBusca);
      tBusca = setTimeout(function () {
        tela.demBusca = busca.value; k.pintar();
        var nb = document.querySelector(".emb-m-filtros input[type=search]");
        if (nb) { nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); }
      }, 220);
    });
    blocos.push(k.el("div", { class: "emb-m-filtros" }, [pills, k.el("div", { class: "emb-m-filtros__dir" }, [selPrio, selProj, busca])]));

    var fn = (FILTROS.filter(function (f) { return f[0] === tela.demFiltro; })[0] || FILTROS[0])[2];
    var q = k.sem(tela.demBusca);
    var lista = dems.filter(function (d) {
      if (!fn(d)) return false;
      if (tela.demPrio !== "todas" && d.prioridade !== tela.demPrio) return false;
      if (tela.demProj !== "todos" && d.projeto !== tela.demProj) return false;
      if (q && k.sem(d.titulo + " " + (d.projeto || "") + " " + (d.situacao || "")).indexOf(q) < 0) return false;
      return true;
    });
    var ord = { alta: 0, media: 1, baixa: 2 };
    lista.sort(function (a, b) {
      var ba = big.indexOf(a.id) >= 0 ? 0 : 1, bb = big.indexOf(b.id) >= 0 ? 0 : 1;
      if (ba !== bb) return ba - bb;
      var pa = ord[a.prioridade] != null ? ord[a.prioridade] : 1, pb = ord[b.prioridade] != null ? ord[b.prioridade] : 1;
      if (pa !== pb) return pa - pb;
      return String(a.prazo || "9999").localeCompare(String(b.prazo || "9999"));
    });

    // tarefas rápidas do dia aparecem no filtro Hoje
    var quicks = tela.demFiltro === "hoje" || tela.demFiltro === "todas" ? (w.quickTasks || []).filter(function (x) { return !x.feita || x.dia === h; }) : [];

    if (!lista.length && !quicks.length) {
      blocos.push(k.el("div", { class: "bm-painel" }, [k.el("p", { class: "bm-muted", style: "margin:0;", text: tela.demFiltro === "hoje" ? "Nada no foco de hoje. Marca ★ em até 3 demandas." : "Nada nesse filtro." })]));
      return blocos;
    }

    var linhas = lista.map(function (dm) {
      var feita = dm.status === "feita", naBig = big.indexOf(dm.id) >= 0;
      var chk = k.el("input", { type: "checkbox", class: "bm-check", "aria-label": "feita: " + dm.titulo });
      chk.checked = feita;
      chk.addEventListener("change", function () {
        falha(k, async function () {
          await k.BM.atualizarDemandaParcial(dm.id, { status: chk.checked ? "feita" : "em_andamento" });
          await k.recarregar(chk.checked ? "“" + dm.titulo + "” feita." : "");
        });
      });
      var btBig = k.el("button", { type: "button", class: "emb-m-chip emb-m-chip--star" + (naBig ? " is-on" : ""), "aria-pressed": String(naBig), title: "foco de hoje (máx. 3)", text: "★ Hoje" });
      btBig.addEventListener("click", function () { if (alternaBig(k, dm.id)) k.pintar(); });
      var btSem = k.el("button", { type: "button", class: "emb-m-chip" + (dm.na_semana ? " is-on" : ""), "aria-pressed": String(!!dm.na_semana), text: "Semana" });
      btSem.addEventListener("click", function () {
        falha(k, async function () { await k.BM.atualizarDemandaParcial(dm.id, { na_semana: !dm.na_semana }); await k.recarregar(); });
      });
      var peso = k.el("div", { class: "bm-peso-grp", role: "group", "aria-label": "esforço" }, ["P", "M", "G"].map(function (ps) {
        var on = (dm.peso || "M") === ps;
        var b = k.el("button", { type: "button", class: on ? "is-on" : "", "aria-pressed": String(on), text: ps, title: ps + " · " + k.BM.PESO_HORAS[ps] + "h" });
        b.addEventListener("click", function () {
          if (on) return;
          falha(k, async function () { await k.BM.atualizarDemandaParcial(dm.id, { peso: ps }); await k.recarregar(); });
        });
        return b;
      }));
      var selSt = k.selectDe(Object.keys(k.LABEL_STATUS_DEM).map(function (s) { return [s, k.LABEL_STATUS_DEM[s]]; }), dm.status);
      selSt.className = "bm-select emb-m-st";
      selSt.setAttribute("aria-label", "status");
      selSt.addEventListener("change", function () {
        falha(k, async function () { await k.BM.atualizarDemandaParcial(dm.id, { status: selSt.value }); await k.recarregar(); });
      });
      var tit = k.el("button", { type: "button", class: "emb-m-dem__tit emb-m-link", text: dm.titulo });
      tit.addEventListener("click", function () { k.modalDemanda(dm); });
      var del = botao(k, "×", "bm-btn--sm bm-btn--ghost", function () {
        if (!window.confirm("Excluir a demanda “" + dm.titulo + "”?")) return;
        falha(k, async function () {
          if (naBig) alternaBig(k, dm.id);
          await k.BM.excluirDemanda(dm.id); await k.recarregar("Demanda excluída.");
        });
      }, { "aria-label": "excluir " + dm.titulo });
      return k.el("div", { class: "emb-m-dem" + (feita ? " is-feita" : "") + (naBig ? " is-big" : "") }, [
        chk,
        k.el("div", { class: "emb-m-dem__corpo" }, [
          tit,
          k.el("div", { class: "bm-item__meta" }, [
            dm.projeto ? k.el("span", { class: "bm-tag", text: dm.projeto }) : null,
            dm.prioridade === "alta" ? k.el("span", { class: "bm-tag bm-tag--acento", text: "alta" }) : null,
            dm.prazo ? k.el("span", { class: "bm-tag" + (atrasada(dm) ? " bm-tag--acento" : " bm-tag--aviso"), text: (atrasada(dm) ? "atrasada · " : "prazo ") + k.dataBr(dm.prazo) }) : null,
            dm.situacao ? k.el("span", { class: "bm-muted emb-m-dem__sit", text: dm.situacao }) : null
          ].filter(Boolean))
        ]),
        k.el("div", { class: "emb-m-dem__acoes" }, [btBig, btSem, peso, selSt, del])
      ]);
    });
    var linhasQ = quicks.map(function (qt) {
      var chk = k.el("input", { type: "checkbox", class: "bm-check", "aria-label": "feita: " + qt.titulo });
      chk.checked = !!qt.feita;
      chk.addEventListener("change", function () {
        grava(k, { quickTasks: (ws(k).quickTasks || []).map(function (x) { return x.id === qt.id ? Object.assign({}, x, { feita: chk.checked }) : x; }) });
        k.pintar();
      });
      var vira = botao(k, "vira demanda", "bm-btn--sm", function () {
        falha(k, async function () {
          var nova = await k.BM.salvarDemanda({ titulo: qt.titulo, status: "nova", origem: "captura rápida", peso: "M" });
          var w2 = ws(k), bigN = w2.bigThreeIds.map(function (id) { return id === qt.id ? nova.id : id; });
          grava(k, { quickTasks: (w2.quickTasks || []).filter(function (x) { return x.id !== qt.id; }), bigThreeIds: bigN });
          await k.recarregar("Virou demanda.");
        });
      });
      var del = botao(k, "×", "bm-btn--sm bm-btn--ghost", function () {
        var w2 = ws(k);
        grava(k, { quickTasks: (w2.quickTasks || []).filter(function (x) { return x.id !== qt.id; }), bigThreeIds: w2.bigThreeIds.filter(function (id) { return id !== qt.id; }) });
        k.pintar();
      }, { "aria-label": "apagar " + qt.titulo });
      var naBig = big.indexOf(qt.id) >= 0;
      return k.el("div", { class: "emb-m-dem emb-m-dem--rapida" + (qt.feita ? " is-feita" : "") + (naBig ? " is-big" : "") }, [
        chk,
        k.el("div", { class: "emb-m-dem__corpo" }, [k.el("span", { class: "emb-m-dem__tit", text: qt.titulo }), k.el("div", { class: "bm-item__meta" }, [k.el("span", { class: "bm-tag", text: "anotação rápida" })])]),
        k.el("div", { class: "emb-m-dem__acoes" }, [vira, del])
      ]);
    });
    blocos.push(k.el("div", { class: "emb-m-dems" }, linhasQ.concat(linhas)));
    return blocos;
  }

  /* ============================================================ Tela: Agenda */
  function viewAgenda(k) {
    var w = ws(k), base = tela.agBase || w.selectedDay || hoje();
    var modoBt = k.el("div", { class: "bm-tabs", role: "group", "aria-label": "visão" }, [["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map(function (t) {
      var b = k.el("button", { type: "button", class: "bm-tab" + (tela.agModo === t[0] ? " is-ativa" : ""), "aria-pressed": String(tela.agModo === t[0]), text: t[1] });
      b.addEventListener("click", function () { tela.agModo = t[0]; k.pintar(); });
      return b;
    }));
    function anda(n) {
      var d = deIso(base);
      if (tela.agModo === "mes") { d.setDate(1); d.setMonth(d.getMonth() + n); }
      else d.setDate(d.getDate() + n * (tela.agModo === "dia" ? 1 : 7));
      tela.agBase = iso(d); k.pintar();
    }
    var nav = k.el("div", { class: "emb-m-agnav" }, [
      botao(k, "‹", "bm-btn--sm", function () { anda(-1); }, { "aria-label": "anterior" }),
      botao(k, "hoje", "bm-btn--sm", function () { tela.agBase = hoje(); grava(k, { selectedDay: hoje() }); k.pintar(); }),
      botao(k, "›", "bm-btn--sm", function () { anda(1); }, { "aria-label": "próximo" })
    ]);
    var titulo, corpo;

    if (tela.agModo === "dia") {
      titulo = diaCurto(base);
      var its = itensDoDia(k, base);
      corpo = k.el("div", { class: "bm-painel" }, [its.length ? k.el("div", { class: "emb-m-ag" }, its.map(function (it) { return linhaAgenda(k, it); })) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Dia livre." })]);
    } else if (tela.agModo === "mes") {
      var d0 = deIso(base); d0.setDate(1);
      titulo = MESES[d0.getMonth()] + " " + d0.getFullYear();
      var ini = segunda(iso(d0)), mesN = d0.getMonth(), cels = [];
      for (var i = 0; i < 42; i++) {
        var dd = soma(ini, i), dt = deIso(dd);
        if (i >= 35 && dt.getMonth() !== mesN) break;
        (function (dia, dtx) {
          var n = itensDoDia(k, dia).length;
          var c = k.el("button", { type: "button", class: "emb-m-mes__dia" + (dtx.getMonth() !== mesN ? " is-fora" : "") + (dia === hoje() ? " is-hoje" : ""), "aria-label": diaCurto(dia) + (n ? ", " + n + " itens" : "") }, [
            k.el("span", { text: String(dtx.getDate()) }), n ? k.el("span", { class: "emb-m-mes__n", text: String(n) }) : null
          ]);
          c.addEventListener("click", function () { tela.agBase = dia; tela.agModo = "dia"; grava(k, { selectedDay: dia }); k.pintar(); });
          cels.push(c);
        })(dd, dt);
      }
      corpo = k.el("div", { class: "emb-m-mes" }, ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map(function (s) { return k.el("span", { class: "bm-mono bm-faint emb-m-mes__cab", text: s }); }).concat(cels));
    } else {
      var seg = segunda(base);
      titulo = "semana de " + diaCurto(seg);
      corpo = k.el("div", { class: "emb-m-agsem" }, [0, 1, 2, 3, 4].map(function (n) {
        var dia = soma(seg, n), lista = itensDoDia(k, dia);
        var col = k.el("div", { class: "emb-m-agsem__col" + (dia === hoje() ? " is-hoje" : ""), "data-dia": dia }, [
          k.el("div", { class: "emb-m-agsem__cab" }, [k.el("span", { class: "bm-mono", text: DIAS_CURTO[deIso(dia).getDay()].toUpperCase() + " " + deIso(dia).getDate() }),
            botao(k, "+", "bm-btn--sm bm-btn--ghost", function () { modalBloco(k, null, dia); }, { "aria-label": "novo bloco em " + diaCurto(dia) })])
        ].concat(lista.map(function (it) {
          var card = linhaAgenda(k, it);
          card.classList.add("emb-m-agsem__card");
          if (it.tipo === "bloco") {
            card.setAttribute("draggable", "true");
            card.addEventListener("dragstart", function (e) { e.dataTransfer.setData("text/plain", it.ref.id); e.dataTransfer.effectAllowed = "move"; card.classList.add("is-arrastando"); });
            card.addEventListener("dragend", function () { card.classList.remove("is-arrastando"); });
          }
          return card;
        })));
        col.addEventListener("dragover", function (e) { e.preventDefault(); col.classList.add("drag-over"); });
        col.addEventListener("dragleave", function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove("drag-over"); });
        col.addEventListener("drop", function (e) {
          e.preventDefault(); col.classList.remove("drag-over");
          var id = e.dataTransfer.getData("text/plain");
          if (!id) return;
          grava(k, { agendaItems: (ws(k).agendaItems || []).map(function (x) { return x.id === id ? Object.assign({}, x, { dia: dia }) : x; }) });
          k.notifica("Bloco movido pra " + diaCurto(dia) + ".");
          k.pintar();
        });
        return col;
      }));
    }

    var blocos = [cabeca(k, "agenda · blocos seus + prazos de demandas e projetos", "Agenda", [
      modoBt, botao(k, "+ Novo bloco", "bm-btn--primario", function () { modalBloco(k, null, tela.agModo === "semana" ? (base < hoje() ? segunda(base) : base) : base); })
    ])];
    blocos.push(k.el("div", { class: "emb-m-agtopo" }, [k.el("h2", { class: "bm-h2", text: titulo }), nav]));
    blocos.push(corpo);
    if (tela.agModo === "semana") blocos.push(k.el("p", { class: "bm-mono bm-faint", text: "arrasta um bloco pra outro dia. no teclado: abre o bloco e troca a data." }));

    var seg2 = segunda(base);
    var prazos = [];
    (k.estado.projetos || []).forEach(function (p) { if (p.prazo && p.prazo >= seg2 && p.prazo <= soma(seg2, 6) && p.status !== "concluido") prazos.push(diaCurto(p.prazo) + " · " + p.nome + (p.proximo_marco ? " · " + p.proximo_marco : "")); });
    if (prazos.length) blocos.push(painel(k, "Marcos de projeto nesta semana", null, [k.el("ul", { class: "emb-m-lista" }, prazos.map(function (t) { return k.el("li", { text: t }); }))]));
    return blocos;
  }

  /* ============================================================ API pública */
  var VIEWS = { inicio: viewInicio, mesa: viewInicio, semana: viewSemana, demandas: viewDemandas, agenda: viewAgenda };
  window.CUIDA_EMBALO = {
    NAV: NAV,
    TITULOS: TITULOS,
    temTela: function (sec) { return !!VIEWS[sec]; },
    render: function (sec, kit) { return VIEWS[sec] ? VIEWS[sec](kit) : null; }
  };
})();

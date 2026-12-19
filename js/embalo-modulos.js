// cuida: módulos do Embalo dentro do Business Manager (entrega 3a: bloco HOJE).
// Início, Sua Semana, Tarefas & Demandas e Agenda. Os dados do negócio vêm de cuida.* (BM);
// o dia a dia (humor, pomodoro, Big Three, agenda, triagem) fica no workspace local (cuida-embalo-ws-v1).
// business-app.js chama CUIDA_EMBALO.render(secao, kit) e monta a sidebar com CUIDA_EMBALO.NAV.
(function () {
  "use strict";

  /* ============================================================ Navegação (4 blocos) */
  // [secao, nome, svg paths]. "href" opcional sobrescreve #/bm/<secao> (e o item abre na mesma aba, sem secao). Itens sem tela ainda ficam fora.
  var I = {
    inicio: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z"/>',
    semana: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 15h3"/>',
    demandas: '<path d="M4 6h16M4 12h11M4 18h8"/><path d="m16 16 2 2 4-4"/>',
    agenda: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    projetos: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16"/>',
    studio: '<rect x="3" y="5" width="15" height="14" rx="2"/><path d="m18 10 4-2v8l-4-2"/>',
    comercial: '<path d="M3 17 9 11l4 4 8-8"/><path d="M16 7h5v5"/>',
    caixa: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
    rotina: '<path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v4h4"/><path d="M12 8v4l3 2"/>',
    proposito: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
    visao: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    dados: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    config: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    casa: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
    whiteboard: '<path d="M4 20c3-1 4-4 6-6s5-3 7-6l2-3"/><path d="M14 4l6 6"/><rect x="2" y="2" width="20" height="20" rx="3" opacity=".35"/>'
  };
  var NAV = [
    { id: "hoje", rotulo: "hoje", itens: [
      { secao: "inicio", nome: "Início", icone: I.inicio, alias: ["mesa"] },
      { secao: "semana", nome: "Sua Semana", icone: I.semana },
      { secao: "demandas", nome: "Tarefas", icone: I.demandas },
      { secao: "agenda", nome: "Agenda", icone: I.agenda }
    ] },
    { id: "trabalho", rotulo: "trabalho", itens: [
      { secao: "projetos", nome: "Projetos", icone: I.projetos },
      { secao: "conteudo", nome: "Conteúdo", icone: I.studio },
      { secao: "whiteboard", nome: "Whiteboard", icone: I.whiteboard },
      { secao: "comercial", nome: "Comercial", icone: I.comercial },
      { secao: "caixa", nome: "Métricas", icone: I.caixa }
    ] },
    { id: "ritmo", rotulo: "ritmo & vida", itens: [
      { secao: "proposito", nome: "Propósito", icone: I.proposito },
      { secao: "rotina", nome: "Rotina", icone: I.rotina },
      { secao: "visao", nome: "Visão 26/27", icone: I.visao }
    ] },
    { id: "sistema", rotulo: "sistema", itens: [ // vão pro pé do menu, junto do tema
      { secao: "dados", nome: "Dados & Supabase", icone: I.dados },
      { secao: "config", nome: "Configurações", icone: I.config }
    ] }
  ];
  var TITULOS = {
    inicio: "Início", mesa: "Início", semana: "Sua semana", demandas: "Tarefas & demandas", agenda: "Agenda",
    projetos: "Projetos & clientes", conteudo: "Conteúdo · Studio", whiteboard: "Whiteboard", comercial: "Comercial & cobranças", caixa: "Caixa & métricas",
    proposito: "Propósito", rotina: "Rotina", visao: "Visão 26/27", dados: "Dados & roadmap", config: "Configurações"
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
    demFiltro: null, demSt: "todos", demFiltroAberto: false, triPasso: 0, maisAberto: false, demPrio: "todas", demProj: "todos", demBusca: "",
    agModo: "semana", agBase: null,
    studio: null, studioPedido: false
  };
  var pomo = { restante: 1500, rodando: false, timer: null, tarefaId: null, titulo: "" };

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
    grava(k, { bigThreeIds: big, bigThreeDia: hoje() });
    return true;
  }
  // ★ numa demanda M ou G pede o próximo passo (verbo) antes de entrar no foco
  function estrela(k, dem) {
    var w = ws(k);
    if (w.bigThreeIds.indexOf(dem.id) >= 0 || (dem.peso || "M") === "P") { if (alternaBig(k, dem.id)) k.pintar(); return; }
    if (w.bigThreeIds.length >= 3) { alternaBig(k, dem.id); return; }
    var inPasso = k.el("input", { class: "bm-input", placeholder: "ex.: mandar o rascunho pra Akasa", value: ((w.passos || {})[dem.id] || {}).titulo || "" });
    function entra(passo) {
      var ps = Object.assign({}, ws(k).passos || {});
      if (passo) ps[dem.id] = { titulo: passo, feito: false }; else delete ps[dem.id];
      grava(k, { passos: ps });
      alternaBig(k, dem.id);
      k.fechaModal(); k.pintar();
    }
    inPasso.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); entra(inPasso.value.trim()); } });
    k.abreModal("Qual o próximo passo?", [
      k.el("p", { class: "bm-muted", style: "margin:0;", text: "“" + dem.titulo + "” é grande. Escreve só o passo de hoje, começando com um verbo." }),
      inPasso
    ], [
      botao(k, "entra sem passo", "bm-btn--ghost", function () { entra(""); }),
      botao(k, "★ pro foco", "bm-btn--primario", function () { entra(inPasso.value.trim()); })
    ]);
  }
  // amanhã →: tira do foco e devolve amanhã (anotação muda o dia; demanda volta como sugestão)
  function praAmanha(k, id) {
    var w = ws(k), am = soma(hoje(), 1);
    var patch = { bigThreeIds: w.bigThreeIds.filter(function (x) { return x !== id; }) };
    if ((w.quickTasks || []).some(function (q) { return q.id === id; })) {
      patch.quickTasks = w.quickTasks.map(function (q) { return q.id === id ? Object.assign({}, q, { dia: am }) : q; });
    } else {
      var vt = Object.assign({}, w.voltaEm || {}); vt[id] = am; patch.voltaEm = vt;
    }
    grava(k, patch);
  }
  // fila de itens do foco com estado resolvido
  function itensFoco(k) {
    var w = ws(k), mapa = demPorId(k), quick = {}, ps = w.passos || {};
    (w.quickTasks || []).forEach(function (q) { quick[q.id] = q; });
    return w.bigThreeIds.map(function (id) {
      if (mapa[id]) {
        var d = mapa[id], p = ps[id];
        return { id: id, titulo: p ? p.titulo : d.titulo, sub: p ? d.titulo : "", feita: d.status === "feita" || !!(p && p.feito), dem: d, passo: p };
      }
      if (quick[id]) return { id: id, titulo: quick[id].titulo, feita: !!quick[id].feita, q: quick[id] };
      return null;
    }).filter(Boolean);
  }
  // concluir (ou desfazer) um item do foco
  async function marcaItem(k, it, feito) {
    var w = ws(k);
    if (pomo.tarefaId === it.id && feito) paraPomo(k, true);
    if (it.passo) {
      var ps = Object.assign({}, w.passos || {}); ps[it.id] = Object.assign({}, ps[it.id], { feito: feito });
      grava(k, { passos: ps });
    } else if (it.dem) {
      await k.BM.atualizarDemandaParcial(it.dem.id, { status: feito ? "feita" : "em_andamento" });
      it.dem.status = feito ? "feita" : "em_andamento";
      await k.recarregar("");
    } else {
      grava(k, { quickTasks: (w.quickTasks || []).map(function (q) { return q.id === it.id ? Object.assign({}, q, { feita: feito, feitaEm: feito ? hoje() : null }) : q; }) });
    }
    k.pintar();
    if (!feito) return;
    var resto = itensFoco(k).filter(function (x) { return !x.feita; });
    var prox = resto[0];
    toast(k, resto.length ? "Feito · faltam " + resto.length + "." : "Feito. Foco do dia fechado.", [
      ["desfazer", function () { marcaItem(k, it, false); }],
      prox ? ["▶ focar em " + prox.titulo, function () { iniciaPomo(k, prox); }] : null
    ]);
  }
  // toast com ações, some em 6s
  function toast(k, texto, acoes) {
    var velho = document.getElementById("emb-toast"); if (velho) velho.remove();
    var box = k.el("div", { id: "emb-toast", class: "emb-toast", role: "status" }, [k.el("span", { text: texto })].concat((acoes || []).filter(Boolean).map(function (a) {
      return botao(k, a[0], "bm-btn--sm emb-toast__bt", function () { box.remove(); a[1](); });
    })));
    document.body.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.remove(); }, 6000);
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

  /* ============================================================ Pomodoro (sempre preso a uma tarefa) */
  var kitPomo = null;
  function fmtPomo(s) { return pad(Math.floor(s / 60)) + ":" + pad(s % 60); }
  function pintaPomo() {
    var k = kitPomo; if (!k) return;
    var bar = document.getElementById("emb-pomo-bar");
    // na Home o pomodoro mora no cartão (ou no reloginho do topo), igual ao pessoal: sem barra flutuante
    var naHome = document.getElementById("ehm");
    if (naHome) {
      ["ehm-pomo-tempo", "ehm-relogio-tempo"].forEach(function (id) { var t = document.getElementById(id); if (t) t.textContent = fmtPomo(pomo.restante); });
      naHome.querySelectorAll(".ehm-anel__cor").forEach(function (c) { var tot = +c.parentNode.dataset.c; c.setAttribute("stroke-dashoffset", (tot * (1 - pomo.restante / 1500)).toFixed(2)); });
    }
    if (!pomo.tarefaId || naHome) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = k.el("div", { id: "emb-pomo-bar", class: "emb-pomo-bar", role: "group", "aria-label": "foco em andamento" }, [
        k.el("span", { class: "bm-mono bm-faint", text: "focando" }),
        k.el("strong", { class: "emb-pomo-bar__tit", id: "emb-pomo-tit" }),
        k.el("span", { class: "emb-m-pomo__tempo", id: "emb-pomo-tempo" }),
        botao(k, "", "bm-btn--sm emb-m-pomo__bt", function () { pomo.rodando ? pausaPomo() : rodaPomo(kitPomo); pintaPomo(); }, { id: "emb-pomo-play" }),
        botao(k, "×", "bm-btn--sm bm-btn--ghost emb-m-pomo__bt", function () { paraPomo(kitPomo, false); }, { "aria-label": "parar o foco" })
      ]);
      document.body.appendChild(bar);
    }
    document.getElementById("emb-pomo-tit").textContent = pomo.titulo;
    document.getElementById("emb-pomo-tempo").textContent = fmtPomo(pomo.restante);
    var b = document.getElementById("emb-pomo-play");
    b.textContent = pomo.rodando ? "❚❚" : "▶"; b.setAttribute("aria-label", pomo.rodando ? "pausar foco" : "continuar foco");
  }
  function pausaPomo() { clearInterval(pomo.timer); pomo.timer = null; pomo.rodando = false; }
  function rodaPomo(k) {
    pausaPomo(); pomo.rodando = true;
    pomo.timer = setInterval(function () { pomo.restante--; if (pomo.restante <= 0) fimPomo(k); else pintaPomo(); }, 1000);
  }
  function iniciaPomo(k, it) {
    kitPomo = k; pomo.tarefaId = it.id; pomo.titulo = it.titulo; pomo.restante = 1500;
    rodaPomo(k); pintaPomo();
  }
  function paraPomo(k, silencioso) {
    pausaPomo(); pomo.tarefaId = null; pomo.titulo = ""; pomo.restante = 1500; pintaPomo();
    if (!silencioso) k.notifica("Foco parado.");
  }
  function fimPomo(k) {
    pausaPomo();
    var w = ws(k), p = Object.assign({ seconds: 1500, streakDays: 0 }, w.pomodoro || {}), h = hoje(), id = pomo.tarefaId;
    if (p.ultimoDia !== h) p.streakDays = p.ultimoDia === soma(h, -1) ? (p.streakDays || 0) + 1 : 1;
    p.ultimoDia = h; p.hojeCiclos = (p.diaCiclos === h ? (p.hojeCiclos || 0) : 0) + 1; p.diaCiclos = h;
    var porT = Object.assign({}, w.pomoPorTarefa || {}); porT[id] = (porT[id] || 0) + 1;
    grava(k, { pomodoro: p, pomoPorTarefa: porT });
    var it = itensFoco(k).filter(function (x) { return x.id === id; })[0];
    pomo.restante = 1500; pintaPomo();
    k.abreModal("25 minutos em " + (pomo.titulo || "foco"), [
      k.el("p", { class: "bm-muted", style: "margin:0;", text: "Terminou? Levanta, bebe água e volta." })
    ], [
      botao(k, "pausa", "bm-btn--ghost", function () { k.fechaModal(); paraPomo(k, true); }),
      botao(k, "mais 25", "", function () { k.fechaModal(); rodaPomo(k); pintaPomo(); }),
      it ? botao(k, "concluir", "bm-btn--primario", function () { k.fechaModal(); paraPomo(k, true); marcaItem(k, it, true); }) : null
    ].filter(Boolean));
  }

  /* ============================================================ Carinhas (Como você tá?) */
  var HUMORES = [
    [1, "péssimo", "M8 17c1.2-1.6 2.5-2.2 4-2.2s2.8.6 4 2.2", '<path d="M8 9.5l2 1M16 9.5l-2 1"/>'],
    [2, "ruim", "M8.5 16.2c1-.6 2.2-.9 3.5-.9s2.5.3 3.5.9", '<path d="M8 10h2.4M13.6 10H16"/>'],
    [3, "ok", "M8.5 15.5h7", ""],
    [4, "bem", "M8.5 14.5c1 1.3 2.2 1.9 3.5 1.9s2.5-.6 3.5-1.9", ""],
    [5, "ótimo", "M7.8 13.8c1.1 2 2.5 3 4.2 3s3.1-1 4.2-3Z", '<path d="M8.6 9.2c.5-.7 1.3-.7 1.8 0M13.6 9.2c.5-.7 1.3-.7 1.8 0"/>']
  ];
  function carinha(k, h) {
    var olhos = h[3] || '<circle cx="9.5" cy="10" r=".9" fill="currentColor"/><circle cx="14.5" cy="10" r=".9" fill="currentColor"/>';
    var preenche = h[0] === 5 ? ' fill="currentColor" fill-opacity=".14"' : "";
    return k.svg('<circle cx="12" cy="12" r="9"/>' + olhos + '<path d="' + h[2] + '"' + preenche + '/>', 30);
  }
  function blocoHumorGrupo(k, repinta) {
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
        if (repinta) k.pintar();
        else grupo.querySelectorAll("button").forEach(function (x) { var on = x === b && mb[h] === hm[0]; x.classList.toggle("is-on", on); x.setAttribute("aria-checked", String(on)); });
      });
      return b;
    }));
    return grupo;
  }
  function blocoHumor(k) {
    var w = ws(k), h = hoje(), atual = (w.moodByDay || {})[h] || 0;
    var grupo = blocoHumorGrupo(k, true);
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

  /* ============================================================ Captura: despeja sem decidir */
  function guardaAnotacao(k, t, proFoco) {
    var w = ws(k), q = { id: uid(), titulo: t, feita: false, dia: hoje() }, patch = { quickTasks: (w.quickTasks || []).concat([q]) };
    if (proFoco && w.bigThreeIds.length < 3) { patch.bigThreeIds = w.bigThreeIds.concat([q.id]); patch.bigThreeDia = hoje(); }
    grava(k, patch);
    return !!patch.bigThreeIds;
  }
  function blocoCaptura(k) {
    var input = k.el("input", { class: "bm-input emb-m-captura__in", id: "emb-captura", placeholder: "despeja aqui. começa com um verbo…", "aria-label": "captura rápida", autocomplete: "off" });
    function guardar(proFoco) {
      var t = input.value.trim(); if (!t) { input.focus(); return; }
      var foi = guardaAnotacao(k, t, proFoco);
      if (proFoco && !foi) k.notifica("O foco já tem 3. Ficou no despejado.");
      k.pintar();
      var novo = document.getElementById("emb-captura"); if (novo) novo.focus();
    }
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); guardar(ev.shiftKey); } });
    return k.el("div", { class: "emb-m-captura" }, [
      input,
      botao(k, "guardar", "", function () { guardar(false); }, { title: "Enter. Shift + Enter manda direto pro foco." })
    ]);
  }
  // despejado: anotações abertas fora do foco, cada uma com ★
  function bandeja(k) {
    var w = ws(k), h = hoje();
    var qs = (w.quickTasks || []).filter(function (q) { return !q.feita && (q.dia || h) <= h && w.bigThreeIds.indexOf(q.id) < 0; });
    if (!qs.length) return null;
    return k.el("ul", { class: "emb-m-bandeja", "aria-label": "despejado" }, qs.map(function (q) {
      return k.el("li", { class: "emb-m-bandeja__item" }, [
        k.el("span", { class: "emb-m-bandeja__tit", text: q.titulo }),
        botao(k, "★ pro foco", "bm-btn--sm emb-m-star", function () { if (alternaBig(k, q.id)) k.pintar(); }, { "aria-label": "pro foco: " + q.titulo }),
        botao(k, "amanhã →", "bm-btn--sm bm-btn--ghost", function () { praAmanha(k, q.id); k.pintar(); }, { "aria-label": "amanhã: " + q.titulo }),
        botao(k, "×", "bm-btn--sm bm-btn--ghost", function () {
          grava(k, { quickTasks: (ws(k).quickTasks || []).filter(function (x) { return x.id !== q.id; }) }); k.pintar();
        }, { "aria-label": "largar: " + q.titulo })
      ]);
    }));
  }

  /* ============================================================ Sugestões quando o foco tem vaga */
  function sugestoes(k, n) {
    var w = ws(k), h = hoje(), vt = w.voltaEm || {}, ord = { alta: 0, media: 1, baixa: 2 };
    var cands = demandasAbertas(k).filter(function (d) { return w.bigThreeIds.indexOf(d.id) < 0 && d.status !== "pausada" && !(vt[d.id] && vt[d.id] > h); });
    function nota(d) {
      if (vt[d.id] && vt[d.id] <= h) return 0;
      if (atrasada(d)) return 1;
      if (d.prazo && d.prazo <= soma(h, 3)) return 2;
      if (d.prioridade === "alta") return 3;
      if (d.na_semana) return 4;
      return 9;
    }
    cands.sort(function (a, b) {
      return nota(a) - nota(b) || (ord[a.prioridade] || 1) - (ord[b.prioridade] || 1) || String(a.prazo || "9999").localeCompare(String(b.prazo || "9999"));
    });
    return cands.filter(function (d) { return nota(d) < 9; }).slice(0, n);
  }
  function listaSugestoes(k, n) {
    var ss = sugestoes(k, n), vt = ws(k).voltaEm || {};
    if (!ss.length) return null;
    return k.el("ul", { class: "emb-m-bandeja emb-m-sugere", "aria-label": "sugestões pro foco" }, ss.map(function (d) {
      var motivo = vt[d.id] ? "voltou de ontem" : atrasada(d) ? "prazo passou" : d.prazo ? "prazo " + k.dataBr(d.prazo) : d.prioridade === "alta" ? "alta" : "na semana";
      return k.el("li", { class: "emb-m-bandeja__item" }, [
        k.el("span", { class: "emb-m-bandeja__tit" }, [k.el("span", { text: d.titulo }), k.el("span", { class: "bm-mono bm-faint", text: " · " + motivo })]),
        botao(k, "★ pro foco", "bm-btn--sm emb-m-star", function () { estrela(k, d); }, { "aria-label": "pro foco: " + d.titulo })
      ]);
    }));
  }

  /* ============================================================ Virada do dia */
  function blocoVirada(k) {
    var w = ws(k), h = hoje();
    if (!w.bigThreeIds.length) return null;
    if (!w.bigThreeDia) { grava(k, { bigThreeDia: h }); return null; }
    if (w.bigThreeDia >= h) return null;
    var its = itensFoco(k), pend = its.filter(function (x) { return !x.feita; });
    if (!pend.length) { grava(k, { bigThreeIds: [], bigThreeDia: h }); return null; }
    return k.el("section", { class: "bm-painel emb-m-painel emb-m-virada", "aria-label": "o que ficou de ontem" }, [
      k.el("p", { style: "margin:0;" }, [k.el("strong", { text: "Ontem ficou: " }), k.el("span", { text: pend.map(function (x) { return x.titulo; }).join(", ") + "." })]),
      k.el("div", { class: "emb-m-acoes" }, [
        botao(k, "trazer pro foco", "bm-btn--primario", function () { grava(k, { bigThreeIds: pend.map(function (x) { return x.id; }), bigThreeDia: hoje() }); k.pintar(); }),
        botao(k, "mandar pra depois", "", function () { grava(k, { bigThreeIds: [], bigThreeDia: hoje() }); k.pintar(); })
      ])
    ]);
  }

  /* ============================================================ Foco do dia (Agora + Big Three) */
  function blocoBigThree(k) {
    var w = ws(k), itens = itensFoco(k), porT = w.pomoPorTarefa || {};
    var feitos = itens.filter(function (x) { return x.feita; }).length;
    var contador = k.el("span", { class: "bm-mono emb-m-contador" + (feitos ? " is-on" : ""), text: feitos + " de " + itens.length });
    var virada = blocoVirada(k);
    if (virada) return virada;

    // dia fechado (ritual feito ou 3 de 3)
    if (w.diaFechado === hoje() || (itens.length && feitos === itens.length && w.puxarMais !== hoje())) {
      var fechado = w.diaFechado === hoje();
      return painel(k, fechado ? "Dia fechado." : "Foco feito.", contador, [
        k.el("ol", { class: "emb-m-big" }, itens.map(function (it) {
          return k.el("li", { class: "emb-m-big__item is-feita" }, [k.el("span", { class: "emb-m-big__ok", "aria-hidden": "true", text: "✓" }), k.el("span", { class: "emb-m-big__tit", text: it.titulo })]);
        })),
        k.el("div", { class: "emb-m-rodape" }, [
          fechado ? botao(k, "reabrir o dia", "bm-btn--sm bm-btn--ghost", function () { grava(k, { diaFechado: null }); k.pintar(); })
            : botao(k, "fechar o dia", "bm-btn--primario", function () { modalFecharDia(k); }),
          !fechado ? botao(k, "puxar mais um (opcional)", "bm-btn--sm bm-btn--ghost", function () { grava(k, { puxarMais: hoje(), bigThreeIds: itens.length >= 3 ? [] : ws(k).bigThreeIds }); k.pintar(); }) : null
        ].filter(Boolean))
      ], "emb-m-foco is-fechado");
    }

    var agora = itens.filter(function (x) { return !x.feita; })[0];
    var lista = k.el("ol", { class: "emb-m-big" }, itens.map(function (it, i) {
      var chk = k.el("input", { type: "checkbox", class: "bm-check emb-m-big__chk", "aria-label": "concluir: " + it.titulo });
      chk.checked = it.feita;
      chk.addEventListener("change", function () {
        chk.closest("li").classList.toggle("is-feita", chk.checked);
        falha(k, function () { return marcaItem(k, it, chk.checked); });
      });
      var ehAgora = it === agora, focando = pomo.tarefaId === it.id;
      var tit = it.dem ? k.el("button", { type: "button", class: "emb-m-big__tit emb-m-link", text: it.titulo }) : k.el("span", { class: "emb-m-big__tit", text: it.titulo });
      if (it.dem) tit.addEventListener("click", function () { k.modalDemanda(it.dem); });
      var acoes = [];
      if (!it.feita) {
        acoes.push(botao(k, focando ? "focando" : ehAgora ? "▶ focar 25 min" : "▶", "bm-btn--sm" + (ehAgora && !focando ? " bm-btn--primario" : ""), function () { iniciaPomo(k, it); k.pintar(); }, { "aria-label": "focar 25 min em " + it.titulo, disabled: focando ? "" : null }));
        acoes.push(botao(k, "amanhã →", "bm-btn--sm bm-btn--ghost", function () { if (focando) paraPomo(k, true); praAmanha(k, it.id); k.pintar(); }, { "aria-label": "amanhã: " + it.titulo }));
      }
      acoes.push(botao(k, "×", "bm-btn--sm bm-btn--ghost", function () { alternaBig(k, it.id); k.pintar(); }, { "aria-label": "tirar do foco: " + it.titulo }));
      return k.el("li", { class: "emb-m-big__item" + (it.feita ? " is-feita" : "") + (ehAgora ? " is-agora" : "") }, [
        k.el("label", { class: "emb-m-big__check" }, [chk, k.el("span", { class: "emb-m-sr", text: "concluir" })]),
        k.el("div", { class: "emb-m-big__corpo" }, [
          ehAgora ? k.el("span", { class: "bm-mono emb-m-acento emb-m-big__kicker", text: "agora" }) : k.el("span", { class: "bm-mono bm-faint emb-m-big__kicker", text: String(i + 1) }),
          tit,
          it.sub || porT[it.id] ? k.el("span", { class: "bm-mono bm-faint emb-m-big__sub", text: [it.sub ? "passo de: " + it.sub : "", porT[it.id] ? porT[it.id] + " foco" + (porT[it.id] > 1 ? "s" : "") : ""].filter(Boolean).join(" · ") }) : null
        ]),
        k.el("div", { class: "emb-m-big__acoes" }, acoes)
      ]);
    }));
    var filhos = [];
    if (itens.length) filhos.push(lista);
    else filhos.push(k.el("p", { class: "bm-muted emb-m-vazio", text: "Nada no foco ainda. Escolhe até 3." }));
    if (itens.length < 3) {
      var sug = listaSugestoes(k, itens.length ? 3 - itens.length : 3);
      if (sug) filhos.push(k.el("div", { class: "emb-m-sub" }, [k.el("span", { class: "bm-label", text: itens.length ? "cabe mais " + (3 - itens.length) : "sugestões" }), sug]));
    }
    filhos.push(k.el("div", { class: "emb-m-rodape" }, [
      itens.length ? botao(k, "fechar o dia", "bm-btn--sm", function () { modalFecharDia(k); }) : k.el("span", {}),
      k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/demandas", text: "ver todas →" })
    ]));
    return painel(k, "Foco do dia", itens.length ? contador : null, filhos, "emb-m-foco");
  }

  /* ============================================================ Fechar o dia */
  function modalFecharDia(k) {
    var its = itensFoco(k), h = hoje(), w = ws(k);
    var feitos = its.filter(function (x) { return x.feita; });
    var soltas = (w.quickTasks || []).filter(function (q) { return q.feita && (q.feitaEm === h); }).filter(function (q) { return w.bigThreeIds.indexOf(q.id) < 0; });
    var pend = its.filter(function (x) { return !x.feita; });
    var destino = {};
    pend.forEach(function (p) { destino[p.id] = "amanha"; });
    var linhas = pend.map(function (p) {
      var opts = [["amanha", "amanhã"], ["semana", "semana"], ["largar", "largar"]].filter(function (o) { return o[0] !== "semana" || p.dem; });
      var grp = k.el("div", { class: "bm-tabs", role: "radiogroup", "aria-label": "destino de " + p.titulo }, opts.map(function (o) {
        var b = k.el("button", { type: "button", role: "radio", class: "bm-tab" + (destino[p.id] === o[0] ? " is-ativa" : ""), "aria-checked": String(destino[p.id] === o[0]), text: o[1] });
        b.addEventListener("click", function () {
          destino[p.id] = o[0];
          grp.querySelectorAll("button").forEach(function (x) { var on = x === b; x.classList.toggle("is-ativa", on); x.setAttribute("aria-checked", String(on)); });
        });
        return b;
      }));
      return k.el("div", { class: "emb-m-fecha__linha" }, [k.el("span", { text: p.titulo }), grp]);
    });
    var corpo = [
      k.el("div", {}, [k.el("span", { class: "bm-label", text: "feito hoje" }),
        feitos.length || soltas.length ? k.el("ul", { class: "emb-m-lista" }, feitos.concat(soltas).map(function (x) { return k.el("li", { text: x.titulo }); }))
          : k.el("p", { class: "bm-muted", style: "margin:0;", text: "Nada marcado. Dia de apagar incêndio também conta." })])
    ];
    if (pend.length) corpo.push(k.el("div", { class: "emb-m-fecha" }, [k.el("span", { class: "bm-label", text: "o que ficou vai pra onde" })].concat(linhas)));
    corpo.push(k.el("div", {}, [k.el("span", { class: "bm-label", text: "como você fecha o dia" }), blocoHumorGrupo(k, false)]));
    k.abreModal("Fechar o dia", corpo, [
      botao(k, "fechar o dia", "bm-btn--primario", function () {
        falha(k, async function () {
          var w2 = ws(k), am = soma(hoje(), 1), vt = Object.assign({}, w2.voltaEm || {}), qs = (w2.quickTasks || []).slice();
          for (var i = 0; i < pend.length; i++) {
            var p = pend[i], d = destino[p.id];
            if (p.q) {
              if (d === "largar") qs = qs.filter(function (x) { return x.id !== p.id; });
              else qs = qs.map(function (x) { return x.id === p.id ? Object.assign({}, x, { dia: am }) : x; });
            } else if (d === "amanha") vt[p.id] = am;
            else if (d === "semana" && !p.dem.na_semana) await k.BM.atualizarDemandaParcial(p.id, { na_semana: true });
          }
          grava(k, { quickTasks: qs, voltaEm: vt, bigThreeIds: feitos.map(function (x) { return x.id; }), diaFechado: hoje() });
          if (pomo.tarefaId) paraPomo(k, true);
          k.fechaModal();
          await k.recarregar("Dia fechado. Até amanhã.");
        });
      })
    ]);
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
    var linhas = (w.habitRows || []).filter(function (hb) { return !hb.arquivado; }).map(function (hb) {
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

  /* ============================================================ Aguardando você (uma linha, sem placar) */
  function blocoAguardando(k) {
    var pend = (k.m.pendencias || []).filter(function (p) { return !/teto/.test(p.badge || ""); });
    var st = tela.studio;
    if (st && st.ajustes.length) pend.push({ titulo: st.ajustes[0].projeto + " · " + st.ajustes[0].peca, acao: "abrir studio →", href: k.studioHref() });
    if (!pend.length) return null;
    var p0 = pend[0];
    var linha = k.el("a", { class: "emb-m-espera__linha", href: p0.href }, [
      k.el("span", { class: "bm-mono bm-faint", text: "te espera" }),
      k.el("strong", { text: p0.titulo }),
      k.el("span", { class: "emb-m-espera__acao", text: p0.acao || "abrir →" })
    ]);
    var filhos = [linha];
    if (pend.length > 1) filhos.push(k.el("details", { class: "emb-m-mais" }, [
      k.el("summary", { text: "ver o resto" }),
      k.el("ul", { class: "emb-m-lista" }, pend.slice(1).map(function (p) { return k.el("li", {}, [k.el("a", { href: p.href, text: p.titulo + " · " + (p.acao || "abrir →") })]); }))
    ]));
    return k.el("section", { class: "emb-m-espera", "aria-label": "te espera" }, filhos);
  }

  /* ============================================================ Tela: Início */
  /* ---- Home no desenho do Embalo (cabeçalho, semana, captura, Big Three, agenda | humor, frentes, hábitos) ---- */
  var MESES_LONGO = MESES, DIAS_LONGO = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  function hCard(k, filhos, cls) { return k.el("section", { class: "emb-h-card " + (cls || "") }, filhos); }
  /* ---- porta fiel da Home do app pessoal (Ether): mesma ordem, textos e estados; paleta Cuida em css/embalo-home.css ---- */
  var DATA_LONGA_SEM = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var SEM_CURTO = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
  // as mesmas carinhas de traço do pessoal (Humor.tsx), na ordem ótimo → péssimo; valor 1..5 é o mesmo moodByDay
  var HM_PESSOAL = [[5, "ótimo"], [4, "bem"], [3, "ok"], [2, "ruim"], [1, "péssimo"]];
  var HM_BOCA = { 5: "M7 13.5h10a5 5 0 0 1-10 0Z", 4: "M7.5 14c1.2 1.8 2.8 2.6 4.5 2.6s3.3-.8 4.5-2.6", 3: "M8 15h8", 2: "M8 16.4c1.1-1.4 2.5-2 4-2s2.9.6 4 2", 1: "M7.5 17.2c1.2-2.4 2.8-3.4 4.5-3.4s3.3 1 4.5 3.4" };
  function hCarinha(k, v) {
    var olhos = v === 1 ? '<path d="m7.4 8 2.6 2.6M10 8l-2.6 2.6M14 8l2.6 2.6M16.6 8 14 10.6"/>'
      : v === 5 ? '<path d="M7.3 9.6c.8-1.1 2-1.1 2.8 0M13.9 9.6c.8-1.1 2-1.1 2.8 0"/>'
      : '<path d="M8.7 9.3h.01M15.3 9.3h.01" stroke-width="2.4"/>';
    var s = k.svg('<circle cx="12" cy="12" r="10.2"/>' + olhos + '<path d="' + HM_BOCA[v] + '"/>', 20);
    s.setAttribute("stroke-width", "1.6"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
    return s;
  }
  function hAnel(k, frac, size, sw) {
    var r = (24 - sw) / 2, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
    var s = k.svg('<circle class="ehm-anel__trilho" cx="12" cy="12" r="' + r + '" stroke-width="' + sw + '"/>' +
      '<circle class="ehm-anel__cor" cx="12" cy="12" r="' + r + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(2) + '" transform="rotate(-90 12 12)"/>', size);
    s.setAttribute("class", "ehm-anel"); s.dataset.c = c.toFixed(2);
    return s;
  }
  function hStreak(k) {
    var p = Object.assign({ streakDays: 0 }, ws(k).pomodoro || {});
    return (p.ultimoDia === hoje() || p.ultimoDia === soma(hoje(), -1)) ? (p.streakDays || 0) : 0;
  }
  function hMinimiza(k, v) { grava(k, { pomoMinimizado: v }); k.pintar(); }
  function hAcaoPomo(k) {
    if (pomo.tarefaId) { pomo.rodando ? pausaPomo() : rodaPomo(kitPomo || k); pintaPomo(); k.pintar(); return; }
    var alvo = itensFoco(k).filter(function (x) { return !x.feita; })[0];
    iniciaPomo(k, alvo || { id: "livre", titulo: "foco livre" });
    k.pintar();
  }
  // PomodoroCard: anel + tempo + o que está em foco; setas recolhem no reloginho do topo
  function hPomo(k) {
    var detalhe = pomo.tarefaId ? (pomo.titulo || "foco livre") : ((itensFoco(k).filter(function (x) { return !x.feita; })[0] || {}).titulo || "foco livre");
    var filhos = [
      hAnel(k, pomo.restante / 1500, 40, 3.5),
      k.el("div", { class: "ehm-pomo__txt" }, [
        k.el("p", { class: "ehm-pomo__tempo", id: "ehm-pomo-tempo", "aria-live": "off", text: fmtPomo(pomo.restante) }),
        k.el("p", { class: "ehm-pomo__det", text: detalhe })
      ]),
      botao(k, "", "ehm-pomo__min", function () { hMinimiza(k, true); }, { "aria-label": "minimizar pomodoro" })
    ];
    filhos[2].appendChild(k.svg('<path d="m6 17 5-5-5-5M13 17l5-5-5-5"/>', 16));
    if (pomo.tarefaId) {
      var st = botao(k, "", "ehm-pomo__parar", function () { paraPomo(k, true); k.pintar(); }, { "aria-label": "parar pomodoro" });
      st.appendChild(k.svg('<rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none"/>', 13));
      filhos.push(st);
    }
    var pl = botao(k, "", "ehm-pomo__play", function () { hAcaoPomo(k); }, { "aria-label": pomo.rodando ? "pausar pomodoro" : pomo.tarefaId ? "retomar pomodoro" : "começar pomodoro" });
    pl.appendChild(k.svg(pomo.rodando ? '<rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none"/>' : '<path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>', 14));
    filhos.push(pl);
    var card = k.el("div", { class: "ehm-pomo", id: "ehm-pomo" }, filhos);
    // arrastar pro lado recolhe, igual ao pessoal
    var x0 = null;
    card.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; x0 = e.clientX; });
    card.addEventListener("pointermove", function (e) { if (x0 === null) return; var dx = Math.max(0, e.clientX - x0); card.style.transform = "translateX(" + dx + "px)"; card.style.opacity = String(1 - Math.min(dx / 240, .6)); });
    function solta(e) { if (x0 === null) return; var dx = e.clientX - x0; x0 = null; card.style.transform = ""; card.style.opacity = ""; if (dx > 90) hMinimiza(k, true); }
    card.addEventListener("pointerup", solta); card.addEventListener("pointercancel", function () { x0 = null; card.style.transform = ""; card.style.opacity = ""; });
    return card;
  }
  function hReloginho(k) {
    var b = k.el("button", { type: "button", class: "ehm-relogio", "aria-label": "pomodoro: foco, " + fmtPomo(pomo.restante) + (pomo.rodando ? "" : ", parado") + " — abrir" }, [
      hAnel(k, pomo.restante / 1500, 18, 2.5), k.el("span", { id: "ehm-relogio-tempo", text: fmtPomo(pomo.restante) })
    ]);
    b.addEventListener("click", function () { hMinimiza(k, false); });
    return b;
  }
  // CaptureBox: textarea que cresce, microfone, seta; Enter guarda no foco do dia (o Pro não tem a etapa de classificar)
  function hCaptura(k) {
    var caixa = k.el("div", { class: "ehm-cap" });
    var input = k.el("textarea", { class: "ehm-cap__in", id: "emb-captura", rows: "1", placeholder: "o que tá na sua cabeça?", "aria-label": "o que tá na sua cabeça?" });
    var env = k.el("button", { type: "submit", class: "ehm-cap__env", "aria-label": "continuar", disabled: "" }, [k.svg('<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/>', 18)]);
    function cresce() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 160) + "px"; env.disabled = !input.value.trim(); }
    function guardar() {
      var t = input.value.trim(); if (!t) { input.focus(); return; }
      var foi = guardaAnotacao(k, t, true);
      caixa.className = "ehm-cap is-ok"; caixa.innerHTML = "";
      caixa.appendChild(k.el("div", { class: "ehm-cap__ok" }, [
        k.el("span", { class: "ehm-cap__okico" }, [k.svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 22)]),
        k.el("p", { text: foi ? "guardado em hoje · foco do dia" : "o foco já tem 3 · guardado em tarefas" })
      ]));
      setTimeout(function () { k.pintar(); var n = document.getElementById("emb-captura"); if (n) n.focus(); }, 900);
    }
    input.addEventListener("input", cresce);
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); guardar(); } });
    var form = k.el("form", { class: "ehm-cap__form" }, [input]);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); guardar(); });
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      var mic = k.el("button", { type: "button", class: "ehm-cap__mic", "aria-label": "falar as tarefas" }, [k.svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', 19)]);
      mic.addEventListener("click", function () {
        var r = new SR(); r.lang = "pt-BR"; r.interimResults = false;
        mic.classList.add("is-on");
        r.onresult = function (e) { input.value = (input.value ? input.value + " " : "") + e.results[0][0].transcript; cresce(); input.focus(); };
        r.onend = function () { mic.classList.remove("is-on"); };
        try { r.start(); } catch (e) { mic.classList.remove("is-on"); }
      });
      form.appendChild(mic);
    }
    form.appendChild(env);
    caixa.appendChild(form);
    return caixa;
  }
  // FaixaNumeros: três números do dia
  function hNumeros(k) {
    var its = itensFoco(k), feitos = its.filter(function (x) { return x.feita; }).length;
    var ativos = (k.estado.projetos || []).filter(function (p) { return p.status === "ativo"; }).length;
    var nums = [[its.length ? feitos + "/" + its.length : "—", "feitos hoje"], [String(hStreak(k)), "sequência"], [String(ativos), "projetos ativos"]];
    return k.el("section", { class: "ehm-nums", "aria-label": "Números do dia" }, nums.map(function (n) {
      return k.el("div", { class: "ehm-bloco ehm-num" }, [k.el("p", { class: "ehm-num__v", text: n[0] }), k.el("p", { class: "ehm-num__r", text: n[1] })]);
    }));
  }
  // ChecagemDoDia: o card escuro, até três coisas atrasadas ou de hoje
  function hChecagem(k) {
    var h = hoje();
    var foco = demandasAbertas(k).filter(function (d) { return d.prazo && d.prazo <= h; })
      .sort(function (a, b) { return String(a.prazo).localeCompare(String(b.prazo)); }).slice(0, 3).map(function (d) { return d.titulo; });
    var ico = k.svg('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>', 13);
    return k.el("section", { class: "ehm-checa", "aria-label": "Checagem do dia" }, [
      k.el("p", { class: "ehm-kicker ehm-kicker--claro" }, [ico, k.el("span", { text: "foco do dia" })]),
      foco.length ? k.el("ul", { class: "ehm-checa__lista" }, foco.map(function (f) { return k.el("li", {}, [k.el("i", { "aria-hidden": "true" }), k.el("span", { text: f })]); }))
        : k.el("p", { class: "ehm-checa__vazio", text: "nada atrasado e nada marcado pra hoje. escreve na captura o que importa e ele entra aqui." })
    ]);
  }
  // TaskRow
  function hLinha(k, it, sub) {
    var chk = k.el("button", { type: "button", class: "ehm-row__chk" + (it.feita ? " is-on" : ""), "aria-label": (it.feita ? "desmarcar " : "concluir ") + it.titulo }, [k.el("span", {}, [k.svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 13)])]);
    chk.addEventListener("click", function () { falha(k, function () { return marcaItem(k, it, !it.feita); }); });
    var corpo = k.el("button", { type: "button", class: "ehm-row__corpo", disabled: it.dem ? null : "" }, [
      k.el("p", { class: "ehm-row__tit", text: it.titulo }), sub ? k.el("p", { class: "ehm-row__sub", text: sub }) : null
    ]);
    if (it.dem) corpo.addEventListener("click", function () { k.modalDemanda(it.dem); });
    var tira = botao(k, "", "ehm-row__x", function () { alternaBig(k, it.id); k.pintar(); }, { "aria-label": "tirar do foco: " + it.titulo, title: "tirar do foco" });
    tira.appendChild(k.svg('<path d="M7 7l10 10M17 7 7 17"/>', 14));
    return k.el("div", { class: "ehm-row" + (it.feita ? " is-feita" : "") + (pomo.tarefaId === it.id ? " is-focando" : "") }, [chk, corpo, tira]);
  }
  // seção "Hoje": o foco do dia (Big Three) com o mesmo cabeçalho, vazio e "dia fechado" do pessoal
  function hHoje(k) {
    var itens = itensFoco(k), projs = {};
    (k.estado.projetos || []).forEach(function (p) { projs[p.id] = p.titulo || p.nome; });
    var feitos = itens.filter(function (x) { return x.feita; }).length, fechado = itens.length > 0 && feitos === itens.length;
    var filhos = [k.el("div", { class: "ehm-sec__cab" }, [k.el("h2", { class: "ehm-h2", text: "Hoje" }), itens.length ? k.el("span", { class: "ehm-cont", text: feitos + " de " + itens.length }) : null])];
    if (!itens.length) filhos.push(k.el("div", { class: "ehm-vazio", text: "nada marcado pra hoje. escreve ali em cima o que tá ocupando sua cabeça." }));
    else {
      var pilha = k.el("div", { class: "ehm-pilha" });
      if (fechado) pilha.appendChild(k.el("div", { class: "ehm-fechado" }, [
        k.el("span", { class: "ehm-fechado__ico" }, [k.svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 18)]),
        k.el("p", { text: "dia fechado: " + feitos + " de " + itens.length + " feitos." })
      ]));
      pilha.appendChild(k.el("div", { class: "ehm-lista" }, itens.map(function (it) {
        return hLinha(k, it, it.sub || (it.dem && (projs[it.dem.projeto_id] || it.dem.area || it.dem.projeto)) || (it.q ? "anotado hoje" : ""));
      })));
      filhos.push(pilha);
    }
    // o Pro sugere o que pôr no foco enquanto tem vaga (puxado das demandas)
    if (itens.length < 3) {
      var sug = sugestoes(k, 3 - itens.length);
      if (sug.length) filhos.push(k.el("div", { class: "ehm-lista ehm-lista--sug", "aria-label": "sugestões pro foco" }, sug.map(function (d) {
        var add = botao(k, "", "ehm-row__chk ehm-row__chk--add", function () { if (alternaBig(k, d.id)) k.pintar(); }, { "aria-label": "pôr no foco: " + d.titulo });
        add.appendChild(k.el("span", {}, [k.svg('<path d="M12 6v12M6 12h12"/>', 13)]));
        return k.el("div", { class: "ehm-row is-sug" }, [add, k.el("div", { class: "ehm-row__corpo" }, [k.el("p", { class: "ehm-row__tit", text: d.titulo }), k.el("p", { class: "ehm-row__sub", text: "sugestão · toca no + pra pôr no foco" })])]);
      })));
    }
    var atr = demandasAbertas(k).filter(atrasada).filter(function (d) { return ws(k).bigThreeIds.indexOf(d.id) < 0; }).length;
    if (atr) filhos.push(k.el("p", { class: "ehm-nota" }, [k.el("span", { text: atr + (atr === 1 ? " tarefa atrasada ficou" : " tarefas atrasadas ficaram") + " fora daqui. elas estão na aba " }), k.el("a", { href: "#/bm/demandas", text: "Tarefas" }), k.el("span", { text: "." })]));
    return k.el("section", { class: "ehm-sec" }, filhos);
  }
  // AgendaHoje: lista simples; os blocos locais do Pro continuam editáveis
  function hAgenda(k, sel) {
    var its = itensDoDia(k, sel), agora = new Date(), hm = pad(agora.getHours()) + ":" + pad(agora.getMinutes());
    var novo = botao(k, "+ bloco", "ehm-link", function () { modalBloco(k, null, sel); });
    var lista = its.length ? k.el("ul", { class: "ehm-lista ehm-ag" }, its.map(function (it) {
      var passou = sel < hoje() || (sel === hoje() && it.hora && it.hora < hm);
      var li = k.el("li", { class: "ehm-ag__li" + (passou ? " is-passou" : "") }, [
        k.el("span", { class: "ehm-ag__hora", text: it.hora || (it.tipo === "prazo" ? "prazo" : it.tipo === "marco" ? "marco" : "dia todo") }),
        k.el("span", { class: "ehm-ag__tit", text: it.titulo })
      ]);
      if (it.tipo === "bloco" || it.dem) {
        li.classList.add("is-clicavel"); li.tabIndex = 0; li.setAttribute("role", "button");
        var abre = function () { if (it.dem) k.modalDemanda(it.dem); else modalBloco(k, it.ref); };
        li.addEventListener("click", abre);
        li.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abre(); } });
      }
      return li;
    })) : k.el("div", { class: "ehm-vazio", text: "nenhum evento " + (sel === hoje() ? "hoje" : "neste dia") + "." });
    return k.el("section", { class: "ehm-sec" }, [
      k.el("div", { class: "ehm-sec__cab" }, [k.el("h2", { class: "ehm-h2", text: sel === hoje() ? "Agenda de hoje" : "Agenda · " + diaCurto(sel) }), novo]),
      lista
    ]);
  }
  // SemanaStrip: seg a dom; dia futuro não abre
  function hSemana(k, sel) {
    var w = ws(k), h = hoje(), seg = segunda(h), marc = {};
    (w.agendaItems || []).forEach(function (a) { marc[a.dia] = 1; });
    Object.keys(w.moodByDay || {}).forEach(function (d) { marc[d] = 1; });
    (w.quickTasks || []).forEach(function (q) { if (q.feita && q.feitaEm) marc[q.feitaEm] = 1; });
    return k.el("div", { class: "ehm-semana", role: "group", "aria-label": "dias desta semana" }, [0, 1, 2, 3, 4, 5, 6].map(function (n) {
      var d = soma(seg, n), dt = deIso(d), ativo = d === sel;
      var b = k.el("button", { type: "button", class: "ehm-dia" + (ativo ? " is-sel" : "") + (d === h ? " is-hoje" : ""), "aria-pressed": String(ativo),
        "aria-label": DATA_LONGA_SEM[dt.getDay()] + ", " + dt.getDate() + " de " + MESES[dt.getMonth()] + (marc[d] ? ", com registro" : ""), disabled: d > h ? "" : null }, [
        k.el("span", { class: "ehm-dia__sem", text: SEM_CURTO[n] }),
        k.el("span", { class: "ehm-dia__num", text: String(dt.getDate()) }),
        k.el("span", { class: "ehm-dia__ponto" + (marc[d] ? " is-on" : "") })
      ]);
      b.addEventListener("click", function () { grava(k, { selectedDay: d }); k.pintar(); });
      return b;
    }));
  }
  // "Como você tá?" compacto, uma linha
  function hHumor(k) {
    var h = hoje(), atual = (ws(k).moodByDay || {})[h] || 0;
    var grupo = k.el("div", { class: "ehm-humor", role: "group", "aria-label": "humor" }, HM_PESSOAL.map(function (hm) {
      var b = k.el("button", { type: "button", class: "ehm-humor__bt" + (atual === hm[0] ? " is-on" : ""), "aria-pressed": String(atual === hm[0]), "aria-label": hm[1], title: hm[1] }, [hCarinha(k, hm[0])]);
      b.addEventListener("click", function () {
        var mb = Object.assign({}, ws(k).moodByDay || {});
        if (mb[h] === hm[0]) delete mb[h]; else mb[h] = hm[0];
        grava(k, { moodByDay: mb });
        grupo.querySelectorAll("button").forEach(function (x) { var on = x === b && mb[h] === hm[0]; x.classList.toggle("is-on", on); x.setAttribute("aria-pressed", String(on)); });
      });
      return b;
    }));
    var rot = k.el("a", { class: "ehm-humor__rot", href: "#/bm/rotina" }, [k.el("span", { text: "Rotina" }), k.svg('<path d="m9 6 6 6-6 6"/>', 14)]);
    return k.el("section", { class: "ehm-bloco ehm-humorcard" }, [k.el("div", { class: "ehm-humor__esq" }, [k.el("span", { class: "ehm-humor__q", text: "Como você tá?" }), grupo]), rot]);
  }
  function hFrentes(k) {
    var ativos = (k.estado.projetos || []).filter(function (p) { return p.status === "ativo"; }).length;
    var st = tela.studio;
    var pctCb = window.CUIDA_EMBALO && window.CUIDA_EMBALO.pctCerebro ? window.CUIDA_EMBALO.pctCerebro(k) : 0;
    function linha(tit, sub, badge, cls, href) {
      return k.el("div", { class: "emb-h-frente" }, [
        k.el("div", {}, [k.el("strong", { text: tit }), k.el("span", { text: sub })]),
        k.el("span", { class: "emb-h-badge " + cls, text: badge }),
        k.el("a", { class: "emb-h-btn", href: href, text: "Abrir" })
      ]);
    }
    var stSub = st
      ? (st.ok ? st.pendentes + " peça" + (st.pendentes === 1 ? "" : "s") + " p/ aprovar" + (pctCb ? " · Cérebro " + pctCb + "%" : "") + (st.ajustes.length ? " · " + st.ajustes.length + " ajuste" : "") : "studio offline")
      : "checando…";
    return hCard(k, [
      k.el("span", { class: "emb-h-mono", text: "embalo · frentes ativas" }),
      linha("Projetos em andamento", ativos + " ativo" + (ativos === 1 ? "" : "s") + " · próximo passo claro", "ativo", "is-ativo", "#/bm/projetos"),
      linha("Studio de Conteúdo", stSub, st && st.ok && st.pendentes ? "em andamento" : "em dia", "is-andamento", "#/bm/conteudo")
    ], "emb-h-frentes");
  }
  function EMB_ROT() { return window.CUIDA_EMBALO && window.CUIDA_EMBALO.rotina; }
  function hHabitos(k) {
    var w = ws(k), h = hoje(), dias = [5, 4, 3, 2, 1, 0].map(function (n) { return soma(h, -n); });
    // mesma lista e mesmo toque da Rotina (js/embalo-rotina.js): arquivado não aparece
    var R = EMB_ROT();
    var lista = R ? R.habitos(w) : (w.habitRows || []).filter(function (x) { return !x.arquivado; });
    var rows = lista.map(function (hb) {
      var feito = !!(hb.dias && hb.dias[h]);
      var chk = k.el("button", { type: "button", class: "emb-h-chk emb-h-chk--p" + (feito ? " is-on is-ink" : ""), role: "checkbox", "aria-checked": String(feito), "aria-label": hb.nome + " hoje" });
      chk.addEventListener("click", function () {
        if (R) R.toggleHabito(k, hb.id, h);
        else grava(k, { habitRows: (ws(k).habitRows || []).map(function (x) {
          if (x.id !== hb.id) return x; var nd = Object.assign({}, x.dias || {}); if (nd[h]) delete nd[h]; else nd[h] = 1; return Object.assign({}, x, { dias: nd });
        }) });
        k.pintar();
      });
      var nomeHab = k.el("span", { class: "emb-h-hab__nome" }, [R ? R.iconeHabito(k, hb.nome, 15) : null, k.el("span", { text: hb.nome })].filter(Boolean));
      return k.el("li", { class: "emb-h-hab" + (feito ? " is-feita" : "") }, [chk, nomeHab,
        k.el("span", { class: "emb-h-dots", "aria-label": "últimos 6 dias" }, dias.map(function (d) { return k.el("i", { class: hb.dias && hb.dias[d] ? "is-on" : "", title: diaCurto(d) }); }))]);
    });
    return hCard(k, [
      k.el("div", { class: "emb-h-cardcab" }, [k.el("h2", { class: "emb-h-tit", text: "hábitos da semana." }), k.el("a", { class: "emb-h-link emb-h-link--ink", href: "#/bm/rotina", text: "Ver tudo ›" })]),
      rows.length ? k.el("ul", { class: "emb-h-habs" }, rows) : k.el("div", { class: "emb-h-vazio" }, [k.el("span", { text: "Nenhum hábito ainda. Sem punição: põe um que você já faz." }), k.el("a", { class: "emb-h-btn", href: "#/bm/rotina", text: "+ hábito" })])
    ], "emb-h-habitos");
  }
  var ehmMq = null;
  function viewInicio(k) {
    carregaStudio(k); kitPomo = kitPomo || k;
    if (!ehmMq && window.matchMedia) {
      ehmMq = window.matchMedia("(min-width: 1024px)");
      var muda = function () { if (/^#\/bm\/inicio/.test(location.hash) && kitPomo) kitPomo.pintar(); };
      if (ehmMq.addEventListener) ehmMq.addEventListener("change", muda); else if (ehmMq.addListener) ehmMq.addListener(muda);
    }
    var hr = new Date().getHours(), saud = hr < 12 ? "Bom dia" : hr < 18 ? "Boa tarde" : "Boa noite";
    var w = ws(k), nome = String(w.nome || "").trim();
    if (!nome) {
      nome = String((k.perfil && (k.perfil.nome || k.perfil.email)) || "").split(/[@\s.]/)[0];
      if (nome === "admin" || nome === "local") nome = "mozi";
      nome = nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : "";
    }
    var dt = new Date(), sel = w.selectedDay || hoje();
    if (sel > hoje()) sel = hoje();
    var minim = !!w.pomoMinimizado, streak = hStreak(k);
    var direita = [];
    if (minim) direita.push(hReloginho(k));
    if (streak > 0) direita.push(k.el("span", { class: "ehm-streak", title: "dias seguidos com pelo menos um foco de 25 min", "aria-label": "sequência de " + streak + (streak === 1 ? " dia" : " dias") }, [
      k.svg('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.5 2 2.5-.5-3 0-5.5 1-8Z" fill="currentColor"/>', 13), k.el("span", { text: String(streak) })
    ]));
    var head = k.el("header", { class: "ehm-head" }, [
      k.el("div", { class: "ehm-head__txt" }, [
        k.el("h1", { class: "ehm-h1", tabindex: "-1", text: saud + (nome ? ", " + nome : "") }),
        k.el("p", { class: "ehm-data", text: DATA_LONGA_SEM[dt.getDay()].replace("-feira", "-feira") + ", " + dt.getDate() + " de " + MESES[dt.getMonth()] })
      ]),
      direita.length ? k.el("div", { class: "ehm-head__dir" }, direita) : null
    ]);
    var captura = k.el("div", { class: "ehm-pilha" }, [hCaptura(k), minim ? null : hPomo(k)]);
    var b = {
      captura: captura, numeros: hNumeros(k), checagem: hChecagem(k), virada: blocoVirada(k), hoje: hHoje(k),
      agenda: hAgenda(k, sel), semana: hSemana(k, sel), humor: hHumor(k), frentes: hFrentes(k), habitos: hHabitos(k)
    };
    function col(ids) { return ids.map(function (id) { return b[id]; }).filter(Boolean); }
    var corpo = ehmMq && ehmMq.matches
      ? [k.el("div", { class: "ehm-grid" }, [k.el("div", { class: "ehm-col" }, col(["captura", "numeros", "checagem", "virada", "hoje", "agenda", "semana"])), k.el("div", { class: "ehm-col" }, col(["humor", "frentes", "habitos"]))])]
      : col(["captura", "numeros", "checagem", "semana", "agenda", "humor", "virada", "hoje", "frentes", "habitos"]);
    return [k.el("div", { class: "ehm", id: "ehm" }, [head].concat(corpo))];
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

    // triagem de segunda: uma pergunta por vez, termina escolhendo o Foco #1
    var passo = tela.triPasso || 0;
    var demsSem = (k.estado.demandas || []).filter(function (d) { return d.na_semana && d.status !== "feita"; });
    var triCorpo;
    if (passo < PERGUNTAS.length) {
      var p = PERGUNTAS[passo];
      var ta = k.el("textarea", { class: "bm-textarea emb-m-tri__ta", placeholder: "escreve curto", "aria-label": p[1] });
      ta.value = s[p[0]] || "";
      var salva = function () { var o = {}; o[p[0]] = ta.value; grava(k, { semana: Object.assign({}, ws(k).semana, o) }); };
      ta.addEventListener("blur", salva);
      triCorpo = [
        k.el("label", { class: "emb-m-tri__q" }, [k.el("span", { class: "bm-label", text: p[1] }), ta]),
        k.el("div", { class: "emb-m-acoes" }, [
          passo ? botao(k, "‹ voltar", "bm-btn--ghost", function () { salva(); tela.triPasso = passo - 1; k.pintar(); }) : null,
          botao(k, "próxima", "bm-btn--primario", function () { salva(); tela.triPasso = passo + 1; k.pintar(); })
        ].filter(Boolean))
      ];
    } else {
      var cands = demsSem.length ? demsSem : sugestoes(k, 6);
      triCorpo = [
        k.el("span", { class: "bm-label", text: "se só uma coisa andar, qual é?" }),
        cands.length ? k.el("div", { class: "emb-m-escolha" }, cands.map(function (d) {
          var on = s.foco1Id === d.id;
          var b = k.el("button", { type: "button", class: "emb-m-escolha__bt" + (on ? " is-on" : ""), "aria-pressed": String(on), text: d.titulo });
          b.addEventListener("click", function () { grava(k, { semana: Object.assign({}, ws(k).semana, { foco1Id: d.id, q3: d.titulo }) }); tela.triPasso = 0; k.pintar(); });
          return b;
        })) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Nenhuma demanda marcada pra semana. Marca em Tarefas & demandas." }),
        k.el("div", { class: "emb-m-acoes" }, [botao(k, "‹ voltar", "bm-btn--ghost", function () { tela.triPasso = passo - 1; k.pintar(); })])
      ];
    }
    var inFoto = k.el("input", { type: "file", accept: "image/*", multiple: "", class: "emb-m-sr", id: "emb-semana-foto" });
    inFoto.addEventListener("change", function () { addFotos(k, Array.prototype.slice.call(inFoto.files || [])); });
    var drop = k.el("label", { class: "emb-m-drop", for: "emb-semana-foto" }, [
      k.el("strong", { text: "+ fotos do rolo da câmera" }),
      k.el("span", { class: "bm-mono bm-faint", text: "arrasta aqui ou toca pra escolher" })
    ]);
    ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("drag-over"); }); });
    ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove("drag-over"); }); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); addFotos(k, Array.prototype.slice.call((e.dataTransfer && e.dataTransfer.files) || [])); });
    var triagem = painel(k, "Triagem de segunda", k.el("span", { class: "bm-mono bm-faint", text: Math.min(passo + 1, PERGUNTAS.length + 1) + " de " + (PERGUNTAS.length + 1) }), triCorpo);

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
      blocos.push(triagem, inFoto, drop);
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

    var mp = demPorId(k), foco1Dem = s.foco1Id ? mp[s.foco1Id] : null, foco1 = foco1Dem ? foco1Dem.titulo : (s.q3 || "").trim();
    var m = k.m, bigW = ws(k).bigThreeIds;
    var conteudoSem = (k.estado.projetos || []).filter(function (p) { return p.status === "ativo" && (p.tipo === "conteudo" || p.studio_slug); });
    var linhasSem = demsSem.map(function (d) {
      var chk = k.el("input", { type: "checkbox", class: "bm-check", "aria-label": "concluir: " + d.titulo });
      chk.addEventListener("change", function () { falha(k, async function () { await k.BM.atualizarDemandaParcial(d.id, { status: "feita" }); await k.recarregar("Feito: " + d.titulo + "."); }); });
      var naBig = bigW.indexOf(d.id) >= 0, eh1 = s.foco1Id === d.id;
      return k.el("li", { class: "emb-m-bandeja__item" }, [
        k.el("label", { class: "emb-m-big__check" }, [chk]),
        k.el("span", { class: "emb-m-bandeja__tit" + (eh1 ? " emb-m-acento" : ""), text: (eh1 ? "#1 · " : "") + d.titulo }),
        eh1 ? null : botao(k, "#1", "bm-btn--sm bm-btn--ghost", function () { grava(k, { semana: Object.assign({}, ws(k).semana, { foco1Id: d.id, q3: d.titulo }) }); k.pintar(); }, { "aria-label": "foco #1 da semana: " + d.titulo }),
        botao(k, naBig ? "★ no foco" : "★ hoje", "bm-btn--sm emb-m-star" + (naBig ? " is-on" : ""), function () { if (naBig) { alternaBig(k, d.id); k.pintar(); } else estrela(k, d); }, { "aria-pressed": String(naBig) })
      ].filter(Boolean));
    });
    blocos.push(k.el("div", { class: "emb-grid-2" }, [
      painel(k, "Foco #1 da semana", null, [
        foco1 ? k.el("p", { class: "emb-m-foco1", text: foco1 }) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Ainda sem #1. Toca em #1 numa demanda abaixo ou termina a triagem." }),
        linhasSem.length ? k.el("ul", { class: "emb-m-bandeja" }, linhasSem) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Nenhuma demanda marcada pra semana." })
      ]),
      triagem,
      painel(k, "Precisa de você", null, [(m.pendencias || []).filter(function (p) { return p.tipo !== "cobranca" && p.tipo !== "carga"; }).length ? k.el("ul", { class: "emb-m-lista" }, m.pendencias.filter(function (p) { return p.tipo !== "cobranca" && p.tipo !== "carga"; }).map(function (p) {
        return k.el("li", {}, [k.el("a", { href: p.href, text: p.titulo })]);
      })) : k.el("p", { class: "bm-muted emb-m-vazio", text: "Nada travado esperando você." })]),
      painel(k, "Conteúdo da semana", k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: k.studioHref(), target: "_blank", rel: "noopener noreferrer", text: "studio ↗" }), [
        conteudoSem.length ? k.el("ul", { class: "emb-m-lista" }, conteudoSem.map(function (p) { return k.el("li", { text: p.nome + (p.proximo_marco ? " · " + p.proximo_marco : "") }); }))
          : k.el("p", { class: "bm-muted emb-m-vazio", text: "Nenhum projeto de conteúdo ativo." })
      ])
    ]));
    blocos.push(k.el("details", { class: "emb-m-mais" }, [k.el("summary", { text: "fotos da semana" }), inFoto, drop]));
    if ((s.photos || []).length) blocos.push(painel(k, "Fotos da semana", null, [k.el("div", { class: "emb-m-mural emb-m-mural--mini" }, s.photos.map(fotoCard))]));
    return blocos;
  }

  /* ============================================================ Tela: Tarefas & Demandas */
  function viewDemandas(k) {
    var m = k.m, w = ws(k), big = w.bigThreeIds, dems = k.estado.demandas || [], h = hoje();
    var blocos = [cabeca(k, "agora, próximo e depois", "Tarefas & demandas", [
      botao(k, "+ Nova demanda", "bm-btn--primario", function () { k.modalDemanda(null); })
    ])];
    var quickAbertas = (w.quickTasks || []).filter(function (q) { return !q.feita && (q.dia || h) <= h; });
    var nAgora = big.length;
    if (!tela.demFiltro || ["agora", "proximo", "depois", "feitas"].indexOf(tela.demFiltro) < 0) tela.demFiltro = nAgora ? "agora" : "proximo";

    var FILTROS = [
      ["agora", "Agora", function (d) { return big.indexOf(d.id) >= 0; }],
      ["proximo", "Próximo", function (d) { return d.na_semana && d.status !== "feita" && big.indexOf(d.id) < 0; }],
      ["depois", "Depois", function (d) { return d.status !== "feita" && !d.na_semana && big.indexOf(d.id) < 0; }],
      ["feitas", "Feitas", function (d) { return d.status === "feita"; }]
    ];
    var nProx = dems.filter(FILTROS[1][2]).length;
    var pills = k.el("div", { class: "emb-m-pills", role: "group", "aria-label": "filtro" }, FILTROS.map(function (f) {
      var n = f[0] === "agora" ? nAgora + "/3" : f[0] === "proximo" ? String(nProx) + (nProx > 5 ? " · muito" : "") : "";
      var b = k.el("button", { type: "button", class: "emb-m-pill" + (tela.demFiltro === f[0] ? " is-on" : ""), "aria-pressed": String(tela.demFiltro === f[0]) }, [
        k.el("span", { text: f[1] }), n ? k.el("span", { class: "emb-m-pill__n", text: n }) : null
      ]);
      b.addEventListener("click", function () { tela.demFiltro = f[0]; k.pintar(); });
      return b;
    }));
    var temFiltro = tela.demPrio !== "todas" || tela.demProj !== "todos" || tela.demBusca || (tela.demSt && tela.demSt !== "todos");
    var btFiltrar = botao(k, temFiltro ? "filtrar ·" : "filtrar", "bm-btn--sm bm-btn--ghost", function () { tela.demFiltroAberto = !tela.demFiltroAberto; k.pintar(); }, { "aria-expanded": String(!!tela.demFiltroAberto) });
    var topo = [k.el("div", { class: "emb-m-filtros" }, [pills, btFiltrar])];
    if (tela.demFiltroAberto) {
      var projs = {};
      dems.forEach(function (d) { if (d.projeto) projs[d.projeto] = 1; });
      var selSt = k.selectDe([["todos", "situação: todas"], ["aguardando_mozi", "aguardando você"], ["em_andamento", "em andamento"], ["atrasadas", "prazo passou"], ["pausada", "pausadas"]], tela.demSt || "todos");
      selSt.setAttribute("aria-label", "situação");
      selSt.addEventListener("change", function () { tela.demSt = selSt.value; k.pintar(); });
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
          var nb = document.querySelector(".emb-m-filtros__dir input[type=search]");
          if (nb) { nb.focus(); nb.setSelectionRange(nb.value.length, nb.value.length); }
        }, 220);
      });
      topo.push(k.el("div", { class: "emb-m-filtros__dir" }, [selSt, selPrio, selProj, busca]));
    }
    blocos = blocos.concat(topo);

    var fn = (FILTROS.filter(function (f) { return f[0] === tela.demFiltro; })[0] || FILTROS[0])[2];
    var q = k.sem(tela.demBusca);
    var lista = dems.filter(function (d) {
      if (!fn(d)) return false;
      var st = tela.demSt || "todos";
      if (st === "atrasadas" ? !atrasada(d) : st !== "todos" && d.status !== st) return false;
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

    // anotações rápidas: as do foco em Agora, as despejadas em Próximo
    var quicks = tela.demFiltro === "agora" ? quickAbertas.filter(function (x) { return big.indexOf(x.id) >= 0; }).concat((w.quickTasks || []).filter(function (x) { return x.feita && big.indexOf(x.id) >= 0; }))
      : tela.demFiltro === "proximo" ? quickAbertas.filter(function (x) { return big.indexOf(x.id) < 0; }) : [];
    if (q) quicks = quicks.filter(function (x) { return k.sem(x.titulo).indexOf(q) >= 0; });

    if (tela.demFiltro === "agora" && big.length < 3 && w.diaFechado !== h) blocos.push(k.el("p", { class: "emb-m-dica", text: big.length ? "cabe mais " + (3 - big.length) + " no foco. marca ★ em Próximo." : "marca ★ em até 3 pro foco de hoje." }));
    if (tela.demFiltro === "proximo" && big.length < 3) blocos.push(k.el("p", { class: "emb-m-dica", text: "toca ★ pra pôr no foco de hoje (" + big.length + "/3)." }));

    if (!lista.length && !quicks.length) {
      blocos.push(k.el("div", { class: "bm-painel" }, [k.el("p", { class: "bm-muted", style: "margin:0;", text: tela.demFiltro === "proximo" ? "Nada marcado pra semana. Abre Depois e marca Semana no ⋯." : "Nada aqui." })]));
      return blocos;
    }

    function chkConcluir(rotulo, marcado, fn) {
      var chk = k.el("input", { type: "checkbox", class: "bm-check emb-m-big__chk", "aria-label": "concluir: " + rotulo });
      chk.checked = marcado;
      chk.addEventListener("change", function () { chk.closest(".emb-m-dem").classList.toggle("is-feita", chk.checked); fn(chk.checked); });
      return k.el("label", { class: "emb-m-big__check", title: "concluir" }, [chk]);
    }
    var linhas = lista.map(function (dm) {
      var feita = dm.status === "feita", naBig = big.indexOf(dm.id) >= 0;
      var chk = chkConcluir(dm.titulo, feita, function (on) {
        falha(k, async function () {
          if (naBig && on) { await marcaItem(k, itensFoco(k).filter(function (x) { return x.id === dm.id; })[0] || { id: dm.id, dem: dm }, true); return; }
          await k.BM.atualizarDemandaParcial(dm.id, { status: on ? "feita" : "em_andamento" });
          await k.recarregar(on ? "Feito: " + dm.titulo + "." : "");
        });
      });
      var btBig = k.el("button", { type: "button", class: "emb-m-chip emb-m-chip--star" + (naBig ? " is-on" : ""), "aria-pressed": String(naBig), "aria-label": (naBig ? "tirar do foco: " : "pro foco de hoje: ") + dm.titulo, title: "foco de hoje (máx. 3)", text: naBig ? "★ no foco" : "★" });
      btBig.addEventListener("click", function () { if (naBig) { alternaBig(k, dm.id); k.pintar(); } else estrela(k, dm); });
      var btAm = naBig && !feita ? botao(k, "amanhã →", "bm-btn--sm bm-btn--ghost", function () { praAmanha(k, dm.id); k.pintar(); }, { "aria-label": "amanhã: " + dm.titulo }) : null;
      // ⋯ com o resto
      var btSem = k.el("button", { type: "button", class: "emb-m-chip" + (dm.na_semana ? " is-on" : ""), "aria-pressed": String(!!dm.na_semana), text: "Semana" });
      btSem.addEventListener("click", function () {
        falha(k, async function () { await k.BM.atualizarDemandaParcial(dm.id, { na_semana: !dm.na_semana }); await k.recarregar(); });
      });
      var peso = k.el("div", { class: "bm-peso-grp", role: "group", "aria-label": "tamanho" }, ["P", "M", "G"].map(function (ps) {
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
      var del = botao(k, "excluir", "bm-btn--sm bm-btn--ghost", function () {
        if (!window.confirm("Excluir a demanda “" + dm.titulo + "”?")) return;
        falha(k, async function () {
          if (naBig) alternaBig(k, dm.id);
          await k.BM.excluirDemanda(dm.id); await k.recarregar("Demanda excluída.");
        });
      }, { "aria-label": "excluir " + dm.titulo });
      var menu = k.el("details", { class: "emb-m-menu" }, [
        k.el("summary", { "aria-label": "mais ações: " + dm.titulo, text: "⋯" }),
        k.el("div", { class: "emb-m-menu__caixa" }, [btSem, peso, selSt, del])
      ]);
      var tit = k.el("button", { type: "button", class: "emb-m-dem__tit emb-m-link", text: dm.titulo });
      tit.addEventListener("click", function () { k.modalDemanda(dm); });
      return k.el("div", { class: "emb-m-dem" + (feita ? " is-feita" : "") + (naBig ? " is-big" : "") }, [
        chk,
        k.el("div", { class: "emb-m-dem__corpo" }, [
          tit,
          k.el("div", { class: "bm-item__meta" }, [
            dm.projeto ? k.el("span", { class: "bm-tag", text: dm.projeto }) : null,
            dm.prioridade === "alta" ? k.el("span", { class: "bm-tag", text: "alta" }) : null,
            dm.prazo ? k.el("span", { class: "bm-tag" + (atrasada(dm) ? " bm-tag--aviso" : ""), text: (atrasada(dm) ? "prazo passou · " : "prazo ") + k.dataBr(dm.prazo) }) : null,
            dm.status === "aguardando_mozi" ? k.el("span", { class: "bm-tag", text: "espera você" }) : null
          ].filter(Boolean))
        ]),
        k.el("div", { class: "emb-m-dem__acoes" }, [btBig, btAm, menu].filter(Boolean))
      ]);
    });
    var linhasQ = quicks.map(function (qt) {
      var naBig = big.indexOf(qt.id) >= 0;
      var chk = chkConcluir(qt.titulo, !!qt.feita, function (on) {
        if (naBig) { falha(k, function () { return marcaItem(k, { id: qt.id, titulo: qt.titulo, q: qt }, on); }); return; }
        grava(k, { quickTasks: (ws(k).quickTasks || []).map(function (x) { return x.id === qt.id ? Object.assign({}, x, { feita: on, feitaEm: on ? hoje() : null }) : x; }) });
        k.pintar();
      });
      var btBig = k.el("button", { type: "button", class: "emb-m-chip emb-m-chip--star" + (naBig ? " is-on" : ""), "aria-pressed": String(naBig), "aria-label": (naBig ? "tirar do foco: " : "pro foco de hoje: ") + qt.titulo, text: naBig ? "★ no foco" : "★" });
      btBig.addEventListener("click", function () { if (alternaBig(k, qt.id)) k.pintar(); });
      var am = qt.feita ? null : botao(k, "amanhã →", "bm-btn--sm bm-btn--ghost", function () { praAmanha(k, qt.id); k.pintar(); }, { "aria-label": "amanhã: " + qt.titulo });
      var vira = botao(k, "vira demanda", "bm-btn--sm bm-btn--ghost", function () {
        falha(k, async function () {
          var nova = await k.BM.salvarDemanda({ titulo: qt.titulo, status: "nova", origem: "captura rápida", peso: "M" });
          var w2 = ws(k), bigN = w2.bigThreeIds.map(function (id) { return id === qt.id ? nova.id : id; });
          grava(k, { quickTasks: (w2.quickTasks || []).filter(function (x) { return x.id !== qt.id; }), bigThreeIds: bigN });
          await k.recarregar("Virou demanda.");
        });
      });
      var del = botao(k, "largar", "bm-btn--sm bm-btn--ghost", function () {
        var w2 = ws(k);
        grava(k, { quickTasks: (w2.quickTasks || []).filter(function (x) { return x.id !== qt.id; }), bigThreeIds: w2.bigThreeIds.filter(function (id) { return id !== qt.id; }) });
        k.pintar();
      }, { "aria-label": "largar " + qt.titulo });
      var menu = k.el("details", { class: "emb-m-menu" }, [
        k.el("summary", { "aria-label": "mais ações: " + qt.titulo, text: "⋯" }),
        k.el("div", { class: "emb-m-menu__caixa" }, [vira, del])
      ]);
      return k.el("div", { class: "emb-m-dem emb-m-dem--rapida" + (qt.feita ? " is-feita" : "") + (naBig ? " is-big" : "") }, [
        chk,
        k.el("div", { class: "emb-m-dem__corpo" }, [k.el("span", { class: "emb-m-dem__tit", text: qt.titulo }), k.el("div", { class: "bm-item__meta" }, [k.el("span", { class: "bm-tag", text: "anotação" })])]),
        k.el("div", { class: "emb-m-dem__acoes" }, [btBig, am, menu].filter(Boolean))
      ]);
    });
    if (tela.demFiltro === "feitas") linhas = linhas.slice(0, 30);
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
          k.el("div", { class: "emb-m-agsem__cab" }, [k.el("span", { class: "bm-mono", text: DIAS_CURTO[deIso(dia).getDay()].toUpperCase() + " " + deIso(dia).getDate() })])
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

  /* ============================================================ Captura global (tecla n, Cmd/Ctrl+K, botão +) */
  function capturaGlobal(k, abreMenu) {
    var input = k.el("input", { class: "bm-input", placeholder: "começa com um verbo…", "aria-label": "anotar", autocomplete: "off" });
    function salva() {
      var t = input.value.trim(); if (!t) { input.focus(); return; }
      guardaAnotacao(k, t, false);
      k.fechaModal();
      k.notifica("Guardado no despejado do Início.");
      k.pintar();
    }
    input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); salva(); } });
    var rodape = [];
    if (abreMenu) rodape.push(botao(k, "criar outra coisa…", "bm-btn--ghost", function () { k.fechaModal(); abreMenu(); }));
    rodape.push(botao(k, "guardar", "bm-btn--primario", salva, { title: "Enter" }));
    k.abreModal("Anotar", [input, k.el("span", { class: "bm-mono bm-faint", text: "Enter guarda. Escolhe depois, no Início." })], rodape);
  }

  /* ============================================================ API pública */
  var VIEWS = { inicio: viewInicio, mesa: viewInicio, semana: viewSemana, demandas: viewDemandas, agenda: viewAgenda };
  window.CUIDA_EMBALO = {
    NAV: NAV,
    TITULOS: TITULOS,
    temTela: function (sec) { return !!VIEWS[sec]; },
    render: function (sec, kit) { kitPomo = kit; return VIEWS[sec] ? VIEWS[sec](kit) : null; },
    captura: capturaGlobal,
    // entrega 3b (js/embalo-trabalho.js) registra telas aqui e reaproveita os helpers
    registrar: function (sec, fn) { VIEWS[sec] = fn; },
    util: { painel: painel, cabeca: cabeca, botao: botao, ws: ws, grava: grava, falha: falha, toast: toast,
      hoje: hoje, soma: soma, iso: iso, deIso: deIso, diaCurto: diaCurto, uid: uid, MESES: MESES, reduzImagem: reduzImagem }
  };
})();

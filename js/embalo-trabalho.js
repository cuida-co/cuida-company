// cuida: módulos do Embalo, entrega 3b (bloco TRABALHO).
// Projetos & clientes, Conteúdo · Studio, Whiteboard, Comercial & cobranças, Caixa & métricas.
// Mesma régua do bloco Hoje: uma próxima ação por tela, concluir em 1 clique, filtros recolhidos,
// sem placar de pendência. Dados do negócio em cuida.* (BM); extras de projeto, cérebro, roteiros e
// quadros no workspace local (projectExtras, brainByClient, scripts, wb).
(function () {
  "use strict";
  var EMB = window.CUIDA_EMBALO;
  if (!EMB || !EMB.registrar) return;
  var U = EMB.util, painel = U.painel, cabeca = U.cabeca, botao = U.botao, ws = U.ws, grava = U.grava, falha = U.falha, toast = U.toast, hoje = U.hoje, uid = U.uid;

  var tela = {
    projAba: "quadro", projFiltroAberto: false, projBusca: "", projTipo: "todos", projSoFoco: false, projDetAba: "principal",
    comAba: null, cobVer: "abertas", cobMes: "", comFiltroAberto: false,
    conEtapa: null, conCli: null, conScript: null, conBloco: "mercado", conInspAberto: true, conPergIdx: {}, studio: null, studioCarregando: false, studioJob: null,
    wbTool: null
  };

  /* ============================================================ Helpers */
  function pills(k, ops, atual, fn, rotulo) {
    return k.el("div", { class: "emb-m-pills", role: "group", "aria-label": rotulo || "ver" }, ops.map(function (o) {
      var on = atual === o[0];
      var b = k.el("button", { type: "button", class: "emb-m-pill" + (on ? " is-on" : ""), "aria-pressed": String(on) }, [k.el("span", { text: o[1] })]);
      b.addEventListener("click", function () { fn(o[0]); });
      return b;
    }));
  }
  function chk(k, rotulo, marcado, fn) {
    var c = k.el("input", { type: "checkbox", class: "bm-check emb-m-big__chk", "aria-label": rotulo });
    c.checked = !!marcado;
    c.addEventListener("change", function () { fn(c.checked, c); });
    return k.el("label", { class: "emb-m-big__check", title: rotulo }, [c]);
  }
  function menu(k, rotulo, filhos) {
    return k.el("details", { class: "emb-m-menu" }, [
      k.el("summary", { "aria-label": "mais ações: " + rotulo, text: "⋯" }),
      k.el("div", { class: "emb-m-menu__caixa" }, filhos.filter(Boolean))
    ]);
  }
  function proxima(k, kicker, titulo, acoes) {
    return k.el("section", { class: "emb-t-prox", "aria-label": "próxima ação" }, [
      k.el("div", { class: "emb-t-prox__txt" }, [
        k.el("span", { class: "bm-mono bm-muted", text: kicker }),
        k.el("strong", { class: "emb-t-prox__tit", text: titulo })
      ]),
      acoes && acoes.length ? k.el("div", { class: "emb-t-prox__acoes" }, acoes.filter(Boolean)) : null
    ]);
  }
  function vazio(k, texto, acao) {
    return k.el("div", { class: "bm-painel emb-t-vazio" }, [k.el("p", { class: "bm-muted", style: "margin:0;", text: texto }), acao || null]);
  }
  function barra(k, pct, rotulo) {
    var p = Math.max(0, Math.min(100, Math.round(pct || 0)));
    return k.el("div", { class: "emb-t-barra", role: "progressbar", "aria-valuenow": String(p), "aria-valuemin": "0", "aria-valuemax": "100", "aria-label": rotulo || "progresso" }, [
      k.el("span", { style: "width:" + p + "%" })
    ]);
  }
  function addInline(k, placeholder, rotulo, fn) {
    var inp = k.el("input", { class: "bm-input emb-t-add__in", placeholder: placeholder, "aria-label": rotulo, autocomplete: "off" });
    function vai() { var t = inp.value.trim(); if (!t) { inp.focus(); return; } inp.value = ""; fn(t); }
    inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); vai(); } });
    return k.el("div", { class: "emb-t-add" }, [inp, botao(k, "+", "bm-btn--sm", vai, { "aria-label": rotulo })]);
  }
  function pedeTexto(k, titulo, rotulo, valor, fn, okTxt) {
    var inp = k.el("input", { class: "bm-input", value: valor || "", "aria-label": rotulo, autocomplete: "off" });
    function ok() { var t = inp.value.trim(); if (!t) { inp.focus(); return; } k.fechaModal(); fn(t); }
    inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); ok(); } });
    k.abreModal(titulo, [k.campo(rotulo, inp)], [botao(k, okTxt || "ok", "bm-btn--primario", ok)]);
    setTimeout(function () { inp.focus(); inp.select(); }, 30);
  }
  function ehCelular() { return window.matchMedia && window.matchMedia("(max-width: 760px)").matches; }
  function seletorMes(k, valor, fn) {
    var base = new Date(), ops = [];
    for (var i = -12; i <= 3; i++) { var d = new Date(base.getFullYear(), base.getMonth() + i, 1); var ym = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); ops.push([ym, U.MESES[d.getMonth()].toLowerCase() + " " + d.getFullYear()]); }
    if (valor && !ops.some(function (o) { return o[0] === valor; })) ops.unshift([valor, nomeMes(k, valor).toLowerCase()]);
    var sel = k.selectDe(ops, valor); sel.setAttribute("aria-label", "mês");
    sel.addEventListener("change", function () { fn(sel.value); });
    return sel;
  }
  function soDigitos(s) { return String(s || "").replace(/\D/g, ""); }

  /* ============================================================ Projetos & clientes */
  var CAPAS = ["#0A0A0A", "#A81616", "#3D5A47", "#2F4A6D", "#B8862F", "#6B4E71"];
  var COLS_PROJ = [["ativo", "Andando"], ["em_espera", "Esperando alguém"], ["pausado", "Pausado"]];
  var PRESETS = [
    { id: "portal", nome: "Portal / Sistema cliente Cuida", tipo: "cliente", fase: "descoberta", horas: 4,
      marco: "Kick-off e acesso ao portal", krs: ["portal no ar com login do cliente", "3 apps vinculados"],
      tarefas: ["Criar a conta do cliente no portal", "Mapear processos atuais em 1 call", "Desenhar o primeiro app", "Entregar e gravar vídeo de uso"] },
    { id: "lancamento", nome: "Lançamento de produto / kit", tipo: "produto_proprio", fase: "execucao", horas: 5,
      marco: "Página do kit no ar", krs: ["página publicada", "primeiras 10 vendas"],
      tarefas: ["Fechar a oferta em 1 frase", "Escrever a página", "Montar o checkout", "Roteirizar 3 posts de lançamento"] },
    { id: "podcast", nome: "Podcast & conteúdo (Studio)", tipo: "conteudo", fase: "execucao", horas: 3,
      marco: "Primeiro lote de cortes aprovado", krs: ["5 cortes por episódio", "aprovação em até 48h"],
      tarefas: ["Subir o episódio no Studio", "Escolher os 5 melhores cortes", "Passar copy no anti-slop", "Mandar pra aprovação"] },
    { id: "consultoria", nome: "Consultoria Criando em Paz", tipo: "consultoria", fase: "descoberta", horas: 2,
      marco: "Diagnóstico entregue", krs: ["diagnóstico em 7 dias", "plano de 30 dias aceito"],
      tarefas: ["Mandar o questionário de diagnóstico", "Ler as respostas e anotar 3 travas", "Sessão 1", "Enviar plano de 30 dias"] }
  ];

  function extras(k, id) {
    var e = (ws(k).projectExtras || {})[id] || {};
    return { capa: e.capa || null, frase: e.frase || "", objetivos: e.objetivos || [], krs: e.krs || [], ideias: e.ideias || [], pesquisas: e.pesquisas || [], foco: !!e.foco };
  }
  function gravaExtras(k, id, patch) {
    var todos = Object.assign({}, ws(k).projectExtras || {});
    todos[id] = Object.assign({}, extras(k, id), patch);
    grava(k, { projectExtras: todos });
  }
  function tarefasDo(k, p) {
    return (k.estado.demandas || []).filter(function (d) { return d.projeto_id === p.id || (!d.projeto_id && d.projeto && d.projeto === p.nome); });
  }
  var PCT_FASE = { descoberta: 10, proposta: 25, execucao: 50, entrega: 85, manutencao: 100 };
  function pctProj(k, p) {
    var ts = tarefasDo(k, p);
    if (!ts.length) return p.status === "concluido" ? 100 : (PCT_FASE[p.fase] || 0);
    return Math.round(100 * ts.filter(function (d) { return d.status === "feita"; }).length / ts.length);
  }
  async function novaTarefa(k, p, titulo) {
    await k.BM.salvarDemanda({ titulo: titulo, projeto_id: p.id, projeto: p.nome, cliente_id: p.cliente_id || null, status: "nova", prioridade: "media", peso: "P", na_semana: true });
    await k.recarregar("");
  }
  async function concluiTarefa(k, d, on) {
    await k.BM.atualizarDemandaParcial(d.id, { status: on ? "feita" : "em_andamento" });
    await k.recarregar("");
    if (on) toast(k, "Feito: " + d.titulo + ".", [["desfazer", function () { falha(k, function () { return concluiTarefa(k, d, false); }); }]]);
  }
  async function moveProj(k, p, status) {
    if (p.status === status) return;
    await k.BM.salvarProjeto(Object.assign({}, p, { status: status }));
    await k.recarregar("“" + p.nome + "” foi pra " + (k.LABEL_STATUS_PROJ[status] || status) + ".");
  }

  function modalPresets(k) {
    var cliSel = { value: "" };
    var lista = k.el("div", { class: "emb-m-escolha" }, PRESETS.map(function (pr) {
      var b = k.el("button", { type: "button", class: "emb-m-escolha__bt" }, [
        k.el("strong", { text: pr.nome }),
        k.el("div", { class: "bm-mono bm-muted", text: pr.tarefas.length + " tarefas prontas · " + pr.horas + "h/sem · marco: " + pr.marco })
      ]);
      b.addEventListener("click", function () { passoPreset(k, pr, cliSel.value); });
      return b;
    }));
    k.abreModal("Novo com processo pronto", [k.el("p", { class: "bm-muted", style: "margin:0;", text: "escolhe o processo. no próximo passo você dá o nome." }), lista], []);
  }
  function passoPreset(k, pr, cliIni) {
    var cliSel = k.selectDe([["", "sem cliente (produto próprio)"]].concat((k.estado.clientes || []).map(function (c) { return [c.id, c.nome]; })), cliIni || "");
    var inNome = k.el("input", { class: "bm-input", value: pr.nome, "aria-label": "nome do projeto", autocomplete: "off" });
    var criando = false;
    var bt = botao(k, "criar com " + pr.tarefas.length + " tarefas", "bm-btn--primario", function () {
      if (criando) return; var nome = inNome.value.trim(); if (!nome) { inNome.focus(); return; }
      criando = true; bt.disabled = true; bt.textContent = "criando…";
        falha(k, async function () {
          var cli = (k.estado.clientes || []).filter(function (c) { return c.id === cliSel.value; })[0];
          var proj = await k.BM.salvarProjeto({
            nome: nome + (cli && nome.indexOf(cli.nome) < 0 ? " · " + cli.nome : ""), cliente_id: cli ? cli.id : null, tipo: pr.tipo, status: "ativo",
            fase: pr.fase, horas_semana: pr.horas, proximo_marco: pr.marco, modelo_cobranca: pr.tipo === "produto_proprio" ? "produto" : "fechado"
          });
          for (var i = 0; i < pr.tarefas.length; i++) {
            await k.BM.salvarDemanda({ titulo: pr.tarefas[i], projeto_id: proj.id, projeto: proj.nome, cliente_id: proj.cliente_id, status: "nova", prioridade: i === 0 ? "alta" : "media", peso: "P", na_semana: i === 0 });
          }
          gravaExtras(k, proj.id, { krs: pr.krs.map(function (t) { return { id: uid(), t: t, ok: false }; }), capa: CAPAS[PRESETS.indexOf(pr) % CAPAS.length] });
          k.fechaModal();
          await k.recarregar("Projeto criado com " + pr.tarefas.length + " tarefas. A primeira já tá na semana.");
          location.hash = "#/bm/projetos/" + proj.id;
        }).then(function () { criando = false; bt.disabled = false; bt.textContent = "criar com " + pr.tarefas.length + " tarefas"; });
    });
    inNome.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); bt.click(); } });
    k.abreModal(pr.nome, [k.campo("nome do projeto", inNome), k.campo("pra quem", cliSel),
      k.el("p", { class: "bm-mono bm-muted", style: "margin:0;", text: pr.tarefas.join(" · ") })], [bt]);
    setTimeout(function () { inNome.focus(); inNome.select(); }, 30);
  }

  function cartaoProj(k, p, cm) {
    var ex = extras(k, p.id), cli = p.cliente_id ? cm[p.cliente_id] : null, pct = pctProj(k, p);
    var abertas = tarefasDo(k, p).filter(function (d) { return d.status !== "feita"; });
    var tit = k.el("a", { class: "emb-t-card__tit", href: "#/bm/projetos/" + p.id, text: p.nome });
    var d0 = abertas[0];
    var lista = d0 ? k.el("div", { class: "emb-t-tarefas" }, [k.el("div", { class: "emb-t-tarefa" }, [
      chk(k, "concluir: " + d0.titulo, false, function (on) { falha(k, function () { return concluiTarefa(k, d0, on); }); }),
      k.el("span", { text: d0.titulo }),
      abertas.length > 1 ? k.el("span", { class: "bm-mono bm-faint emb-t-tarefa__mais", text: "+" + (abertas.length - 1) }) : null
    ])]) : null;
    var addWrap = k.el("details", { class: "emb-t-card__add" }, [
      k.el("summary", { class: "emb-m-link", text: d0 ? "+ tarefa" : "+ próxima tarefa" }),
      addInline(k, d0 ? "nova tarefa…" : (p.proximo_marco ? "quebrar “" + p.proximo_marco + "”…" : "próxima tarefa…"), "nova tarefa em " + p.nome, function (t) { falha(k, function () { return novaTarefa(k, p, t); }); })
    ]);
    var selMover = k.selectDe(COLS_PROJ.concat([["concluido", "Concluído"]]).map(function (c) { return [c[0], "mover: " + c[1].toLowerCase()]; }), p.status);
    selMover.setAttribute("aria-label", "mover " + p.nome);
    selMover.addEventListener("change", function () { falha(k, function () { return moveProj(k, p, selMover.value); }); });
    var card = k.el("article", { class: "emb-t-card" + (ex.foco ? " is-foco" : ""), draggable: "true", "data-id": p.id }, [
      k.el("div", { class: "emb-t-card__capa", style: "background:" + (ex.capa || "var(--bm-borda)") }),
      k.el("div", { class: "emb-t-card__corpo" }, [
        k.el("div", { class: "emb-t-card__topo" }, [
          tit,
          menu(k, p.nome, [
            selMover,
            botao(k, "editar", "bm-btn--sm bm-btn--ghost", function () { k.modalProjeto(p); }),
            cli ? k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/c/" + cli.id, text: "portal do cliente →" }) : null
          ])
        ]),
        k.el("div", { class: "emb-t-card__pct" }, [barra(k, pct, "andamento de " + p.nome), k.el("span", { class: "bm-mono bm-muted", text: [cli ? cli.nome : "", pct + "%"].filter(Boolean).join(" · ") })]),
        lista || (p.proximo_marco ? k.el("p", { class: "emb-t-card__marco", text: "→ " + p.proximo_marco }) : null),
        addWrap
      ])
    ]);
    card.addEventListener("dragstart", function (ev) { ev.dataTransfer.setData("text/plain", p.id); ev.dataTransfer.effectAllowed = "move"; card.classList.add("is-arrastando"); });
    card.addEventListener("dragend", function () { card.classList.remove("is-arrastando"); });
    return card;
  }

  function soltavel(k, col, onSolta) {
    col.addEventListener("dragover", function (ev) { ev.preventDefault(); col.classList.add("drag-over"); });
    col.addEventListener("dragleave", function (ev) { if (!col.contains(ev.relatedTarget)) col.classList.remove("drag-over"); });
    col.addEventListener("drop", function (ev) {
      ev.preventDefault(); col.classList.remove("drag-over");
      var id = ev.dataTransfer.getData("text/plain"); if (id) onSolta(id);
    });
    return col;
  }

  function viewProjetos(k) {
    var sub = k.sub;
    if (sub) {
      var alvo = (k.estado.projetos || []).filter(function (p) { return p.id === sub; })[0];
      if (alvo) return detalheProjeto(k, alvo);
    }
    var cm = {}; (k.estado.clientes || []).forEach(function (c) { cm[c.id] = c; });
    var blocos = [cabeca(k, "o que tá andando e com quem", "Projetos & clientes", [
      botao(k, "+ novo com processo pronto", "bm-btn--primario", function () { modalPresets(k); }),
      botao(k, "+ projeto em branco", "bm-btn--ghost", function () { k.modalProjeto(null); }),
      botao(k, "+ cliente", "bm-btn--ghost", function () { k.modalNovoCliente(); })
    ])];
    var projs = k.estado.projetos || [];

    // próxima ação: o marco mais perto entre os ativos
    var ativos = projs.filter(function (p) { return p.status === "ativo"; }).sort(function (a, b) { return String(a.prazo || "9999").localeCompare(String(b.prazo || "9999")); });
    var p0 = ativos[0];
    if (p0) {
      var t0 = tarefasDo(k, p0).filter(function (d) { return d.status !== "feita"; })[0];
      blocos.push(proxima(k, "próximo marco" + (p0.prazo ? " · " + k.dataBr(p0.prazo) : ""), (t0 ? t0.titulo : (p0.proximo_marco || "definir o próximo passo")) + " · " + p0.nome, [
        t0 ? botao(k, "✓ feito", "bm-btn--primario", function () { falha(k, function () { return concluiTarefa(k, t0, true); }); }) : null,
        k.el("a", { class: "bm-btn bm-btn--ghost", href: "#/bm/projetos/" + p0.id, text: "abrir" })
      ]));
    }

    var temFiltro = tela.projBusca || tela.projTipo !== "todos" || tela.projSoFoco;
    var topo = k.el("div", { class: "emb-m-filtros" }, [
      pills(k, [["quadro", "Quadro"], ["clientes", "Clientes"], ["tudo", "Tudo"], ["arquivados", "Concluídos"]], tela.projAba, function (v) { tela.projAba = v; k.pintar(); }, "ver projetos"),
      botao(k, temFiltro ? "filtrar ·" : "filtrar", "bm-btn--sm bm-btn--ghost", function () { tela.projFiltroAberto = !tela.projFiltroAberto; k.pintar(); }, { "aria-expanded": String(tela.projFiltroAberto) })
    ]);
    blocos.push(topo);
    if (tela.projFiltroAberto) {
      var busca = k.el("input", { class: "bm-input", type: "search", value: tela.projBusca, placeholder: "buscar…", "aria-label": "buscar projeto ou cliente" });
      busca.addEventListener("change", function () { tela.projBusca = busca.value; k.pintar(); });
      var selTipo = k.selectDe([["todos", "tipo: todos"]].concat(Object.keys(k.LABEL_TIPO_PROJ).map(function (t) { return [t, k.LABEL_TIPO_PROJ[t]]; })), tela.projTipo);
      selTipo.setAttribute("aria-label", "tipo");
      selTipo.addEventListener("change", function () { tela.projTipo = selTipo.value; k.pintar(); });
      var foco = botao(k, "✦ só foco", "bm-btn--sm" + (tela.projSoFoco ? " bm-btn--primario" : " bm-btn--ghost"), function () { tela.projSoFoco = !tela.projSoFoco; k.pintar(); }, { "aria-pressed": String(tela.projSoFoco), title: "só projetos marcados como foco no detalhe" });
      blocos.push(k.el("div", { class: "emb-m-filtros__dir" }, [busca, selTipo, foco]));
    }
    var q = k.sem(tela.projBusca);
    function passa(p) {
      if (tela.projTipo !== "todos" && p.tipo !== tela.projTipo) return false;
      if (tela.projSoFoco && !extras(k, p.id).foco) return false;
      var cli = p.cliente_id ? cm[p.cliente_id] : null;
      return !q || k.sem(p.nome + " " + (p.proximo_marco || "") + " " + (cli ? cli.nome : "")).indexOf(q) >= 0;
    }

    if (tela.projAba === "clientes") {
      var clis = (k.estado.clientes || []).filter(function (c) { return !q || k.sem(c.nome + " " + (c.contato || "") + " " + (c.instagram || "")).indexOf(q) >= 0; });
      if (!clis.length) { blocos.push(vazio(k, "Nenhuma conta ainda.", botao(k, "+ cliente", "bm-btn--primario", function () { k.modalNovoCliente(); }))); return blocos; }
      blocos.push(k.el("div", { class: "emb-m-dems" }, clis.map(function (c) {
        var n = projs.filter(function (p) { return p.cliente_id === c.id && p.status !== "concluido"; }).length;
        return k.el("div", { class: "emb-m-dem emb-t-cli" }, [
          k.el("span", { class: "emb-t-cli__ini", "aria-hidden": "true", text: (c.nome || "?").slice(0, 1).toUpperCase() }),
          k.el("div", { class: "emb-m-dem__corpo" }, [
            k.el("strong", { text: c.nome }),
            k.el("span", { class: "bm-mono bm-muted", text: [c.contato, c.instagram, n ? n + (n === 1 ? " projeto andando" : " projetos andando") : ""].filter(Boolean).join(" · ") })
          ]),
          k.el("div", { class: "emb-m-dem__acoes" }, [k.el("a", { class: "bm-btn bm-btn--sm bm-btn--primario", href: "#/c/" + c.id, text: "abrir portal →" })])
        ]);
      })));
      return blocos;
    }

    if (tela.projAba === "tudo" || tela.projAba === "arquivados") {
      var lista = projs.filter(function (p) { return (tela.projAba === "arquivados" ? p.status === "concluido" : true) && passa(p); });
      if (!lista.length) { blocos.push(vazio(k, tela.projAba === "arquivados" ? "Nada concluído ainda." : "Nenhum projeto nesse recorte.")); return blocos; }
      blocos.push(k.el("div", { class: "emb-m-dems" }, lista.map(function (p) {
        var cli = p.cliente_id ? cm[p.cliente_id] : null;
        return k.el("div", { class: "emb-m-dem" }, [
          chk(k, "concluir projeto: " + p.nome, p.status === "concluido", function (on) { falha(k, function () { return moveProj(k, p, on ? "concluido" : "ativo"); }); }),
          k.el("div", { class: "emb-m-dem__corpo" }, [
            k.el("a", { class: "emb-m-dem__tit emb-m-link", href: "#/bm/projetos/" + p.id, text: p.nome }),
            k.el("div", { class: "bm-item__meta" }, [
              k.el("span", { class: "bm-tag", text: k.LABEL_STATUS_PROJ[p.status] || p.status }),
              cli ? k.el("span", { class: "bm-tag", text: cli.nome }) : null,
              k.el("span", { class: "bm-tag", text: pctProj(k, p) + "%" })
            ].filter(Boolean))
          ]),
          k.el("div", { class: "emb-m-dem__acoes" }, [botao(k, "editar", "bm-btn--sm bm-btn--ghost", function () { k.modalProjeto(p); })])
        ]);
      })));
      return blocos;
    }

    // quadro
    if (!projs.length) { blocos.push(vazio(k, "Nenhum projeto ainda. Começa por um processo pronto: já vem com as tarefas.", botao(k, "+ novo com processo pronto", "bm-btn--primario", function () { modalPresets(k); }))); return blocos; }
    blocos.push(k.el("p", { class: "emb-m-dica", text: ehCelular() ? "usa o ⋯ do cartão pra mudar a coluna." : "arrasta o cartão pra mudar a coluna." }));
    blocos.push(k.el("div", { class: "emb-t-quadro" }, COLS_PROJ.map(function (c) {
      var itens = projs.filter(function (p) { return p.status === c[0] && passa(p); }).sort(function (a, b) { return (extras(k, b.id).foco ? 1 : 0) - (extras(k, a.id).foco ? 1 : 0); });
      var LIM = 5, aberta = tela.projColAberta === c[0], vis = aberta ? itens : itens.slice(0, LIM);
      var mais = itens.length > LIM ? botao(k, aberta ? "ver menos" : "ver mais " + (itens.length - LIM), "bm-btn--sm bm-btn--ghost", function () { tela.projColAberta = aberta ? null : c[0]; k.pintar(); }) : null;
      var col = k.el("section", { class: "emb-t-col", "aria-label": c[1] }, [
        k.el("h2", { class: "emb-t-col__tit", text: c[1] })
      ].concat(itens.length ? vis.map(function (p) { return cartaoProj(k, p, cm); }) : [k.el("p", { class: "bm-faint bm-mono emb-t-col__vazio", text: ehCelular() ? "vazio" : "solta aqui" })]).concat(mais ? [mais] : []));
      return soltavel(k, col, function (id) {
        var p = projs.filter(function (x) { return x.id === id; })[0];
        if (p) falha(k, function () { return moveProj(k, p, c[0]); });
      });
    })));
    return blocos;
  }

  function acordeao(k, p, chave, titulo, placeholder, comCheck) {
    var ex = extras(k, p.id), itens = ex[chave] || [];
    function salva(novos) { var patch = {}; patch[chave] = novos; gravaExtras(k, p.id, patch); k.pintar(); }
    return k.el("details", { class: "emb-t-acc", open: itens.length ? "" : null }, [
      k.el("summary", {}, [k.el("span", { text: titulo }), itens.length ? k.el("span", { class: "bm-mono bm-faint", text: String(itens.length) }) : null]),
      k.el("div", { class: "emb-t-acc__corpo" }, itens.map(function (it) {
        return k.el("div", { class: "emb-t-tarefa" + (it.ok ? " is-feita" : "") }, [
          comCheck ? chk(k, "marcar: " + it.t, it.ok, function (on) { salva(itens.map(function (x) { return x.id === it.id ? Object.assign({}, x, { ok: on }) : x; })); }) : null,
          k.el("span", { text: it.t }),
          botao(k, "×", "bm-btn--sm bm-btn--ghost emb-t-x", function () { salva(itens.filter(function (x) { return x.id !== it.id; })); }, { "aria-label": "tirar: " + it.t })
        ]);
      }).concat([addInline(k, placeholder, titulo + ": adicionar", function (t) { salva(itens.concat([{ id: uid(), t: t, ok: false }])); })]))
    ]);
  }

  function detalheProjeto(k, p) {
    var cli = p.cliente_id ? (k.estado.clientes || []).filter(function (c) { return c.id === p.cliente_id; })[0] : null;
    var ex = extras(k, p.id), ts = tarefasDo(k, p), pct = pctProj(k, p);
    var abertas = ts.filter(function (d) { return d.status !== "feita"; }), feitas = ts.filter(function (d) { return d.status === "feita"; });
    var blocos = [k.el("a", { class: "emb-m-link emb-t-volta", href: "#/bm/projetos", text: "← projetos" })];

    var capas = k.el("div", { class: "emb-t-capas", role: "group", "aria-label": "cor da capa" }, CAPAS.map(function (c) {
      var b = k.el("button", { type: "button", class: "emb-t-capas__bt" + (ex.capa === c ? " is-on" : ""), style: "background:" + c, "aria-label": "capa " + c, "aria-pressed": String(ex.capa === c) });
      b.addEventListener("click", function () { gravaExtras(k, p.id, { capa: c }); k.pintar(); });
      return b;
    }));
    var frase = k.el("input", { class: "emb-t-banner__frase", value: ex.frase, placeholder: "uma frase sobre por que esse projeto existe", "aria-label": "frase da capa" });
    frase.addEventListener("change", function () { gravaExtras(k, p.id, { frase: frase.value.trim() }); });
    var selSt = k.selectDe(Object.keys(k.LABEL_STATUS_PROJ).map(function (s) { return [s, k.LABEL_STATUS_PROJ[s]]; }), p.status);
    selSt.setAttribute("aria-label", "status");
    selSt.addEventListener("change", function () { falha(k, function () { return moveProj(k, p, selSt.value); }); });
    var selFase = k.selectDe(Object.keys(k.LABEL_FASE).map(function (s) { return [s, "etapa: " + k.LABEL_FASE[s]]; }), p.fase);
    selFase.setAttribute("aria-label", "etapa");
    selFase.addEventListener("change", function () { falha(k, async function () { await k.BM.salvarProjeto(Object.assign({}, p, { fase: selFase.value })); await k.recarregar(""); }); });
    var btFoco = botao(k, ex.foco ? "✦ em foco" : "✦ pôr em foco", "bm-btn--sm" + (ex.foco ? " bm-btn--primario" : " bm-btn--ghost"), function () { gravaExtras(k, p.id, { foco: !ex.foco }); k.pintar(); }, { "aria-pressed": String(ex.foco) });

    blocos.push(k.el("header", { class: "emb-t-banner", style: "--capa:" + (ex.capa || "#0A0A0A") }, [
      k.el("div", { class: "emb-t-banner__txt" }, [
        k.el("span", { class: "bm-mono", text: (cli ? cli.nome : k.LABEL_TIPO_PROJ[p.tipo] || "projeto") + " · " + pct + "%" }),
        k.el("h1", { class: "bm-h1", tabindex: "-1", text: p.nome }),
        frase
      ]),
      capas
    ]));
    blocos.push(k.el("div", { class: "emb-t-meta" }, [
      selSt, selFase, btFoco,
      p.horas_semana ? k.el("span", { class: "bm-tag", text: p.horas_semana + "h/sem" }) : null,
      Number(p.valor_contrato) > 0 ? k.el("span", { class: "bm-tag", text: k.brl(p.valor_contrato) + (p.modelo_cobranca === "recorrente" ? "/mês" : "") }) : null,
      p.prazo ? k.el("span", { class: "bm-tag", text: "marco " + k.dataBr(p.prazo) }) : null
    ].filter(Boolean)));
    blocos.push(barra(k, pct, "andamento"));

    var t0 = abertas[0];
    blocos.push(proxima(k, "próxima ação", t0 ? t0.titulo : (p.proximo_marco ? "quebrar “" + p.proximo_marco + "” numa tarefa" : "escrever a primeira tarefa"), t0 ? [
      botao(k, "✓ feito", "bm-btn--primario", function () { falha(k, function () { return concluiTarefa(k, t0, true); }); })
    ] : []));

    blocos.push(pills(k, [["principal", "Principal"], ["timeline", "Linha do tempo"]], tela.projDetAba, function (v) { tela.projDetAba = v; k.pintar(); }, "ver projeto"));

    if (tela.projDetAba === "timeline") {
      var ev = ts.slice().sort(function (a, b) { return String(a.prazo || a.aberto_em || "").localeCompare(String(b.prazo || b.aberto_em || "")); });
      if (p.prazo) ev.push({ marco: true, titulo: p.proximo_marco || "marco", prazo: p.prazo });
      blocos.push(ev.length ? k.el("ol", { class: "emb-t-timeline" }, ev.map(function (d) {
        return k.el("li", { class: (d.marco ? "is-marco" : "") + (d.status === "feita" ? " is-feita" : "") }, [
          k.el("span", { class: "bm-mono bm-muted", text: d.prazo ? k.dataBr(d.prazo) : d.aberto_em ? "aberta " + k.dataBr(d.aberto_em) : "sem data" }),
          k.el("span", { text: (d.marco ? "◆ " : d.status === "feita" ? "✓ " : "") + d.titulo })
        ]);
      })) : vazio(k, "Sem tarefas ainda."));
    } else {
      var listaT = k.el("div", { class: "emb-m-dems" }, abertas.map(function (d) {
        var tit = k.el("button", { type: "button", class: "emb-m-dem__tit emb-m-link", text: d.titulo });
        tit.addEventListener("click", function () { k.modalDemanda(d); });
        return k.el("div", { class: "emb-m-dem" }, [
          chk(k, "concluir: " + d.titulo, false, function (on) { falha(k, function () { return concluiTarefa(k, d, on); }); }),
          k.el("div", { class: "emb-m-dem__corpo" }, [tit, d.prazo ? k.el("span", { class: "bm-mono bm-muted", text: "prazo " + k.dataBr(d.prazo) }) : null]),
          k.el("div", {})
        ]);
      }));
      blocos.push(painel(k, "Tarefas", feitas.length ? k.el("span", { class: "bm-mono bm-faint", text: feitas.length + " feitas" }) : null, [
        listaT,
        addInline(k, "nova tarefa, começa com um verbo…", "nova tarefa", function (t) { falha(k, function () { return novaTarefa(k, p, t); }); })
      ]));
      if (p.escopo_dentro || p.escopo_fora) {
        blocos.push(k.el("div", { class: "emb-grid-2 emb-t-escopo" }, [
          painel(k, "Dentro do escopo", null, [k.el("p", { class: "bm-muted", style: "margin:0;white-space:pre-wrap;", text: p.escopo_dentro || "—" })]),
          painel(k, "Fora do escopo", null, [k.el("p", { class: "bm-muted", style: "margin:0;white-space:pre-wrap;", text: p.escopo_fora || "—" })])
        ]));
      }
      blocos.push(k.el("div", { class: "emb-t-accs" }, [
        acordeao(k, p, "objetivos", "Objetivos vinculados", "um objetivo…", true),
        acordeao(k, p, "krs", "Resultados-chave", "um resultado medível…", true),
        acordeao(k, p, "ideias", "Ideias", "uma ideia…", false),
        acordeao(k, p, "pesquisas", "Pesquisas e observações", "o que você viu…", false)
      ]));
    }

    blocos.push(k.el("div", { class: "emb-t-rodape" }, [
      botao(k, "editar projeto", "bm-btn--ghost", function () { k.modalProjeto(p); }),
      cli ? k.el("a", { class: "bm-btn bm-btn--ghost", href: "#/c/" + cli.id, text: "portal do cliente →" }) : null,
      p.studio_slug ? k.el("a", { class: "bm-btn bm-btn--ghost", href: "#/bm/conteudo", text: "abrir no Studio →" }) : null,
      p.notion_url ? k.el("a", { class: "bm-btn bm-btn--ghost", href: p.notion_url, target: "_blank", rel: "noopener noreferrer", text: "Notion ↗" }) : null,
      botao(k, "excluir", "bm-btn--ghost emb-t-perigo", function () {
        if (!window.confirm("Excluir o projeto “" + p.nome + "”? As tarefas ficam.")) return;
        falha(k, async function () {
          await k.BM.excluirProjeto(p.id);
          var todos = Object.assign({}, ws(k).projectExtras || {}); delete todos[p.id]; grava(k, { projectExtras: todos });
          location.hash = "#/bm/projetos";
          await k.recarregar("Projeto excluído.");
        });
      })
    ].filter(Boolean)));
    return blocos;
  }

  /* ============================================================ Comercial & cobranças */
  function statusCob(k, cb) { return k.BM.statusEfetivoCobranca(cb); }
  function nomeCob(k, cb, cm) { var c = cb.cliente_id ? cm[cb.cliente_id] : null; return (c && c.nome) || cb.cliente_nome || "cliente"; }
  async function marcaPago(k, cb, on) {
    await k.BM.atualizarCobrancaParcial(cb.id, on ? { status: "pago", pago_em: k.BM.hojeIso() } : { status: "a_vencer", pago_em: null });
    await k.recarregar("");
    if (on) toast(k, "Recebido: " + k.brl(cb.valor) + ".", [["desfazer", function () { falha(k, function () { return marcaPago(k, cb, false); }); }]]);
  }
  async function moveNeg(k, n, etapa, semToast) {
    if (n.etapa === etapa) return;
    var antes = n.etapa;
    await k.BM.salvarNegocio(Object.assign({}, n, { etapa: etapa }));
    await k.recarregar("");
    if (!semToast) toast(k, n.nome + " foi pra " + String(k.LABEL_ETAPA[etapa] || etapa).toLowerCase() + ".", [["desfazer", function () { falha(k, function () { return moveNeg(k, Object.assign({}, n, { etapa: etapa }), antes, true); }); }]]);
  }
  var convertendo = {};
  function projDoNeg(k, n) {
    var id = (ws(k).negProj || {})[n.id];
    if (id && (k.estado.projetos || []).some(function (p) { return p.id === id; })) return id;
    var cb = (k.estado.cobrancas || []).filter(function (c) { return c.negocio_id === n.id && c.projeto_id; })[0];
    return cb ? cb.projeto_id : null;
  }
  async function converte(k, n) {
    if (convertendo[n.id] || projDoNeg(k, n)) return;
    convertendo[n.id] = true;
    try {
      var antes = {}; (k.estado.projetos || []).forEach(function (p) { antes[p.id] = 1; });
      await k.converterNegocio(n);
      var novo = (k.estado.projetos || []).filter(function (p) { return !antes[p.id] && p.nome === n.nome; })[0];
      if (novo) { var mp = Object.assign({}, ws(k).negProj || {}); mp[n.id] = novo.id; grava(k, { negProj: mp }); k.pintar(); }
    } finally { convertendo[n.id] = false; }
  }

  function viewComercial(k) {
    var cm = {}; (k.estado.clientes || []).forEach(function (c) { cm[c.id] = c; });
    if (!tela.comAba) tela.comAba = k.sub === "cobrancas" ? "cobrancas" : "pipeline";
    if (k.sub === "cobrancas") tela.comAba = "cobrancas";
    var blocos = [cabeca(k, "conversas, contratos e o que entra", "Comercial & cobranças", [
      botao(k, "+ oportunidade", tela.comAba === "pipeline" ? "bm-btn--primario" : "bm-btn--ghost", function () { k.modalNegocio(null); }),
      botao(k, "+ cobrança", tela.comAba === "cobrancas" ? "bm-btn--primario" : "bm-btn--ghost", function () { k.modalCobranca(null); })
    ])];
    var h = k.BM.hojeIso();
    var cobs = k.estado.cobrancas || [], negs = k.estado.negocios || [];

    // uma próxima ação: cobrança vencida mais antiga, senão follow-up do dia, senão a que vence primeiro
    var venc = cobs.filter(function (cb) { return statusCob(k, cb) === "atrasado"; }).sort(function (a, b) { return String(a.vencimento).localeCompare(String(b.vencimento)); })[0];
    var fu = negs.filter(function (n) { return n.followup_em && n.followup_em <= h && ["fechado", "perdido", "pausado"].indexOf(n.etapa) < 0; })[0];
    if (venc) {
      var nm = nomeCob(k, venc, cm);
      blocos.push(proxima(k, "venceu " + k.dataBr(venc.vencimento), "lembrar " + nm + " · " + venc.descricao + " · " + k.brl(venc.valor), [
        botao(k, "recado WhatsApp", "bm-btn--primario", function () { k.modalRecado("Recado · " + nm, k.BM.gerarRecadoCobranca(venc, nm)); }),
        botao(k, "✓ já pagou", "bm-btn--ghost", function () { falha(k, function () { return marcaPago(k, venc, true); }); })
      ]));
    } else if (fu) {
      blocos.push(proxima(k, "follow-up de hoje", (fu.proximo_passo || "retomar a conversa") + " · " + fu.nome, [
        botao(k, "recado WhatsApp", "bm-btn--primario", function () { k.modalRecado("Follow-up · " + fu.nome, k.BM.gerarRecadoFollowup(fu)); })
      ]));
    } else {
      blocos.push(proxima(k, "agora", "nada pedindo você aqui.", []));
    }

    blocos.push(pills(k, [["pipeline", "Pipeline"], ["cobrancas", "Cobranças"]], tela.comAba, function (v) {
      tela.comAba = v; location.hash = v === "cobrancas" ? "#/bm/comercial/cobrancas" : "#/bm/comercial";
    }, "ver comercial"));

    if (tela.comAba === "cobrancas") {
      var temF = !!tela.cobMes;
      blocos.push(k.el("div", { class: "emb-m-filtros" }, [
        pills(k, [["abertas", "Em aberto"], ["pagas", "Recebidas"], ["todas", "Todas"]], tela.cobVer, function (v) { tela.cobVer = v; k.pintar(); }, "situação"),
        botao(k, temF ? "filtrar ·" : "filtrar", "bm-btn--sm bm-btn--ghost", function () { tela.comFiltroAberto = !tela.comFiltroAberto; k.pintar(); }, { "aria-expanded": String(tela.comFiltroAberto) })
      ]));
      if (tela.comFiltroAberto) {
        var inMes = seletorMes(k, tela.cobMes || k.BM.hojeIso().slice(0, 7), function (v) { tela.cobMes = v; k.pintar(); });
        blocos.push(k.el("div", { class: "emb-m-filtros__dir" }, [inMes, tela.cobMes ? botao(k, "todos os meses", "bm-btn--sm bm-btn--ghost", function () { tela.cobMes = ""; k.pintar(); }) : null].filter(Boolean)));
      }
      var lista = cobs.filter(function (cb) {
        var st = statusCob(k, cb);
        if (st === "cancelado" && tela.cobVer !== "todas") return false;
        if (tela.cobVer === "abertas" && st === "pago") return false;
        if (tela.cobVer === "pagas" && st !== "pago") return false;
        if (tela.cobMes && String(cb.vencimento || "").slice(0, 7) !== tela.cobMes && String(cb.pago_em || "").slice(0, 7) !== tela.cobMes) return false;
        return true;
      });
      if (!lista.length) { blocos.push(vazio(k, tela.cobVer === "abertas" ? "Nada em aberto." : "Nada nesse recorte.")); return blocos; }
      var tot = lista.reduce(function (a, cb) { return a + (Number(cb.valor) || 0); }, 0);
      blocos.push(k.el("p", { class: "emb-m-dica", text: (tela.cobVer === "pagas" ? "recebido: " : tela.cobVer === "abertas" ? "pra entrar: " : "total: ") + k.brl(tot) }));
      blocos.push(k.el("div", { class: "emb-m-dems" }, lista.map(function (cb) {
        var st = statusCob(k, cb), nm = nomeCob(k, cb, cm), pago = st === "pago";
        return k.el("div", { class: "emb-m-dem" + (pago ? " is-feita" : "") }, [
          chk(k, pago ? "desfazer recebido: " + cb.descricao : "marcar recebido: " + cb.descricao, pago, function (on) { falha(k, function () { return marcaPago(k, cb, on); }); }),
          k.el("div", { class: "emb-m-dem__corpo" }, [
            k.el("span", { class: "emb-m-dem__tit", text: nm + " · " + cb.descricao }),
            k.el("div", { class: "bm-item__meta" }, [
              k.el("span", { class: "bm-tag", text: k.brl(cb.valor) }),
              k.el("span", { class: "bm-tag" + (st === "atrasado" ? " bm-tag--aviso" : ""), text: pago ? "recebido " + k.dataBr(cb.pago_em) : (st === "atrasado" ? "venceu " : "vence ") + k.dataBr(cb.vencimento) }),
              k.el("span", { class: "bm-mono bm-faint", text: (cb.forma || "pix") })
            ])
          ]),
          k.el("div", { class: "emb-m-dem__acoes" }, [
            !pago ? botao(k, "recado", "bm-btn--sm bm-btn--ghost", function () { k.modalRecado("Recado · " + nm, k.BM.gerarRecadoCobranca(cb, nm)); }, { "aria-label": "recado WhatsApp: " + cb.descricao }) : null,
            menu(k, cb.descricao, [
              botao(k, "editar", "bm-btn--sm bm-btn--ghost", function () { k.modalCobranca(cb); }),
              botao(k, "excluir", "bm-btn--sm bm-btn--ghost", function () {
                if (!window.confirm("Excluir esta cobrança?")) return;
                falha(k, async function () { await k.BM.excluirCobranca(cb.id); await k.recarregar("Cobrança excluída."); });
              })
            ])
          ].filter(Boolean))
        ]);
      })));
      return blocos;
    }

    // pipeline com arrastar
    if (!negs.length) { blocos.push(vazio(k, "Nenhuma conversa no pipeline.", botao(k, "+ oportunidade", "bm-btn--primario", function () { k.modalNegocio(null); }))); return blocos; }
    blocos.push(k.el("p", { class: "emb-m-dica", text: "arrasta entre colunas ou usa “→” pra avançar." }));
    blocos.push(k.el("div", { class: "emb-t-quadro emb-t-quadro--5" }, k.ORDEM_ETAPAS.map(function (et) {
      var itens = negs.filter(function (n) { return n.etapa === et; });
      var col = k.el("section", { class: "emb-t-col", "aria-label": k.LABEL_ETAPA[et] }, [
        k.el("h2", { class: "emb-t-col__tit", text: k.LABEL_ETAPA[et] })
      ].concat(itens.length ? itens.map(function (n) {
        var idx = k.ORDEM_ETAPAS.indexOf(n.etapa), prox = k.ORDEM_ETAPAS[idx + 1];
        var jaProj = n.etapa === "fechado" ? projDoNeg(k, n) : null;
        var principal = jaProj
          ? k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/projetos/" + jaProj, text: "abrir projeto →" })
          : n.etapa === "fechado"
          ? (function () { var b = botao(k, convertendo[n.id] ? "criando…" : "virar projeto + cobrança", "bm-btn--sm bm-btn--ghost", function () { if (convertendo[n.id]) return; b.disabled = true; b.textContent = "criando…"; falha(k, function () { return converte(k, n); }); }); if (convertendo[n.id]) b.disabled = true; return b; })()
          : botao(k, "→ " + k.LABEL_ETAPA[prox], "bm-btn--sm bm-btn--ghost", function () { falha(k, function () { return moveNeg(k, n, prox); }); }, { "aria-label": "avançar " + n.nome + " pra " + k.LABEL_ETAPA[prox] });
        var card = k.el("article", { class: "emb-t-card emb-t-card--neg", draggable: "true" }, [
          k.el("div", { class: "emb-t-card__corpo" }, [
            k.el("div", { class: "emb-t-card__topo" }, [
              k.el("strong", { class: "emb-t-card__tit", text: n.nome }),
              menu(k, n.nome, [
                n.etapa !== "fechado" ? botao(k, "recado de follow-up", "bm-btn--sm bm-btn--ghost", function () { k.modalRecado("Follow-up · " + n.nome, k.BM.gerarRecadoFollowup(n)); }) : null,
                botao(k, "editar", "bm-btn--sm bm-btn--ghost", function () { k.modalNegocio(n); }),
                botao(k, "pausar", "bm-btn--sm bm-btn--ghost", function () { falha(k, function () { return moveNeg(k, n, "pausado"); }); }),
                botao(k, "não rolou", "bm-btn--sm bm-btn--ghost", function () { falha(k, function () { return moveNeg(k, n, "perdido"); }); }),
                botao(k, "excluir", "bm-btn--sm bm-btn--ghost", function () {
                  if (!window.confirm("Excluir “" + n.nome + "” do pipeline?")) return;
                  falha(k, async function () { await k.BM.excluirNegocio(n.id); await k.recarregar("Oportunidade excluída."); });
                })
              ])
            ]),
            k.el("span", { class: "bm-mono bm-muted emb-t-card__meta", text: [k.LABEL_EMBALAGEM[n.embalagem] || n.embalagem,
              Number(n.valor_setup) > 0 ? k.brl(n.valor_setup) : "", Number(n.valor_mensal) > 0 ? k.brl(n.valor_mensal) + "/m" : "",
              n.followup_em ? "f/u " + k.dataBr(n.followup_em) : ""].filter(Boolean).join(" · ") }),
            n.proximo_passo ? k.el("p", { class: "emb-t-card__marco", text: "→ " + n.proximo_passo }) : null,
            principal
          ])
        ]);
        card.addEventListener("dragstart", function (ev) { ev.dataTransfer.setData("text/plain", n.id); card.classList.add("is-arrastando"); });
        card.addEventListener("dragend", function () { card.classList.remove("is-arrastando"); });
        return card;
      }) : [k.el("p", { class: "bm-faint bm-mono emb-t-col__vazio", text: "solta aqui" })]));
      return soltavel(k, col, function (id) {
        var n = negs.filter(function (x) { return x.id === id; })[0];
        if (n) falha(k, function () { return moveNeg(k, n, et); });
      });
    })));
    var arq = negs.filter(function (n) { return n.etapa === "pausado" || n.etapa === "perdido"; });
    if (arq.length) {
      blocos.push(k.el("details", { class: "emb-t-acc" }, [
        k.el("summary", {}, [k.el("span", { text: "pausados e encerrados" })]),
        k.el("div", { class: "emb-t-acc__corpo" }, arq.map(function (n) {
          return k.el("div", { class: "emb-t-tarefa" }, [
            k.el("span", { text: n.nome + " · " + k.LABEL_ETAPA[n.etapa] }),
            botao(k, "reabrir", "bm-btn--sm bm-btn--ghost", function () { falha(k, function () { return moveNeg(k, n, "conversa"); }); }),
            botao(k, "editar", "bm-btn--sm bm-btn--ghost", function () { k.modalNegocio(n); })
          ]);
        }))
      ]));
    }
    return blocos;
  }

  /* ============================================================ Caixa & métricas */
  function nomeMes(k, ym) { var p = String(ym).split("-"); return U.MESES[(+p[1] || 1) - 1] + " " + p[0]; }
  function viewCaixa(k) {
    var mes = k.caixaMes(), m = k.BM.calcularMetricas(k.estado, mes), cfg = k.estado.config || {};
    var inMes = seletorMes(k, mes, function (v) { if (v) { k.caixaMes(v); k.pintar(); } });
    var blocos = [cabeca(k, "caixa PJ da Cuida · separado do orçamento pessoal", "Caixa & métricas", [inMes, botao(k, "+ custo", "bm-btn--ghost", function () { k.modalCusto(null); })])];

    var frase = m.aReceberMes > 0 ? "ainda vem " + k.brl(m.aReceberMes) + " em " + nomeMes(k, mes).toLowerCase() + (m.recebidoMes > 0 ? ". já entrou " + k.brl(m.recebidoMes) + "." : ".") : "em " + nomeMes(k, mes).toLowerCase() + " entrou " + k.brl(m.recebidoMes) + ".";
    blocos.push(proxima(k, "o mês numa frase", frase, m.atrasadoTotal > 0 ? [k.el("a", { class: "bm-btn bm-btn--primario", href: "#/bm/comercial/cobrancas", text: "lembrar quem atrasou →" })] : []));

    function card(rot, val, sit) {
      return k.el("div", { class: "emb-t-met" }, [
        k.el("span", { class: "bm-mono bm-muted", text: rot }),
        k.el("strong", { class: "emb-t-met__val", text: val }),
        k.el("span", { class: "emb-t-met__sit", text: sit })
      ]);
    }
    blocos.push(k.el("div", { class: "emb-t-mets" }, [
      card("a receber", k.brl(m.aReceberMes), m.atrasadoTotal > 0 ? "parte já venceu. um recado resolve." : "tudo dentro do prazo."),
      card("recebido", k.brl(m.recebidoMes), m.recebidoMes > m.custosMes ? "já cobre os custos do mês." : "custos do mês: " + k.brl(m.custosMes) + "."),
      card("custos fixos", k.brl(m.custosMes), (k.estado.custos || []).length ? "ferramentas, IA, infra, contabilidade." : "cadastra os custos pra ver o saldo real."),
      card("saldo do mês", k.brl(m.saldoMes), m.saldoMes >= 0 ? "sobra depois dos custos." : "mês apertado. olha o pipeline."),
      card("semana", m.horasTotal + "h de " + m.teto + "h", m.horasTotal > m.teto ? "semana cheia. vale adiar algo." : "dentro do teto.")
    ]));

    var pctCiclo = m.metaCiclo ? (m.recebidoTotal / m.metaCiclo) * 100 : 0, pctSitio = m.metaSitio ? (m.reservaSitioTotal / m.metaSitio) * 100 : 0;
    blocos.push(painel(k, "Metas", null, [
      k.el("div", { class: "emb-t-meta-linha" }, [k.el("span", { text: "meta do ciclo" }), k.el("span", { class: "bm-mono bm-muted", text: k.brl(m.recebidoTotal) + " de " + k.brl(m.metaCiclo) })]),
      barra(k, pctCiclo, "meta do ciclo"),
      k.el("div", { class: "emb-t-meta-linha" }, [k.el("span", { text: "reserva do sítio" }), k.el("span", { class: "bm-mono bm-muted", text: k.brl(m.reservaSitioTotal) + " de " + k.brl(m.metaSitio) + " · " + m.pctSitio + "% de cada recebimento" })]),
      barra(k, pctSitio, "reserva do sítio")
    ]));

    var custos = k.estado.custos || [];
    blocos.push(painel(k, "Custos operacionais", k.el("span", { class: "bm-mono bm-muted", text: k.brl(m.custosMes) + "/mês" }), [
      custos.length ? k.el("div", { class: "emb-m-dems" }, custos.map(function (c) {
        return k.el("div", { class: "emb-m-dem emb-t-custo" }, [
          k.el("div", { class: "emb-m-dem__corpo" }, [
            k.el("span", { class: "emb-m-dem__tit", text: c.nome }),
            k.el("span", { class: "bm-mono bm-muted", text: (k.LABEL_CAT_CUSTO[c.categoria] || c.categoria) + (c.recorrente ? " · mensal" : " · avulso") })
          ]),
          k.el("strong", { class: "bm-mono", text: k.brl(c.valor_mensal) }),
          menu(k, c.nome, [
            botao(k, "editar", "bm-btn--sm bm-btn--ghost", function () { k.modalCusto(c); }),
            botao(k, "excluir", "bm-btn--sm bm-btn--ghost", function () {
              if (!window.confirm("Excluir o custo “" + c.nome + "”?")) return;
              falha(k, async function () { await k.BM.excluirCusto(c.id); await k.recarregar("Custo removido."); });
            })
          ])
        ]);
      })) : k.el("p", { class: "bm-muted", style: "margin:0;", text: "Nenhum custo ainda. Claude, Supabase, domínio, contadora…" }),
      botao(k, "+ custo", "bm-btn--sm bm-btn--ghost", function () { k.modalCusto(null); })
    ]));

    // metas & teto: recolhido
    function num(rot, v, step) { var i = k.el("input", { class: "bm-input", type: "number", step: step || "1000", value: String(v) }); return [k.campo(rot, i), i]; }
    var fC = num("meta do ciclo (R$)", cfg.meta_ciclo != null ? cfg.meta_ciclo : 150000), fS = num("meta do sítio (R$)", cfg.meta_sitio != null ? cfg.meta_sitio : 70000),
      fP = num("% pro sítio", cfg.pct_sitio != null ? cfg.pct_sitio : 15, "1"), fI = num("já guardado pro sítio (R$)", cfg.sitio_acumulado_inicial != null ? cfg.sitio_acumulado_inicial : 0, "100"),
      fT = num("teto (horas/semana)", cfg.teto_horas_semana != null ? cfg.teto_horas_semana : 25, "1");
    var inStudio = k.el("input", { class: "bm-input", value: k.studioHref() });
    blocos.push(k.el("details", { class: "emb-t-acc" }, [
      k.el("summary", {}, [k.el("span", { text: "ajustar metas e teto" })]),
      k.el("div", { class: "emb-t-acc__corpo" }, [
        k.el("div", { class: "bm-field-row" }, [fC[0], fS[0]]),
        k.el("div", { class: "bm-field-row" }, [fP[0], fI[0]]),
        k.el("div", { class: "bm-field-row" }, [fT[0], k.campo("endereço do Cuida Studio", inStudio)]),
        botao(k, "salvar", "bm-btn--primario", function () {
          falha(k, async function () {
            await k.BM.salvarConfig({ meta_ciclo: fC[1].value, meta_sitio: fS[1].value, pct_sitio: fP[1].value, sitio_acumulado_inicial: fI[1].value, teto_horas_semana: fT[1].value, studio_url: inStudio.value });
            await k.recarregar("Metas e teto salvos.");
          });
        })
      ])
    ]));
    var md = k.BM.gerarMarkdownFinanceiro(k.estado, mes);
    blocos.push(k.el("details", { class: "emb-t-acc" }, [
      k.el("summary", {}, [k.el("span", { text: "espelho pro Vault (visao-geral.md)" })]),
      k.el("div", { class: "emb-t-acc__corpo" }, [
        k.el("div", { class: "emb-m-acoes" }, [
          botao(k, "copiar markdown", "bm-btn--sm bm-btn--primario", function () { k.copiarTexto(md, "visao-geral.md copiado."); }),
          botao(k, "baixar .md", "bm-btn--sm bm-btn--ghost", function () { k.baixarTexto("visao-geral.md", md, "text/markdown;charset=utf-8"); }),
          botao(k, "baixar snapshot JSON", "bm-btn--sm bm-btn--ghost", function () { k.baixarTexto("cuida-business-snapshot-" + k.BM.hojeIso() + ".json", JSON.stringify(k.estado, null, 2), "application/json"); })
        ]),
        k.el("pre", { class: "bm-pre", text: md })
      ])
    ]));
    return blocos;
  }

  /* ============================================================ Conteúdo · Studio */
  var BLOCOS_CEREBRO = [
    {
      id: "mercado", tipo: "pilar", titulo: "1. Pesquisa de Mercado", x: 282, y: 26, legado: ["promessa"],
      perguntas: [
        "Quem são os 3 concorrentes diretos e por que perdem?",
        "Qual promessa de 1 linha separa a marca de templates genéricos?",
        "Qual prova concreta sustenta o preço atual?"
      ]
    },
    {
      id: "budget", tipo: "pilar", titulo: "2. Budget & Oferta", x: 522, y: 66, legado: [],
      perguntas: [
        "Qual o ticket atual e a meta mensal de clientes ou vendas?",
        "Como chega cliente hoje: orgânico, indicação ou mídia paga?",
        "Quanto tempo ou verba dá pra investir em aquisição por mês?"
      ]
    },
    {
      id: "funil", tipo: "pilar", titulo: "3. Processo & Funil", x: 282, y: 164, legado: [],
      perguntas: [
        "Qual o fluxo exato de descoberta até o pagamento (ex.: Reels → DM → Call)?",
        "Onde mais escapa gente hoje no funil?",
        "Qual é o próximo passo único (CTA) que cada peça puxa?"
      ]
    },
    {
      id: "pessoa", tipo: "pilar", titulo: "4. Pessoa & Voz", x: 522, y: 204, legado: ["publico", "voz"],
      perguntas: [
        "Quem é a pessoa exata, em que fase está e qual dor concreta tira o sono dela?",
        "Quais 3 palavras definem a voz da marca (e 1 jeito de falar que nunca usa)?",
        "Que frase o cliente real fala na call que vira gancho imediato?"
      ]
    },
    {
      id: "dados", tipo: "pilar", titulo: "5. Análise de Dados", x: 282, y: 302, legado: [],
      perguntas: [
        "Quais 3 métricas realmente mudam decisão (retenção, salvamentos, DMs)?",
        "Qual formato ou post mais trouxe cliente real nos últimos 60 dias?",
        "O que dá trabalho de produzir e não move o ponteiro?"
      ]
    },
    {
      id: "insumos", tipo: "bloco", titulo: "Insumos & Provas", x: 522, y: 342, legado: ["prova"],
      perguntas: [
        "Quais 3 casos reais, prints ou números comprovam a entrega?",
        "Que bastidor, erro real ou documento de processo vira conteúdo sem inventar pauta?",
        "Quais objeções reais aparecem antes do sim?"
      ]
    },
    {
      id: "angulos", tipo: "bloco", titulo: "Biblioteca de Ângulos", x: 282, y: 440, legado: [],
      perguntas: [
        "Quais 3 ângulos editoriais repetíveis funcionam pra marca (ex.: bastidor técnico real)?",
        "Qual tese contrária ao senso comum do nicho a marca defende?",
        "Que cena recorrente faz o público pensar “tá falando de mim”?"
      ]
    },
    {
      id: "anticliches", tipo: "bloco", titulo: "Anti-Clichês", x: 522, y: 468, legado: ["inimigo"],
      perguntas: [
        "Qual clichê ou crença do mercado a marca combate de frente?",
        "Quais palavras ou promessas estão proibidas no anti-slop?",
        "Que regra de tom ou visual não pode ser quebrada nunca?"
      ]
    }
  ];
  var VAGAS = /^(algo|coisas?|tudo|v[aá]rios?|pessoas|todo mundo|qualquer)\b|\b(etc|de alguma forma|meio que)\b/i;

  function carregaStudio(k) {
    if (tela.studioCarregando) return;
    var S = window.CUIDA_STUDIO_API;
    if (!S) { tela.studio = { modo: "indisponivel", clientes: [], projetos: [], estilos: [] }; return; }
    tela.studioCarregando = true;
    Promise.resolve().then(function () { return S.boot(); }).then(function (st) { tela.studio = st; })
      .catch(function () { tela.studio = { modo: "indisponivel", clientes: [], projetos: [], estilos: [] }; })
      .then(function () { tela.studioCarregando = false; if (/#\/bm\/conteudo/.test(location.hash)) k.pintar(); });
  }
  function recarregaStudio(k) { tela.studioCarregando = false; carregaStudio(k); }
  function cerebro(k, cid) {
    var b = (ws(k).brainByClient || {})[cid] || {};
    return { pilares: b.pilares || {}, pos: b.pos || {}, triagem: b.triagem || [] };
  }
  function gravaCerebro(k, cid, patch) {
    var todos = Object.assign({}, ws(k).brainByClient || {});
    todos[cid] = Object.assign({}, cerebro(k, cid), patch);
    grava(k, { brainByClient: todos });
  }
  function itensBloco(c, bl, cli) {
    var raw = c.pilares[bl.id];
    var itens = [];
    if (raw && Array.isArray(raw.itens)) {
      itens = raw.itens.slice();
    } else if (raw && raw.t) {
      itens = String(raw.t).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    } else if (bl.legado && bl.legado.length) {
      bl.legado.forEach(function (lg) {
        var old = c.pilares[lg];
        if (old && old.t) String(old.t).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (x) { itens.push(x); });
      });
    }
    if (bl.id === "anticliches" && cli) {
      var extras = [];
      if ((cli.regras || []).length) extras.push("Regras (" + cli.regras.length + "): " + cli.regras.slice(0, 2).join(" · "));
      if ((cli.palavras_banidas || []).length) extras.push("Banidas (" + cli.palavras_banidas.length + "): " + cli.palavras_banidas.slice(0, 4).join(", "));
      return { itens: itens, extras: extras };
    }
    return { itens: itens, extras: [] };
  }
  function pctBloco(c, bl, cli) {
    var d = itensBloco(c, bl, cli);
    var total = d.itens.length + d.extras.length;
    if (!total) return 0;
    if (total === 1) return 35;
    if (total === 2) return 70;
    return 100;
  }
  function resumoCerebro(k, cid, cli) {
    var c = cerebro(k, cid), somaPct = 0, completos = 0, parciais = 0, vazios = 0, porId = {};
    BLOCOS_CEREBRO.forEach(function (bl) {
      var p = pctBloco(c, bl, cli);
      porId[bl.id] = p;
      somaPct += p;
      if (p >= 80) completos++;
      else if (p > 0) parciais++;
      else vazios++;
    });
    return {
      pct: Math.round(somaPct / BLOCOS_CEREBRO.length),
      completos: completos,
      parciais: parciais,
      vazios: vazios,
      porId: porId
    };
  }
  function pctCerebro(k, cid, cli) { return resumoCerebro(k, cid, cli).pct; }
  EMB.pctCerebro = function (k, cid, cli) {
    var st = tela.studio;
    if (!cid && st && st.clientes && st.clientes[0]) { cid = st.clientes[0].id; cli = st.clientes[0]; }
    if (!cid) {
      var chaves = Object.keys(ws(k).brainByClient || {});
      cid = chaves[0] || null;
    }
    return cid ? pctCerebro(k, cid, cli) : 0;
  };
  function pecasPendentes(st) {
    var out = [];
    (st.projetos || []).forEach(function (p) { (p.pecas || []).forEach(function (pc) { if (pc.aprovacao !== "aprovado") out.push({ p: p, pc: pc }); }); });
    return out;
  }

  function viewConteudo(k) {
    var st = tela.studio;
    if (!st) carregaStudio(k);
    var online = st && st.modo === "worker-local";
    var badge = k.el("span", { class: "bm-tag" + (online ? " bm-tag--ok" : ""), title: online ? "worker local respondendo em " + st.workerUrl : "sem worker local: render vira prévia, zip sai do navegador", text: !st ? "conectando…" : online ? "worker local :4335" : "modo web" });

    var clis = (st && st.clientes) || [];
    if (!tela.conCli || !clis.some(function (c) { return c.id === tela.conCli; })) tela.conCli = clis[0] ? clis[0].id : null;
    var cli = clis.filter(function (c) { return c.id === tela.conCli; })[0];
    var pend = st ? pecasPendentes(st).filter(function (x) { return !cli || x.p.cliente_id === cli.id; }) : [];
    var pct = cli ? pctCerebro(k, cli.id, cli) : 0;
    if (!tela.conEtapa) tela.conEtapa = "cerebro";

    var selCli = clis.length ? k.selectDe(clis.map(function (c) { return [c.id, c.nome + (c.handle ? " · " + c.handle : "")]; }), tela.conCli || "") : null;
    if (selCli) {
      selCli.setAttribute("aria-label", "marca");
      selCli.addEventListener("change", function () { tela.conCli = selCli.value; tela.conScript = null; k.pintar(); });
    }
    var btNova = botao(k, "+ marca", "bm-btn--sm bm-btn--ghost", function () {
      pedeTexto(k, "Nova marca", "nome da marca", "", function (nome) {
        falha(k, async function () { var r = await window.CUIDA_STUDIO_API.criarCliente({ nome: nome }); tela.conCli = r.cliente && r.cliente.id; recarregaStudio(k); });
      }, "criar");
    });

    var head = k.el("header", { class: "emb-cb-head" }, [
      k.el("div", { class: "emb-cb-head__tit" }, [
        k.el("h1", { class: "emb-h-h1", tabindex: "-1" }, ["conteúdo · ", k.el("span", { class: "emb-m-acento", text: "studio." })]),
        k.el("p", { class: "emb-h-data", text: "Esteira completa: Cérebro (5 Pilares) → Estrategista → Roteiros & Carrossel → Editor → Aprovação" })
      ]),
      k.el("div", { class: "emb-cb-head__acoes" }, [
        selCli, btNova, badge,
        k.el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: k.studioHref(), target: "_blank", rel: "noopener noreferrer", text: "editor completo ↗" })
      ].filter(Boolean))
    ]);

    var blocos = [head];
    if (!st) { blocos.push(k.el("p", { class: "bm-mono bm-muted", text: "carregando o Studio…" })); return blocos; }
    if (st.modo === "indisponivel") { blocos.push(vazio(k, "O Studio não carregou nesta página. Abre o editor completo.")); return blocos; }

    var etapas = [
      ["cerebro", "01. Cérebro (" + pct + "%)"],
      ["estrategia", "02. Estrategista"],
      ["roteiros", "03. Roteiros & Carrossel"],
      ["video", "04. Editor & Estilos"],
      ["aprovacao", "05. Aprovação" + (pend.length ? " (" + pend.length + ")" : "")]
    ];
    blocos.push(k.el("div", { class: "emb-t-trilho emb-cb-tabs" }, [
      pills(k, etapas, tela.conEtapa, function (v) { tela.conEtapa = v; k.pintar(); }, "etapa")
    ]));
    if (!cli) { blocos.push(vazio(k, "Nenhuma marca no Studio ainda.", btNova)); return blocos; }

    var fn = { cerebro: etapaCerebro, estrategia: etapaEstrategia, roteiros: etapaRoteiros, video: etapaVideo, aprovacao: etapaAprovacao }[tela.conEtapa];
    return blocos.concat(fn(k, st, cli, pend, online));
  }

  function svgAnelPontilhado(pct) {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("viewBox", "0 0 140 140");
    s.setAttribute("class", "emb-cb-anel");
    s.setAttribute("aria-hidden", "true");
    function anel(r, n, raioDot, limiar) {
      for (var i = 0; i < n; i++) {
        var ang = (-Math.PI / 2) + (i / n) * Math.PI * 2;
        var c = document.createElementNS(ns, "circle");
        c.setAttribute("cx", (70 + r * Math.cos(ang)).toFixed(1));
        c.setAttribute("cy", (70 + r * Math.sin(ang)).toFixed(1));
        c.setAttribute("r", String(raioDot));
        var on = (i / n) * 100 < limiar;
        c.setAttribute("class", on ? "is-on" : "is-off");
        s.appendChild(c);
      }
    }
    anel(62, 40, 1.5, pct);
    anel(51, 32, 1.2, pct);
    return s;
  }

  function etapaCerebro(k, st, cli) {
    var c = cerebro(k, cli.id);
    var res = resumoCerebro(k, cli.id, cli);
    var selId = tela.conBloco || BLOCOS_CEREBRO[0].id;
    var blSel = BLOCOS_CEREBRO.filter(function (b) { return b.id === selId; })[0] || BLOCOS_CEREBRO[0];

    var btInsp = k.el("button", {
      type: "button", class: "emb-cb-toggle",
      text: tela.conInspAberto ? "Fechar inspetor ×" : "Abrir inspetor"
    });
    btInsp.addEventListener("click", function () { tela.conInspAberto = !tela.conInspAberto; k.pintar(); });

    var statusBar = k.el("div", { class: "emb-cb-status" }, [
      k.el("div", { class: "emb-cb-status__esq" }, [
        k.el("span", { class: "emb-cb-pill-red", text: res.pct + "% PREENCHIDO" }),
        k.el("span", { class: "emb-cb-stat is-ok", text: res.completos + " completos" }),
        k.el("span", { class: "emb-cb-stat is-parc", text: res.parciais + " parciais (reforçar)" }),
        k.el("span", { class: "emb-cb-stat is-vaz", text: res.vazios + " vazios" })
      ]),
      k.el("div", { class: "emb-cb-status__dir" }, [
        k.el("span", { class: "emb-cb-dica", text: "Arraste os blocos no mapa · clique para abrir/fechar" }),
        btInsp
      ])
    ]);

    // Canvas interativo com núcleo + 8 blocos arrastáveis + curvas SVG
    var ns = "http://www.w3.org/2000/svg";
    var svgLinhas = document.createElementNS(ns, "svg");
    svgLinhas.setAttribute("class", "emb-cb-linhas");
    svgLinhas.setAttribute("aria-hidden", "true");

    var ini = (cli.nome || "M").trim().slice(0, 1).toUpperCase();
    var hub = k.el("div", { class: "emb-cb-hub" }, [
      k.el("div", { class: "emb-cb-hub__orb" }, [
        svgAnelPontilhado(res.pct),
        k.el("div", { class: "emb-cb-hub__circ", text: ini })
      ]),
      k.el("strong", { class: "emb-cb-hub__nome", text: cli.nome + (cli.handle ? " · " + cli.handle : "") }),
      k.el("span", { class: "emb-cb-hub__pct", text: res.pct + "%" }),
      k.el("span", { class: "emb-cb-hub__sub", text: "5 PILARES NO CÉREBRO" })
    ]);

    var palco = k.el("div", { class: "emb-cb-palco" }, [svgLinhas, hub]);
    var nodesMap = {};
    var pathsMap = {};
    var posAtuais = {};

    function desenhaLinha(bl) {
      var p = posAtuais[bl.id];
      var path = pathsMap[bl.id];
      var nodeEl = nodesMap[bl.id];
      if (!p || !path || !nodeEl) return;
      var x1 = 198, y1 = 278;
      var x2 = p.x;
      var y2 = p.y + (nodeEl.offsetHeight || 86) / 2;
      var dx = Math.max(55, Math.abs(x2 - x1) * 0.45);
      var d = "M " + x1 + " " + y1 + " C " + (x1 + dx) + " " + y1 + ", " + (x2 - dx) + " " + y2 + ", " + x2 + " " + y2;
      path.setAttribute("d", d);
    }
    function desenhaTodas() {
      BLOCOS_CEREBRO.forEach(desenhaLinha);
    }

    BLOCOS_CEREBRO.forEach(function (bl) {
      var pct = res.porId[bl.id] || 0;
      var dados = itensBloco(c, bl, cli);
      var todosItens = dados.itens.concat(dados.extras);
      var preview = todosItens[0] || "Não preenchido ainda";
      var ativo = tela.conInspAberto && selId === bl.id;
      var estadoCls = pct >= 80 ? "is-ok" : pct > 0 ? "is-parc" : "is-vaz";

      var savedPos = c.pos && c.pos[bl.id];
      var pos = { x: savedPos && typeof savedPos.x === "number" ? savedPos.x : bl.x, y: savedPos && typeof savedPos.y === "number" ? savedPos.y : bl.y };
      posAtuais[bl.id] = pos;

      var path = document.createElementNS(ns, "path");
      path.setAttribute("class", "emb-cb-linha " + estadoCls + (ativo ? " is-sel" : ""));
      svgLinhas.appendChild(path);
      pathsMap[bl.id] = path;

      var fillCls = pct >= 80 ? "is-ok" : "is-parc";
      var card = k.el("div", {
        class: "emb-cb-node " + estadoCls + (ativo ? " is-sel" : ""),
        role: "button",
        tabindex: "0",
        "aria-pressed": String(ativo),
        "aria-label": bl.titulo + " · " + pct + "%",
        style: "left:" + pos.x + "px;top:" + pos.y + "px;"
      }, [
        k.el("div", { class: "emb-cb-node__topo" }, [
          k.el("strong", { text: bl.titulo }),
          k.el("span", { class: "emb-cb-node__pct " + estadoCls, text: pct + "%" })
        ]),
        k.el("div", { class: "emb-cb-bar" }, [
          k.el("span", { class: fillCls, style: "width:" + pct + "%;" })
        ]),
        k.el("p", { class: "emb-cb-node__prev", text: preview })
      ]);

      card.addEventListener("keydown", function (ev) {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          if (tela.conBloco === bl.id && tela.conInspAberto) tela.conInspAberto = false;
          else { tela.conBloco = bl.id; tela.conInspAberto = true; }
          k.pintar();
        }
      });

      card.addEventListener("pointerdown", function (ev) {
        if (ev.button && ev.button !== 0) return;
        if (ehCelular()) {
          if (tela.conBloco === bl.id && tela.conInspAberto) tela.conInspAberto = false;
          else { tela.conBloco = bl.id; tela.conInspAberto = true; }
          k.pintar();
          return;
        }
        var startX = ev.clientX, startY = ev.clientY;
        var origX = posAtuais[bl.id].x, origY = posAtuais[bl.id].y;
        var arrastou = false;
        if (card.setPointerCapture) { try { card.setPointerCapture(ev.pointerId); } catch (e) {} }
        function onMove(e) {
          var dx = e.clientX - startX, dy = e.clientY - startY;
          if (!arrastou && Math.hypot(dx, dy) > 5) { arrastou = true; card.classList.add("is-drag"); }
          if (!arrastou) return;
          var maxX = Math.max(260, palco.clientWidth - card.offsetWidth - 12);
          var maxY = Math.max(460, palco.clientHeight - card.offsetHeight - 12);
          var nx = Math.max(210, Math.min(maxX, Math.round(origX + dx)));
          var ny = Math.max(12, Math.min(maxY, Math.round(origY + dy)));
          posAtuais[bl.id] = { x: nx, y: ny };
          card.style.left = nx + "px";
          card.style.top = ny + "px";
          desenhaLinha(bl);
        }
        function onUp() {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          window.removeEventListener("pointercancel", onUp);
          card.classList.remove("is-drag");
          if (arrastou) {
            var novas = Object.assign({}, cerebro(k, cli.id).pos || {});
            novas[bl.id] = posAtuais[bl.id];
            gravaCerebro(k, cli.id, { pos: novas });
          } else {
            if (tela.conBloco === bl.id && tela.conInspAberto) tela.conInspAberto = false;
            else { tela.conBloco = bl.id; tela.conInspAberto = true; }
            k.pintar();
          }
        }
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
      });

      palco.appendChild(card);
      nodesMap[bl.id] = card;
    });

    requestAnimationFrame(desenhaTodas);
    setTimeout(desenhaTodas, 60);

    var canvasWrap = k.el("div", { class: "emb-cb-canvas" }, [palco]);

    // Inspetor lateral
    var insp = null;
    if (tela.conInspAberto && blSel) {
      var pSel = res.porId[blSel.id] || 0;
      var dadosSel = itensBloco(c, blSel, cli);
      var pergIdx = tela.conPergIdx[blSel.id] || 0;
      if (pergIdx >= blSel.perguntas.length) pergIdx = 0;
      var pergAtual = blSel.perguntas[pergIdx];

      var kickerTxt = (blSel.tipo === "pilar" ? "PILAR ESTRATÉGICO" : "BLOCO COMPLEMENTAR")
        + (pSel >= 80 ? " (COMPLETO)" : pSel > 0 ? " (FOCO DE REFORÇO)" : " (VAZIO)");

      var btX = k.el("button", { type: "button", class: "emb-cb-insp__x", "aria-label": "fechar inspetor", text: "×" });
      btX.addEventListener("click", function () { tela.conInspAberto = false; k.pintar(); });

      var salvosNos = dadosSel.itens.map(function (txt, idx) {
        var del = k.el("button", { type: "button", class: "emb-cb-salvo__x", "aria-label": "remover registro", text: "×" });
        del.addEventListener("click", function () {
          var nova = dadosSel.itens.slice();
          nova.splice(idx, 1);
          var ps = Object.assign({}, cerebro(k, cli.id).pilares);
          ps[blSel.id] = { itens: nova, ok: nova.length >= 2 };
          gravaCerebro(k, cli.id, { pilares: ps });
          k.pintar();
        });
        return k.el("div", { class: "emb-cb-salvo" }, [
          k.el("span", { text: "• " + txt }),
          del
        ]);
      });

      function salvaCli(patch) { falha(k, async function () { await window.CUIDA_STUDIO_API.salvarCliente(cli.id, patch); recarregaStudio(k); }); }
      var extraAnti = null;
      if (blSel.id === "anticliches") {
        var regras = (cli.regras || []).slice(), banidas = (cli.palavras_banidas || []).slice();
        extraAnti = k.el("div", { class: "emb-cb-anti" }, [
          k.el("div", { class: "emb-cb-sec" }, [
            k.el("span", { class: "emb-cb-rot", text: "PALAVRAS BANIDAS (ANTI-SLOP)" }),
            k.el("div", { class: "bm-item__meta" }, banidas.length ? banidas.map(function (w, i) {
              return botao(k, w + " ×", "bm-btn--sm bm-btn--ghost", function () { banidas.splice(i, 1); salvaCli({ palavras_banidas: banidas }); }, { "aria-label": "liberar " + w });
            }) : [k.el("span", { class: "bm-muted", style: "font-size:13px;", text: "Nenhuma palavra banida ainda." })]),
            addInline(k, "banir palavra…", "nova palavra banida", function (t) { salvaCli({ palavras_banidas: banidas.concat([t.toLowerCase()]) }); })
          ]),
          k.el("div", { class: "emb-cb-sec" }, [
            k.el("span", { class: "emb-cb-rot", text: "REGRAS DO BRAND KIT" }),
            k.el("div", { class: "emb-cb-salvos" }, regras.map(function (r, i) {
              var dx = k.el("button", { type: "button", class: "emb-cb-salvo__x", "aria-label": "tirar regra", text: "×" });
              dx.addEventListener("click", function () { regras.splice(i, 1); salvaCli({ regras: regras }); });
              return k.el("div", { class: "emb-cb-salvo" }, [k.el("span", { text: "• " + r }), dx]);
            })),
            addInline(k, "nova regra…", "nova regra do brand kit", function (t) { salvaCli({ regras: regras.concat([t]) }); })
          ])
        ]);
      }

      var aviso = k.el("p", { class: "emb-cb-aviso", hidden: "" });
      var inpResp = k.el("input", { class: "emb-cb-resp__in", placeholder: "Responda com dado real…", "aria-label": pergAtual, autocomplete: "off" });
      function enviarResp() {
        var val = inpResp.value.trim();
        if (!val) { inpResp.focus(); return; }
        if (val.length < 12) {
          aviso.textContent = "Curto demais. Coloca um dado específico (nome, número, fato real).";
          aviso.hidden = false;
          inpResp.focus();
          return;
        }
        if (VAGAS.test(val) && val.length < 36) {
          aviso.textContent = "Resposta genérica demais. Troca por quem, quanto ou exemplo concreto.";
          aviso.hidden = false;
          inpResp.focus();
          return;
        }
        var nova = dadosSel.itens.concat([val]);
        var ps = Object.assign({}, cerebro(k, cli.id).pilares);
        ps[blSel.id] = { itens: nova, ok: nova.length >= 2 };
        gravaCerebro(k, cli.id, { pilares: ps });
        tela.conPergIdx[blSel.id] = (pergIdx + 1) % blSel.perguntas.length;
        k.pintar();
      }
      inpResp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); enviarResp(); } });
      var btEnv = k.el("button", { type: "button", class: "emb-cb-resp__bt", "aria-label": "salvar resposta no pilar", text: "↑" });
      btEnv.addEventListener("click", enviarResp);

      insp = k.el("aside", { class: "emb-cb-insp", "aria-label": "Inspetor: " + blSel.titulo }, [
        k.el("div", { class: "emb-cb-insp__topo" }, [
          k.el("div", {}, [
            k.el("span", { class: "emb-cb-insp__kicker", text: kickerTxt }),
            k.el("h2", { class: "emb-cb-insp__tit", text: blSel.titulo })
          ]),
          btX
        ]),
        k.el("div", { class: "emb-cb-prog" }, [
          k.el("div", { class: "emb-cb-prog__cab" }, [
            k.el("span", { text: "Preenchimento deste pilar" }),
            k.el("strong", { class: pSel >= 80 ? "is-ok" : "is-parc", text: pSel + "%" })
          ]),
          k.el("div", { class: "emb-cb-bar emb-cb-bar--lg" }, [
            k.el("span", { class: pSel >= 80 ? "is-ok" : "is-parc", style: "width:" + pSel + "%;" })
          ])
        ]),
        k.el("div", { class: "emb-cb-sec" }, [
          k.el("span", { class: "emb-cb-rot", text: "O QUE JÁ ESTÁ SALVO" }),
          salvosNos.length
            ? k.el("div", { class: "emb-cb-salvos" }, salvosNos)
            : k.el("p", { class: "emb-cb-vazio", text: "Nenhum dado concreto salvo ainda neste bloco." })
        ]),
        extraAnti,
        k.el("div", { class: "emb-cb-sec" }, [
          k.el("span", { class: "emb-cb-rot", text: "CRITÉRIOS INVESTIGATIVOS (ANTI-RESPOSTA GENÉRICA)" }),
          k.el("ul", { class: "emb-cb-crits" }, blSel.perguntas.map(function (q, qi) {
            var btQ = k.el("button", { type: "button", class: "emb-cb-crit" + (qi === pergIdx ? " is-on" : ""), text: "→ " + q });
            btQ.addEventListener("click", function () { tela.conPergIdx[blSel.id] = qi; k.pintar(); });
            return k.el("li", {}, [btQ]);
          }))
        ]),
        k.el("div", { class: "emb-cb-perg" }, [
          k.el("span", { class: "emb-cb-perg__rot", text: "PERGUNTA ATUAL" }),
          k.el("strong", { class: "emb-cb-perg__tit", text: pergAtual }),
          k.el("p", { class: "emb-cb-perg__dica", text: "Mínimo: dado específico (nome/número) · Vai além se: muda a decisão · Encerra quando: dá pra agir sem perguntar de novo" }),
          aviso,
          k.el("div", { class: "emb-cb-resp" }, [inpResp, btEnv])
        ])
      ].filter(Boolean));
    }

    var grid = k.el("div", { class: "emb-cb-grid" + (insp ? " is-aberto" : "") }, [canvasWrap, insp].filter(Boolean));
    return [statusBar, grid];
  }

  var COLS_TRI = [["dobrar", "Dobrar a aposta", "fazer outro igual"], ["testar", "Testar novo gancho", "novo gancho"], ["nao", "Não repetir", "anotar por quê"]];
  function novoRoteiro(k, cid, base) {
    var s = Object.assign({ id: uid(), cliente: cid, formato: "reel", funil: "topo", angulo: "", titulo: "", hook: "", legenda: "", slides: [], pronto: false, criado: hoje() }, base || {});
    grava(k, { scripts: [s].concat(ws(k).scripts || []) });
    tela.conScript = s.id; tela.conEtapa = "roteiros";
    return s;
  }
  function etapaEstrategia(k, st, cli) {
    var c = cerebro(k, cli.id), tri = c.triagem;
    var reels = []; (st.projetos || []).forEach(function (p) { if (p.cliente_id === cli.id) (p.pecas || []).forEach(function (pc) { if (pc.postado || pc.aprovacao === "aprovado") reels.push(pc); }); });
    var out = [proxima(k, "estrategista", tri.length ? "escolhe uma peça e transforma em roteiro." : "anota o que funcionou e o que flopou nas últimas peças.", [])];
    out.push(k.el("div", { class: "emb-t-quadro" }, COLS_TRI.map(function (col) {
      var itens = tri.filter(function (x) { return x.col === col[0]; });
      return k.el("section", { class: "emb-t-col" }, [k.el("h2", { class: "emb-t-col__tit", text: col[1] })].concat(itens.map(function (it) {
        return k.el("div", { class: "emb-t-card" }, [k.el("div", { class: "emb-t-card__corpo" }, [
          k.el("span", { text: it.t }),
          k.el("div", { class: "emb-m-acoes" }, [
            col[0] !== "nao" ? botao(k, col[2] + " →", "bm-btn--sm bm-btn--primario", function () { novoRoteiro(k, cli.id, { angulo: col[0] === "dobrar" ? "repetir: " + it.t : "", titulo: col[0] === "dobrar" ? it.t : "", hook: "" }); k.pintar(); }) : null,
            botao(k, "×", "bm-btn--sm bm-btn--ghost emb-t-x", function () { gravaCerebro(k, cli.id, { triagem: tri.filter(function (x) { return x.id !== it.id; }) }); k.pintar(); }, { "aria-label": "tirar" })
          ].filter(Boolean))
        ])]);
      })).concat([addInline(k, col[0] === "nao" ? "o que flopou e por quê…" : "peça ou ideia…", col[1] + ": adicionar", function (t) { gravaCerebro(k, cli.id, { triagem: tri.concat([{ id: uid(), col: col[0], t: t }]) }); k.pintar(); })]));
    })));
    if (reels.length) out.push(k.el("p", { class: "emb-m-dica", text: reels.length + " peças aprovadas no Studio pra comparar. métricas de views entram quando o Instagram estiver ligado." }));
    return out;
  }

  function auditoria(k, s, cli) {
    var A = window.CUIDA_ANTI_SLOP;
    if (!A) return null;
    var r = A.auditarCopy({ titulo: s.titulo, hook: s.hook, legenda: s.legenda, palavrasExtras: cli.palavras_banidas || [] });
    return k.el("div", { class: "emb-t-audit", "aria-live": "polite" }, [
      k.el("strong", { text: r.ok ? "anti-slop: passou limpo" : "anti-slop: " + r.alertas + (r.alertas === 1 ? " ponto pra ajustar" : " pontos pra ajustar") })
    ].concat(r.checks.filter(function (c) { return !c.ok; }).map(function (c) {
      return k.el("div", { class: "emb-t-audit__item" }, [k.el("span", { text: c.titulo }), c.detalhe ? k.el("span", { class: "bm-muted", text: c.detalhe }) : null]);
    })));
  }
  function etapaRoteiros(k, st, cli) {
    var todos = (ws(k).scripts || []).filter(function (s) { return s.cliente === cli.id; });
    var s = todos.filter(function (x) { return x.id === tela.conScript; })[0];
    function salva(patch) {
      grava(k, { scripts: (ws(k).scripts || []).map(function (x) { return x.id === s.id ? Object.assign({}, x, patch) : x; }) });
    }
    var out = [];
    if (!s) {
      var aberto = todos.filter(function (x) { return !x.pronto; })[0];
      out.push(proxima(k, "roteiros de " + cli.nome, aberto ? "continuar: " + (aberto.titulo || "roteiro sem título") : "escrever o próximo roteiro", [
        botao(k, aberto ? "continuar" : "+ roteiro", "bm-btn--primario", function () { if (aberto) tela.conScript = aberto.id; else novoRoteiro(k, cli.id); k.pintar(); })
      ]));
      if (aberto) out.push(botao(k, "+ roteiro novo", "bm-btn--ghost", function () { novoRoteiro(k, cli.id); k.pintar(); }));
      var usados = {}; todos.forEach(function (x) { if (x.peca_id) usados[x.peca_id] = 1; });
      var cortes = []; (st.projetos || []).forEach(function (p) { if (p.cliente_id === cli.id) (p.pecas || []).forEach(function (pc) { if (!usados[pc.id]) cortes.push(pc); }); });
      if (cortes.length) out.push(painel(k, "Puxar roteiro de um corte", k.el("span", { class: "bm-mono bm-faint", text: "já vem com título, gancho e legenda" }), [k.el("div", { class: "emb-m-dems" }, cortes.slice(0, 6).map(function (pc) {
        return k.el("div", { class: "emb-m-dem" }, [
          k.el("div", { class: "emb-m-dem__corpo" }, [k.el("span", { class: "emb-m-dem__tit", text: pc.titulo }), pc.hook ? k.el("span", { class: "bm-mono bm-muted", text: pc.hook }) : null]),
          k.el("div", { class: "emb-m-dem__acoes" }, [botao(k, "puxar →", "bm-btn--sm bm-btn--ghost", function () { novoRoteiro(k, cli.id, { peca_id: pc.id, titulo: pc.titulo || "", hook: pc.hook || "", legenda: pc.legenda || "", formato: pc.tipo === "carrossel" ? "carrossel" : "reel" }); k.pintar(); })])
        ]);
      }))]));
      if (todos.length) out.push(k.el("div", { class: "emb-m-dems" }, todos.map(function (x, i) {
        var t = k.el("button", { type: "button", class: "emb-m-dem__tit emb-m-link", text: (x.titulo || "sem título") });
        t.addEventListener("click", function () { tela.conScript = x.id; k.pintar(); });
        return k.el("div", { class: "emb-m-dem" + (x.pronto ? " is-feita" : "") }, [
          chk(k, "roteiro pronto: " + (x.titulo || "sem título"), x.pronto, function (on) {
            grava(k, { scripts: (ws(k).scripts || []).map(function (y) { return y.id === x.id ? Object.assign({}, y, { pronto: on }) : y; }) }); k.pintar();
          }),
          k.el("div", { class: "emb-m-dem__corpo" }, [t, k.el("span", { class: "bm-mono bm-muted", text: "R" + String(todos.length - i).padStart(2, "0") + " · " + x.formato + " · " + x.funil + (x.angulo ? " · " + x.angulo : "") })]),
          k.el("div", {})
        ]);
      })));
      return out;
    }
    var selF = k.selectDe([["reel", "reel"], ["carrossel", "carrossel"], ["post", "post"], ["stories", "stories"]], s.formato); selF.setAttribute("aria-label", "formato");
    var selFu = k.selectDe([["topo", "topo de funil"], ["meio", "meio"], ["fundo", "fundo"]], s.funil); selFu.setAttribute("aria-label", "funil");
    var inAng = k.el("input", { class: "bm-input", value: s.angulo, placeholder: "ângulo", "aria-label": "ângulo" });
    var inTit = k.el("input", { class: "bm-input", value: s.titulo, placeholder: "título da capa (até 9 palavras)", "aria-label": "título" });
    var inHook = k.el("input", { class: "bm-input", value: s.hook, placeholder: "primeira frase, os 3 segundos", "aria-label": "gancho" });
    var taLeg = k.el("textarea", { class: "bm-textarea", placeholder: "legenda ou roteiro. linha em branco separa slides.", "aria-label": "legenda", style: "min-height:180px;" });
    taLeg.value = s.legenda;
    var slotAudit = k.el("div", {}, [auditoria(k, s, cli)]);
    function atualiza() {
      s = Object.assign({}, s, { formato: selF.value, funil: selFu.value, angulo: inAng.value, titulo: inTit.value, hook: inHook.value, legenda: taLeg.value });
      salva(s); slotAudit.replaceChildren(auditoria(k, s, cli) || k.el("span"));
    }
    [selF, selFu].forEach(function (x) { x.addEventListener("change", atualiza); });
    var tAud; [inAng, inTit, inHook, taLeg].forEach(function (x) { x.addEventListener("input", function () { clearTimeout(tAud); tAud = setTimeout(atualiza, 350); }); });
    out.push(k.el("div", { class: "emb-m-acoes" }, [
      botao(k, "← roteiros", "bm-btn--sm bm-btn--ghost", function () { tela.conScript = null; k.pintar(); }),
      botao(k, s.pronto ? "✓ pronto" : "✓ marcar pronto", "bm-btn--sm " + (s.pronto ? "bm-btn--ghost" : "bm-btn--primario"), function () { atualiza(); salva({ pronto: !s.pronto }); if (!s.pronto) { tela.conScript = null; toast(k, "Roteiro pronto.", []); } k.pintar(); })
    ]));
    out.push(k.el("div", { class: "emb-t-roteiro" }, [
      k.el("div", { class: "emb-t-roteiro__form" }, [k.el("div", { class: "bm-field-row3" }, [selF, selFu, inAng]), inTit, inHook, taLeg,
        botao(k, "converter em carrossel", "bm-btn--sm bm-btn--ghost", function () {
          atualiza();
          var sl = String(taLeg.value).split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean);
          if (inTit.value.trim()) sl.unshift(inTit.value.trim());
          salva({ slides: sl, formato: "carrossel" }); k.pintar();
        })
      ]),
      slotAudit
    ]));
    if ((s.slides || []).length) {
      out.push(painel(k, "Carrossel · " + s.slides.length + " slides", null, [k.el("div", { class: "emb-t-slides" }, s.slides.map(function (t, i) {
        var ta = k.el("textarea", { class: "emb-t-slide", "aria-label": "slide " + (i + 1) });
        ta.value = t;
        ta.addEventListener("change", function () { var sl = s.slides.slice(); sl[i] = ta.value; salva({ slides: sl }); s.slides = sl; });
        return k.el("div", { class: "emb-t-slide__w" }, [k.el("span", { class: "bm-mono bm-faint", text: String(i + 1).padStart(2, "0") }), ta]);
      }))]));
    }
    return out;
  }

  function etapaVideo(k, st, cli, pend, online) {
    var S = window.CUIDA_STUDIO_API;
    var projs = (st.projetos || []).filter(function (p) { return p.cliente_id === cli.id; });
    var out = [proxima(k, online ? "worker ligado · render real só com vídeo-fonte" : "modo web: render vira prévia", projs.length ? "escolher o estilo e renderizar o lote." : "criar a primeira entrega.", [
      botao(k, "+ nova entrega", projs.length ? "bm-btn--ghost" : "bm-btn--primario", function () {
        pedeTexto(k, "Nova entrega", "nome da entrega (ex.: ep. 16 · cortes)", "", function (t) {
          falha(k, async function () { await S.criarProjeto({ titulo: t, cliente_id: cli.id, modo: "video_avulso" }); recarregaStudio(k); });
        }, "criar");
      })
    ])];
    if (!online) out.push(k.el("p", { class: "emb-m-dica", text: "pra MP4 9:16 de verdade, roda o worker: bash cuida-studio/run.sh --porta 4335. o resto funciona daqui." }));
    projs.forEach(function (p) {
      var reels = (p.pecas || []).filter(function (pc) { return pc.tipo === "reel"; });
      var estilos = st.estilos || [];
      var selE = k.selectDe(estilos.map(function (e) { return [e.id, e.nome || e.id]; }), (reels[0] && reels[0].estilo_id) || (estilos[0] && estilos[0].id));
      selE.setAttribute("aria-label", "estilo do lote");
      selE.addEventListener("change", function () { falha(k, async function () { await S.aplicarEstiloLote(p.id, selE.value); recarregaStudio(k); }); });
      var job = tela.studioJob && tela.studioJob.pid === p.id ? tela.studioJob : null;
      out.push(painel(k, p.titulo, k.el("span", { class: "bm-mono bm-muted", text: reels.length + " cortes · " + reels.filter(function (r) { return r.render_ok; }).length + " renderizados · " + (online && p.source_video ? "render real" : "prévia") }), [
        reels.length ? k.el("div", { class: "emb-m-dems" }, reels.map(function (pc) {
          return k.el("div", { class: "emb-m-dem" }, [
            chk(k, "entra no lote: " + pc.titulo, pc.selecionado !== false, function (on) { falha(k, async function () { await S.atualizarPeca(p.id, pc.id, { selecionado: on }); recarregaStudio(k); }); }),
            k.el("div", { class: "emb-m-dem__corpo" }, [k.el("span", { class: "emb-m-dem__tit", text: pc.titulo }), k.el("span", { class: "bm-mono bm-muted", text: [pc.inicio && pc.fim ? pc.inicio + "–" + pc.fim : "", pc.score ? "score " + pc.score : "", pc.render_ok ? "renderizado" : ""].filter(Boolean).join(" · ") })]),
            k.el("div", {})
          ]);
        })) : k.el("p", { class: "bm-muted", style: "margin:0;", text: "Sem cortes ainda. Sobe o vídeo no editor completo." }),
        k.el("div", { class: "emb-m-acoes" }, [
          estilos.length ? selE : null,
          reels.length ? botao(k, "renderizar lote", "bm-btn--primario", function () {
            falha(k, async function () { var r = await S.renderizar(p.id, {}); tela.studioJob = Object.assign({ pid: p.id }, r.job || {}); recarregaStudio(k); });
          }) : null
        ].filter(Boolean)),
        job ? k.el("pre", { class: "bm-pre", text: (job.estado || "") + " · " + (job.progresso || 0) + "%\n" + (job.log || []).join("\n") }) : null
      ]));
    });
    return out;
  }

  function etapaAprovacao(k, st, cli, pend) {
    var S = window.CUIDA_STUDIO_API;
    var projs = (st.projetos || []).filter(function (p) { return p.cliente_id === cli.id; });
    var aguardando = pend.filter(function (x) { return x.pc.aprovacao !== "ajuste"; }), ajustes = pend.filter(function (x) { return x.pc.aprovacao === "ajuste"; });
    var out = [proxima(k, "nada vai pro ar sem o seu sim", ajustes.length ? "resolver o ajuste de “" + ajustes[0].pc.titulo + "”" : aguardando.length ? "aprovar “" + aguardando[0].pc.titulo + "”" : "tudo aprovado. baixa o pacote.", [])];
    function linha(x) {
      var pc = x.pc, ajuste = pc.aprovacao === "ajuste";
      return k.el("div", { class: "emb-m-dem" }, [
        ajuste ? k.el("span", { class: "emb-t-aprova__vazio" }) : botao(k, "✓ aprovar", "bm-btn--sm bm-btn--primario emb-t-aprova", function () {
          falha(k, async function () { await S.aprovarPeca(x.p.id, pc.id); toast(k, "Aprovado: " + pc.titulo + ".", []); recarregaStudio(k); });
        }, { "aria-label": "aprovar: " + pc.titulo }),
        k.el("div", { class: "emb-m-dem__corpo" }, [
          k.el("span", { class: "emb-m-dem__tit", text: pc.titulo + " · v" + (pc.versao || 1) }),
          k.el("span", { class: "bm-mono bm-muted", text: (pc.tipo || "") + " · " + x.p.titulo + (pc.dia_agenda ? " · " + pc.dia_agenda : "") }),
          ajuste && pc.nota_cliente ? k.el("span", { class: "emb-t-nota", text: "ajuste pedido: " + pc.nota_cliente }) : null
        ]),
        k.el("div", { class: "emb-m-dem__acoes" }, [
          ajuste ? botao(k, "resolver → v" + ((pc.versao || 1) + 1), "bm-btn--sm bm-btn--primario", function () { modalResolver(k, x, cli); })
            : botao(k, "pedir ajuste", "bm-btn--sm bm-btn--ghost", function () {
              pedeTexto(k, "Pedir ajuste · " + pc.titulo, "o que ajustar", "", function (nota) {
                falha(k, async function () { await S.pedirAjuste(x.p.id, pc.id, nota); recarregaStudio(k); });
              }, "pedir ajuste");
            })
        ])
      ]);
    }
    if (ajustes.length || aguardando.length) out.push(k.el("div", { class: "emb-m-dems" }, ajustes.concat(aguardando).map(linha)));
    else out.push(vazio(k, "Nada esperando aprovação."));
    if (projs.length) {
      out.push(painel(k, "Pacote pra entregar", null, [k.el("div", { class: "emb-m-acoes" }, projs.map(function (p) {
        var falta = (p.pecas || []).filter(function (pc) { return pc.aprovacao !== "aprovado"; }).length;
        return botao(k, "baixar .zip · " + p.titulo + (falta ? " (falta aprovar " + falta + ")" : ""), "bm-btn--sm " + (falta ? "bm-btn--ghost" : "bm-btn--primario"), function () {
          if (falta) { toast(k, "Falta aprovar " + falta + (falta === 1 ? " peça" : " peças") + " de " + p.titulo + ".", [["baixar assim mesmo", function () { try { S.baixarZip(p, cli); } catch (e) { k.notifica(e.message, true); } }]]); return; }
          try { S.baixarZip(p, cli); } catch (e) { k.notifica(e.message, true); }
        });
      }))]));
    }
    return out;
  }
  function modalResolver(k, x, cli) {
    var pc = x.pc;
    var inTit = k.el("input", { class: "bm-input", value: pc.titulo || "" });
    var taLeg = k.el("textarea", { class: "bm-textarea", style: "min-height:140px;" }); taLeg.value = pc.legenda || "";
    var inRegra = k.el("input", { class: "bm-input", placeholder: "ex.: nunca usar emoji na capa", value: "" });
    k.abreModal("Resolver ajuste · v" + (pc.versao || 1) + " → v" + ((pc.versao || 1) + 1), [
      k.el("p", { class: "bm-muted", style: "margin:0;", text: "pedido: " + (pc.nota_cliente || "—") }),
      k.campo("título", inTit), k.campo("legenda", taLeg),
      k.campo("virar regra no cérebro (opcional)", inRegra)
    ], [botao(k, "salvar v" + ((pc.versao || 1) + 1), "bm-btn--primario", function () {
      falha(k, async function () {
        await window.CUIDA_STUDIO_API.resolverAjuste(x.p.id, pc.id, { titulo: inTit.value, legenda: taLeg.value, salvar_regra: inRegra.value.trim() || undefined });
        k.fechaModal(); recarregaStudio(k);
      });
    })]);
  }

  /* ============================================================ Whiteboard */
  var WB_W = 1400, WB_H = 900;
  var FERR = [["liso", "Liso"], ["textura", "Textura"], ["spray", "Ruído"], ["carvao", "Carvão"], ["marca", "Marca-texto"], ["seta", "Seta"], ["caixa", "Caixa"], ["texto", "Texto"], ["borracha", "Borracha"]];
  var CORES = ["#0A0A0A", "#A81616", "#3D5A47", "#2F4A6D", "#B8862F", "#FFFFFF"];
  var FUNDOS = [["pontilhado", "pontilhado"], ["papel", "papel"], ["branco", "branco"]];
  var wbDesfazer = [];

  function wbEstado(k) {
    var wb = Object.assign({ tool: "liso", color: "#0A0A0A", size: 4, noiseDensity: 30, bgMode: "pontilhado", boards: [], activeBoardId: null }, ws(k).wb || {});
    if (!wb.boards.length) { var b = { id: uid(), nome: "quadro 1", img: null }; wb.boards = [b]; wb.activeBoardId = b.id; grava(k, { wb: wb }); }
    if (!wb.boards.some(function (b) { return b.id === wb.activeBoardId; })) wb.activeBoardId = wb.boards[0].id;
    return wb;
  }
  function wbGrava(k, patch) { var wb = Object.assign(wbEstado(k), patch); grava(k, { wb: wb }); return wb; }

  function viewWhiteboard(k) {
    var wb = wbEstado(k), ativo = wb.boards.filter(function (b) { return b.id === wb.activeBoardId; })[0];
    var canvas = k.el("canvas", { class: "emb-t-wb__canvas", width: String(WB_W), height: String(WB_H), "aria-label": "quadro " + ativo.nome, role: "img" });
    var ctx = canvas.getContext("2d");
    if (ativo.img) { var im = new Image(); im.onload = function () { ctx.drawImage(im, 0, 0); }; im.src = ativo.img; }
    var tSalva;
    function salva() {
      clearTimeout(tSalva);
      tSalva = setTimeout(function () {
        var url = canvas.toDataURL("image/png");
        var w2 = wbEstado(k);
        try { grava(k, { wb: Object.assign(w2, { boards: w2.boards.map(function (b) { return b.id === ativo.id ? Object.assign({}, b, { img: url }) : b; }) }) }); } catch (e) { k.notifica(e.message, true); }
      }, 400);
    }
    function snap() { wbDesfazer.push({ id: ativo.id, d: ctx.getImageData(0, 0, WB_W, WB_H) }); if (wbDesfazer.length > 20) wbDesfazer.shift(); }
    function pos(ev) { var r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) * WB_W / r.width, y: (ev.clientY - r.top) * WB_H / r.height }; }
    function estilo() {
      var w2 = wbEstado(k);
      ctx.globalCompositeOperation = w2.tool === "borracha" ? "destination-out" : "source-over";
      ctx.strokeStyle = ctx.fillStyle = w2.color;
      ctx.lineWidth = w2.tool === "marca" ? w2.size * 4 : w2.tool === "borracha" ? w2.size * 4 : w2.size;
      ctx.globalAlpha = w2.tool === "marca" ? .3 : w2.tool === "carvao" ? .6 : 1;
      ctx.lineCap = ctx.lineJoin = w2.tool === "marca" ? "butt" : "round";
      return w2;
    }
    function ponto(w2, a, b) {
      if (w2.tool === "spray") {
        var n = Math.max(4, Math.round(w2.noiseDensity / 2));
        for (var i = 0; i < n; i++) { var ang = Math.random() * 6.283, r = Math.random() * w2.size * 3; ctx.fillRect(b.x + Math.cos(ang) * r, b.y + Math.sin(ang) * r, 1.4, 1.4); }
        return;
      }
      if (w2.tool === "textura" || w2.tool === "carvao") {
        var cerdas = w2.tool === "textura" ? 5 : 3;
        for (var j = 0; j < cerdas; j++) {
          var dx = (Math.random() - .5) * w2.size * 1.6, dy = (Math.random() - .5) * w2.size * 1.6;
          ctx.lineWidth = Math.max(1, w2.size / (w2.tool === "textura" ? 3 : 2));
          ctx.beginPath(); ctx.moveTo(a.x + dx, a.y + dy); ctx.lineTo(b.x + dx, b.y + dy); ctx.stroke();
        }
        return;
      }
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    function forma(w2, a, b) {
      ctx.beginPath();
      if (w2.tool === "caixa") { ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y); return; }
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      var ang = Math.atan2(b.y - a.y, b.x - a.x), L = 10 + w2.size * 3;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - L * Math.cos(ang - .45), b.y - L * Math.sin(ang - .45));
      ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - L * Math.cos(ang + .45), b.y - L * Math.sin(ang + .45)); ctx.stroke();
    }
    var arr = null, base = null, ini = null;
    canvas.addEventListener("pointerdown", function (ev) {
      var w2 = estilo(), p = pos(ev);
      if (w2.tool === "texto") {
        pedeTexto(k, "Texto no quadro", "texto", "", function (t) {
          var w3 = estilo(); snap(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
          ctx.font = "600 " + (14 + w3.size * 4) + "px system-ui, sans-serif"; ctx.fillText(t, p.x, p.y); salva();
        }, "pôr no quadro");
        return;
      }
      snap(); canvas.setPointerCapture(ev.pointerId); arr = p; ini = p;
      if (w2.tool === "seta" || w2.tool === "caixa") base = ctx.getImageData(0, 0, WB_W, WB_H);
      else ponto(w2, p, { x: p.x + .1, y: p.y + .1 });
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (!arr) return;
      var w2 = estilo(), p = pos(ev);
      if (base) { ctx.putImageData(base, 0, 0); estilo(); forma(w2, ini, p); }
      else { ponto(w2, arr, p); arr = p; }
    });
    function solta() { if (!arr) return; arr = null; base = null; ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; salva(); }
    canvas.addEventListener("pointerup", solta);
    canvas.addEventListener("pointercancel", solta);

    function colaImagem(arquivo) {
      U.reduzImagem(arquivo).then(function (url) {
        var im2 = new Image();
        im2.onload = function () {
          snap(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
          var esc = Math.min(1, (WB_W * .6) / im2.width, (WB_H * .6) / im2.height);
          ctx.drawImage(im2, (WB_W - im2.width * esc) / 2, (WB_H - im2.height * esc) / 2, im2.width * esc, im2.height * esc); salva();
        };
        im2.src = url;
      }).catch(function (e) { k.notifica(e.message, true); });
    }
    wbColar = colaImagem;

    // abas de quadros
    var abas = k.el("div", { class: "emb-t-wb__abas", role: "tablist", "aria-label": "quadros" }, wb.boards.map(function (b) {
      var on = b.id === ativo.id;
      var bt = k.el("button", { type: "button", role: "tab", "aria-selected": String(on), class: "emb-m-pill" + (on ? " is-on" : ""), text: b.nome });
      bt.addEventListener("click", function () { wbGrava(k, { activeBoardId: b.id }); k.pintar(); });
      function renomeia() { pedeTexto(k, "Renomear quadro", "nome do quadro", b.nome, function (n) { wbGrava(k, { boards: wbEstado(k).boards.map(function (x) { return x.id === b.id ? Object.assign({}, x, { nome: n }) : x; }) }); k.pintar(); }, "salvar"); }
      bt.addEventListener("dblclick", renomeia);
      var mx = on ? menu(k, b.nome, [
        botao(k, "renomear", "bm-btn--sm bm-btn--ghost", renomeia),
        wb.boards.length > 1 ? botao(k, "fechar quadro", "bm-btn--sm bm-btn--ghost", function () {
          if (!window.confirm("Fechar “" + b.nome + "”? O desenho some.")) return;
          var resto = wbEstado(k).boards.filter(function (y) { return y.id !== b.id; });
          wbGrava(k, { boards: resto, activeBoardId: resto[0].id }); k.pintar();
        }) : null
      ]) : null;
      return k.el("span", { class: "emb-t-wb__aba" }, [bt, mx].filter(Boolean));
    }).concat([botao(k, "+ quadro", "bm-btn--sm bm-btn--ghost", function () {
      var w2 = wbEstado(k), nb = { id: uid(), nome: "quadro " + (w2.boards.length + 1), img: null };
      wbGrava(k, { boards: w2.boards.concat([nb]), activeBoardId: nb.id }); k.pintar();
    })]));

    var ferr = k.el("div", { class: "emb-t-wb__ferr", role: "group", "aria-label": "ferramenta" }, FERR.map(function (f) {
      var on = wb.tool === f[0];
      var b = k.el("button", { type: "button", class: "emb-t-wb__bt" + (on ? " is-on" : ""), "aria-pressed": String(on), text: f[1] });
      b.addEventListener("click", function () { wbGrava(k, { tool: f[0] }); ferr.querySelectorAll("button").forEach(function (x) { x.classList.remove("is-on"); x.setAttribute("aria-pressed", "false"); }); b.classList.add("is-on"); b.setAttribute("aria-pressed", "true"); });
      return b;
    }));
    var cores = k.el("div", { class: "emb-t-wb__cores", role: "group", "aria-label": "cor" }, CORES.map(function (c) {
      var on = wb.color === c;
      var b = k.el("button", { type: "button", class: "emb-t-capas__bt" + (on ? " is-on" : ""), style: "background:" + c, "aria-label": "cor " + c, "aria-pressed": String(on) });
      b.addEventListener("click", function () { wbGrava(k, { color: c }); cores.querySelectorAll("button").forEach(function (x) { x.classList.remove("is-on"); x.setAttribute("aria-pressed", "false"); }); b.classList.add("is-on"); b.setAttribute("aria-pressed", "true"); });
      return b;
    }));
    var tam = k.el("input", { type: "range", min: "1", max: "24", value: String(wb.size), "aria-label": "tamanho" });
    tam.addEventListener("change", function () { wbGrava(k, { size: +tam.value }); });
    var ruido = k.el("input", { type: "range", min: "5", max: "100", value: String(wb.noiseDensity), "aria-label": "ruído" });
    ruido.addEventListener("change", function () { wbGrava(k, { noiseDensity: +ruido.value }); });
    var selFundo = k.selectDe(FUNDOS.map(function (f) { return [f[0], "fundo: " + f[1]]; }), wb.bgMode);
    selFundo.setAttribute("aria-label", "fundo");
    var quadro = k.el("div", { class: "emb-t-wb__quadro is-" + wb.bgMode }, [canvas]);
    selFundo.addEventListener("change", function () { wbGrava(k, { bgMode: selFundo.value }); quadro.className = "emb-t-wb__quadro is-" + selFundo.value; });
    var arquivo = k.el("input", { type: "file", accept: "image/*", class: "emb-m-sr", "aria-label": "subir print" });
    arquivo.addEventListener("change", function () { if (arquivo.files[0]) colaImagem(arquivo.files[0]); arquivo.value = ""; });
    var btSobe = botao(k, "subir print", "bm-btn--sm bm-btn--ghost", function () { arquivo.click(); });

    function desfaz() {
      for (var i = wbDesfazer.length - 1; i >= 0; i--) if (wbDesfazer[i].id === ativo.id) { ctx.putImageData(wbDesfazer.splice(i, 1)[0].d, 0, 0); salva(); return; }
    }
    wbDesfazFn = desfaz;
    function exporta() {
      var c2 = document.createElement("canvas"); c2.width = WB_W; c2.height = WB_H;
      var x = c2.getContext("2d"), modo = wbEstado(k).bgMode;
      x.fillStyle = modo === "papel" ? "#F5F1E8" : "#FFFFFF"; x.fillRect(0, 0, WB_W, WB_H);
      if (modo === "pontilhado") { x.fillStyle = "#D4D4D4"; for (var i = 12; i < WB_W; i += 24) for (var j = 12; j < WB_H; j += 24) x.fillRect(i, j, 2, 2); }
      if (modo === "papel") { for (var n = 0; n < 9000; n++) { x.fillStyle = "rgba(0,0,0," + (Math.random() * .05) + ")"; x.fillRect(Math.random() * WB_W, Math.random() * WB_H, 1, 1); } }
      x.drawImage(canvas, 0, 0);
      var a = document.createElement("a"); a.href = c2.toDataURL("image/png"); a.download = (ativo.nome || "quadro").replace(/\s+/g, "-") + ".png";
      document.body.appendChild(a); a.click(); a.remove();
    }

    return [
      cabeca(k, "rabisca, cola print, exporta", "Whiteboard", [botao(k, "exportar PNG", "bm-btn--primario", exporta)]),
      abas,
      k.el("div", { class: "emb-t-wb__barra" }, [
        ferr, cores,
        botao(k, "desfazer", "bm-btn--sm bm-btn--ghost emb-t-wb__desfaz", desfaz, { title: "Ctrl+Z" }),
        k.el("details", { class: "emb-t-wb__mais" }, [
          k.el("summary", { class: "emb-t-wb__bt", "aria-label": "mais opções do quadro", text: "⋯ mais" }),
          k.el("div", { class: "emb-t-wb__maiscx" }, [
            k.el("label", { class: "emb-t-wb__slider bm-mono" }, [k.el("span", { text: "tam" }), tam]),
            k.el("label", { class: "emb-t-wb__slider bm-mono" }, [k.el("span", { text: "ruído" }), ruido]),
            selFundo,
            botao(k, "limpar traços", "bm-btn--sm bm-btn--ghost", function () { snap(); ctx.clearRect(0, 0, WB_W, WB_H); salva(); }),
            btSobe, arquivo
          ])
        ])
      ]),
      quadro,
      k.el("p", { class: "emb-m-dica", text: ehCelular() ? "o ⋯ da aba renomeia o quadro." : "Ctrl+V cola imagem · Ctrl+Z desfaz · o ⋯ da aba renomeia" })
    ];
  }
  var wbColar = null, wbDesfazFn = null;
  document.addEventListener("paste", function (ev) {
    if (!wbColar || !document.querySelector(".emb-t-wb__canvas")) return;
    var itens = (ev.clipboardData && ev.clipboardData.items) || [];
    for (var i = 0; i < itens.length; i++) if (/^image\//.test(itens[i].type)) { ev.preventDefault(); wbColar(itens[i].getAsFile()); return; }
  });
  document.addEventListener("keydown", function (ev) {
    if (!(ev.metaKey || ev.ctrlKey) || ev.key !== "z" || !document.querySelector(".emb-t-wb__canvas")) return;
    var t = ev.target; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) return;
    if (wbDesfazFn) { ev.preventDefault(); wbDesfazFn(); }
  });

  EMB.registrar("projetos", viewProjetos);
  EMB.registrar("comercial", viewComercial);
  EMB.registrar("caixa", viewCaixa);
  EMB.registrar("conteudo", viewConteudo);
  EMB.registrar("studio", viewConteudo);
  EMB.registrar("whiteboard", viewWhiteboard);
})();

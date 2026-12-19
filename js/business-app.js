// cuida: interface do Cuida Business Manager (abas exclusivas de admin dentro de /clientes/).
// Reaproveita o visual aprovado do Cuida Studio (carvão quente #101011 ↔ papel mineral #F5F4F0,
// vermelho cirúrgico #B52B27, cantos 4–12px, rail 56px, bloco "Aguardando você" com máx. 3 cartões).
// Nunca é exibido para clientes não-admin.
(function () {
  "use strict";
  var U = window.CUIDA_UTIL, el = U.el;
  var API = window.CUIDA_API, BM = window.CUIDA_BM_API, MD = window.CUIDA_MD;
  if (!API || !BM) return;

  var TEMA_KEY = "cuida-bm-tema";
  var estado = null;
  var ctxAtual = null;
  var raizAtual = null;
  var avisoAtual = { texto: "", erro: false };
  var modalEl = null;

  // filtros preservados entre re-renders
  var ui = {
    projSub: "projetos",
    projStatus: "todos",
    projBusca: "",
    demFiltro: "semana",
    demPrio: "todas",
    demBusca: "",
    comSub: "pipeline",
    cobMes: BM.hojeIso().slice(0, 7),
    cobStatus: "todas",
    caixaMes: BM.hojeIso().slice(0, 7)
  };

  var LABEL_STATUS_DEM = {
    nova: "nova",
    em_andamento: "em andamento",
    aguardando_mozi: "aguardando você",
    pausada: "pausada",
    feita: "feita",
    backlog: "backlog"
  };
  var LABEL_ETAPA = {
    conversa: "Conversa",
    diagnostico: "Diagnóstico",
    proposta: "Proposta",
    contrato: "Contrato",
    fechado: "Fechado",
    pausado: "Pausado",
    perdido: "Perdido"
  };
  var ORDEM_ETAPAS = ["conversa", "diagnostico", "proposta", "contrato", "fechado"];
  var LABEL_EMBALAGEM = {
    criando_em_paz: "Criando em Paz",
    consultoria: "Consultoria",
    sistema: "Sistema sob medida",
    conteudo: "Conteúdo / Studio",
    kits: "Kits / Academy",
    outro: "Outro"
  };
  var LABEL_CONTRATO = {
    sem_contrato: "sem contrato",
    rascunho: "rascunho",
    enviado: "enviado",
    assinado: "assinado"
  };
  var LABEL_STATUS_PROJ = {
    ativo: "ativo",
    em_espera: "em espera",
    pausado: "pausado",
    concluido: "concluído"
  };
  var LABEL_FASE = {
    descoberta: "descoberta",
    proposta: "proposta",
    execucao: "execução",
    entrega: "entrega",
    manutencao: "manutenção"
  };
  var LABEL_TIPO_PROJ = {
    cliente: "cliente",
    produto_proprio: "produto próprio",
    consultoria: "consultoria",
    conteudo: "conteúdo"
  };
  var LABEL_COB_STATUS = {
    a_vencer: "a vencer",
    atrasado: "em atraso",
    pago: "pago",
    cancelado: "cancelado"
  };
  var LABEL_CAT_CUSTO = {
    ferramentas: "ferramentas",
    ia: "IA / modelos",
    infra: "infra / domínio",
    contabilidade: "contabilidade",
    imposto: "impostos",
    equipe: "parceiros",
    outro: "outro"
  };

  function brl(v) {
    return "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function dataBr(iso) {
    if (!iso) return "—";
    var p = String(iso).slice(0, 10).split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
  }
  function sem(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }
  function temaAtual() {
    // claro editorial é o padrão; escuro estúdio só quando escolhido
    try { return localStorage.getItem(TEMA_KEY) === "escuro" ? "escuro" : "claro"; }
    catch (e) { return "claro"; }
  }
  var RAIL_KEY = "cuida-bm-rail";
  function railEstaAberto() {
    try { return localStorage.getItem(RAIL_KEY) !== "fechado"; } catch (e) { return true; } // aberto por padrão
  }
  function salvaRail(aberto) {
    try { localStorage.setItem(RAIL_KEY, aberto ? "aberto" : "fechado"); } catch (e) { /* noop */ }
  }
  function aplicaTema(t) {
    document.body.setAttribute("data-bm-tema", t);
    document.body.setAttribute("data-emb-tema", t);
    try { localStorage.setItem(TEMA_KEY, t); } catch (e) { /* noop */ }
  }
  function svg(paths, size) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("width", String(size || 18));
    s.setAttribute("height", String(size || 18));
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "1.8");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = paths;
    return s;
  }
  function logoRail() {
    return el("img", { src: "../assets/img/logo/cuida-simbolo-vermelho-preenchido.png", alt: "Cuida Company", width: "30", height: "30", class: "bm-brand-sym" });
  }
  function studioHref() {
    var u = (estado && estado.config && estado.config.studio_url) || "/studio/";
    return u === "http://127.0.0.1:4330" ? "/studio/" : u;
  }
  function baixarTexto(nome, conteudo, mime) {
    var blob = new Blob([conteudo], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = el("a", { href: url, download: nome });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  }
  async function copiarTexto(texto, okMsg) {
    try {
      await navigator.clipboard.writeText(texto);
      notifica(okMsg || "Copiado pra área de transferência.");
    } catch (e) {
      notifica("Não consegui copiar automaticamente — seleciona e copia manualmente.", true);
    }
  }
  function notifica(texto, erro) {
    avisoAtual = { texto: texto || "", erro: !!erro };
    var box = document.getElementById("bm-recado-slot");
    if (!box) return;
    box.replaceChildren();
    if (texto) {
      box.appendChild(el("div", { class: "bm-recado" + (erro ? " is-erro" : ""), role: erro ? "alert" : "status", text: texto }));
    }
  }
  function fechaModal() {
    if (modalEl) { modalEl.remove(); modalEl = null; }
  }
  function abreModal(titulo, corpoNos, rodapeNos) {
    fechaModal();
    var btX = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "fechar (Esc)" });
    btX.addEventListener("click", fechaModal);
    var caixa = el("div", { class: "bm-modal", role: "dialog", "aria-modal": "true", "aria-label": titulo }, [
      el("div", { class: "bm-modal__head" }, [el("h2", { class: "bm-h2", text: titulo }), btX]),
      el("div", { style: "display:grid;gap:12px;" }, corpoNos),
      rodapeNos && rodapeNos.length ? el("div", { class: "bm-modal__foot" }, rodapeNos) : null
    ]);
    var back = el("div", { class: "bm-modal-back" }, [caixa]);
    back.addEventListener("click", function (ev) { if (ev.target === back) fechaModal(); });
    document.body.appendChild(back);
    modalEl = back;
    var primeiro = caixa.querySelector("input, select, textarea, button");
    if (primeiro) primeiro.focus();
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && modalEl) fechaModal();
  });

  function campo(rotulo, inputEl) {
    return el("div", { class: "bm-field" }, [
      el("label", { class: "bm-label", text: rotulo }),
      inputEl
    ]);
  }
  function selectDe(opcoes, valorAtual) {
    var s = el("select", { class: "bm-select" }, opcoes.map(function (o) {
      var opt = el("option", { value: o[0], text: o[1] });
      if (String(o[0]) === String(valorAtual || "")) opt.selected = true;
      return opt;
    }));
    return s;
  }
  function cliMapa() {
    var m = {};
    (estado.clientes || []).forEach(function (c) { m[c.id] = c; });
    return m;
  }
  function projMapa() {
    var m = {};
    (estado.projetos || []).forEach(function (p) { m[p.id] = p; });
    return m;
  }

  /* ============================================================ Recarregar & Pintar */
  async function recarregar(msgOk) {
    estado = await BM.carregarTudo();
    try { BM.sincronizarWorkspace(estado); } catch (e) { /* idem */ }
    if (msgOk) avisoAtual = { texto: msgOk, erro: false };
    pintar();
  }

  /* ============================================================ Modais de CRUD */
  function modalAcaoRapida() {
    var botoes = [
      ["Nova demanda", "Vai para cuida.demandas (pode já entrar na semana).", function () { fechaModal(); modalDemanda(null); }],
      ["Novo projeto", "Projeto de cliente ou produto próprio com escopo e horas/sem.", function () { fechaModal(); modalProjeto(null); }],
      ["Nova oportunidade comercial", "Lead, diagnóstico ou proposta no pipeline.", function () { fechaModal(); modalNegocio(null); }],
      ["Nova cobrança / parcela", "Setup, recorrência, Pix ou boleto.", function () { fechaModal(); modalCobranca(null); }],
      ["Novo cliente no Portal (/clientes/)", "Cria a conta logável do cliente e libera o portal.", function () { fechaModal(); modalNovoCliente(); }]
    ].map(function (item) {
      var b = el("button", { type: "button", class: "bm-item", style: "text-align:left;cursor:pointer;" }, [
        el("span", { class: "bm-item__titulo", text: item[0] }),
        el("span", { class: "bm-muted", style: "font-size:12.5px;", text: item[1] })
      ]);
      b.addEventListener("click", item[2]);
      return b;
    });
    abreModal("Criar agora", botoes, []);
  }

  function modalNovoCliente() {
    var inNome = el("input", { class: "bm-input", placeholder: "Ex.: KIRA, registro de marca" });
    var inContato = el("input", { class: "bm-input", placeholder: "Ex.: Maria Clara Teles" });
    var inInsta = el("input", { class: "bm-input", placeholder: "@handle" });
    var inEmail = el("input", { class: "bm-input", type: "email", placeholder: "cliente@exemplo.com" });
    var err = el("div", { class: "bm-mono", style: "color:#e25f5b;" });

    var salvar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "Criar conta do cliente" });
    salvar.addEventListener("click", async function () {
      err.textContent = "";
      if (!inNome.value.trim() || !inEmail.value.trim()) { err.textContent = "Nome e e-mail são obrigatórios."; return; }
      salvar.disabled = true;
      try {
        await API.criarCliente({ nome: inNome.value, contato: inContato.value, instagram: inInsta.value, email: inEmail.value });
        fechaModal();
        await recarregar("Cliente criado no portal /clientes/.");
      } catch (e) { err.textContent = e.message; salvar.disabled = false; }
    });
    abreModal("Novo cliente no Portal (/clientes/)", [
      campo("nome do cliente", inNome),
      el("div", { class: "bm-field-row" }, [campo("pessoa de contato", inContato), campo("instagram", inInsta)]),
      campo("e-mail de acesso ao portal", inEmail),
      err
    ], [salvar]);
  }

  function modalProjeto(proj) {
    var p = proj || {};
    var clis = [["", "— sem cliente externo (produto próprio) —"]].concat((estado.clientes || []).map(function (c) { return [c.id, c.nome]; }));
    var inNome = el("input", { class: "bm-input", value: p.nome || "", placeholder: "Ex.: Dossiê de Orí · Cortes" });
    var selCli = selectDe(clis, p.cliente_id || "");
    var selTipo = selectDe(Object.keys(LABEL_TIPO_PROJ).map(function (k) { return [k, LABEL_TIPO_PROJ[k]]; }), p.tipo || "cliente");
    var selStatus = selectDe(Object.keys(LABEL_STATUS_PROJ).map(function (k) { return [k, LABEL_STATUS_PROJ[k]]; }), p.status || "ativo");
    var selFase = selectDe(Object.keys(LABEL_FASE).map(function (k) { return [k, LABEL_FASE[k]]; }), p.fase || "execucao");
    var inHoras = el("input", { class: "bm-input", type: "number", step: "0.5", min: "0", max: "80", value: p.horas_semana != null ? String(p.horas_semana) : "2" });
    var inValor = el("input", { class: "bm-input", type: "number", step: "10", min: "0", value: p.valor_contrato != null ? String(p.valor_contrato) : "0" });
    var selMod = selectDe([["fechado", "fechado"], ["recorrente", "recorrente (mês)"], ["sessao", "por sessão"], ["produto", "produto / kit"]], p.modelo_cobranca || "fechado");
    var inMarco = el("input", { class: "bm-input", value: p.proximo_marco || "", placeholder: "Ex.: Entregar 5 cortes do Ep. 15" });
    var inPrazo = el("input", { class: "bm-input", type: "date", value: p.prazo || "" });
    var inDentro = el("textarea", { class: "bm-textarea", placeholder: "O que está fechado dentro do escopo..." });
    inDentro.value = p.escopo_dentro || "";
    var inFora = el("textarea", { class: "bm-textarea", placeholder: "O que fica de fora (protege limite)..." });
    inFora.value = p.escopo_fora || "";
    var inVault = el("input", { class: "bm-input", value: p.vault_pasta || "", placeholder: "projetos/dossie-de-ori" });
    var inStudio = el("input", { class: "bm-input", value: p.studio_slug || "", placeholder: "dossie-de-ori (opcional)" });
    var inNotion = el("input", { class: "bm-input", value: p.notion_url || "", placeholder: "https://notion.so/... (opcional)" });
    var err = el("div", { class: "bm-mono", style: "color:#e25f5b;" });

    var btSalvar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: proj ? "Salvar projeto" : "Criar projeto" });
    btSalvar.addEventListener("click", async function () {
      err.textContent = "";
      btSalvar.disabled = true;
      try {
        await BM.salvarProjeto({
          id: p.id, slug: p.slug, nome: inNome.value, cliente_id: selCli.value || null,
          tipo: selTipo.value, status: selStatus.value, fase: selFase.value,
          horas_semana: inHoras.value, valor_contrato: inValor.value, modelo_cobranca: selMod.value,
          proximo_marco: inMarco.value, prazo: inPrazo.value || null,
          escopo_dentro: inDentro.value, escopo_fora: inFora.value,
          vault_pasta: inVault.value, studio_slug: inStudio.value, notion_url: inNotion.value
        });
        fechaModal();
        await recarregar(proj ? "Projeto atualizado." : "Projeto criado.");
      } catch (e) { err.textContent = e.message; btSalvar.disabled = false; }
    });

    abreModal(proj ? "Editar projeto" : "Novo projeto", [
      campo("nome do projeto", inNome),
      el("div", { class: "bm-field-row" }, [campo("cliente vinculado (/clientes/)", selCli), campo("tipo", selTipo)]),
      el("div", { class: "bm-field-row3" }, [campo("status", selStatus), campo("fase", selFase), campo("horas / semana", inHoras)]),
      el("div", { class: "bm-field-row3" }, [campo("valor (R$)", inValor), campo("modelo", selMod), campo("prazo do marco", inPrazo)]),
      campo("próximo marco", inMarco),
      el("div", { class: "bm-field-row" }, [campo("escopo · dentro", inDentro), campo("escopo · fora", inFora)]),
      el("div", { class: "bm-field-row3" }, [campo("pasta no Vault", inVault), campo("slug no Cuida Studio", inStudio), campo("link Notion (opcional)", inNotion)]),
      err
    ], [btSalvar]);
  }

  function modalDemanda(dem) {
    var d = dem || {};
    var projs = [["", "— sem projeto vinculado —"]].concat((estado.projetos || []).map(function (p) { return [p.id, p.nome]; }));
    var inTit = el("input", { class: "bm-input", value: d.titulo || "", placeholder: "Ex.: Fechar SQL e Redirect URLs da área de clientes" });
    var selProj = selectDe(projs, d.projeto_id || "");
    var inProjTxt = el("input", { class: "bm-input", value: d.projeto || "", placeholder: "Nome curto (ex.: Cuida, KIRA, Órbita)" });
    var selSt = selectDe(Object.keys(LABEL_STATUS_DEM).map(function (k) { return [k, LABEL_STATUS_DEM[k]]; }), d.status || "nova");
    var selPr = selectDe([["alta", "alta"], ["media", "média"], ["baixa", "baixa"]], d.prioridade || "media");
    var selPeso = selectDe([["P", "P · 1h"], ["M", "M · 3h"], ["G", "G · 6h"]], d.peso || "M");
    var inPrazo = el("input", { class: "bm-input", type: "date", value: d.prazo || "" });
    var chkSem = el("input", { type: "checkbox", class: "bm-check" });
    chkSem.checked = !!d.na_semana;
    var inSit = el("input", { class: "bm-input", value: d.situacao || "", placeholder: "Linha curta de andamento atual..." });
    var inMd = el("textarea", { class: "bm-textarea", style: "min-height:130px;", placeholder: "Detalhes, dependências, próximo passo em markdown..." });
    inMd.value = d.corpo_md || "";
    var err = el("div", { class: "bm-mono", style: "color:#e25f5b;" });

    var corpo = [
      campo("título da demanda", inTit),
      el("div", { class: "bm-field-row" }, [campo("projeto vinculado", selProj), campo("rótulo do projeto", inProjTxt)]),
      el("div", { class: "bm-field-row3" }, [campo("status", selSt), campo("prioridade", selPr), campo("esforço", selPeso)]),
      el("div", { class: "bm-field-row" }, [
        campo("prazo", inPrazo),
        el("label", { style: "display:flex;align-items:center;gap:8px;padding-top:22px;cursor:pointer;" }, [chkSem, el("span", { text: "Entra no foco desta semana" })])
      ]),
      campo("situação atual (1 linha)", inSit),
      campo("notas / corpo em markdown", inMd)
    ];
    if (d.corpo_md && MD && MD.render) {
      corpo.push(el("details", { style: "border:1px solid var(--bm-borda);border-radius:var(--bm-r-md);padding:10px 12px;" }, [
        el("summary", { class: "bm-mono bm-muted", style: "cursor:pointer;", text: "prévia formatada da nota do Vault" }),
        el("div", { style: "margin-top:10px;font-size:13.5px;" }, [MD.render(d.corpo_md)])
      ]));
    }
    corpo.push(err);

    var btSalvar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: dem ? "Salvar demanda" : "Criar demanda" });
    btSalvar.addEventListener("click", async function () {
      err.textContent = "";
      btSalvar.disabled = true;
      try {
        var projObj = projMapa()[selProj.value];
        await BM.salvarDemanda({
          id: d.id, slug: d.slug, titulo: inTit.value,
          projeto_id: selProj.value || null,
          projeto: inProjTxt.value.trim() || (projObj ? projObj.nome : ""),
          cliente_id: (projObj && projObj.cliente_id) || d.cliente_id || null,
          status: selSt.value, prioridade: selPr.value, peso: selPeso.value,
          prazo: inPrazo.value || null, na_semana: chkSem.checked,
          situacao: inSit.value, corpo_md: inMd.value, arquivo: d.arquivo || null
        });
        fechaModal();
        await recarregar(dem ? "Demanda atualizada." : "Demanda criada.");
      } catch (e) { err.textContent = e.message; btSalvar.disabled = false; }
    });

    abreModal(dem ? "Detalhe da demanda" : "Nova demanda", corpo, [btSalvar]);
  }

  function modalNegocio(neg) {
    var n = neg || {};
    var clis = [["", "— lead novo / sem conta ainda —"]].concat((estado.clientes || []).map(function (c) { return [c.id, c.nome]; }));
    var inNome = el("input", { class: "bm-input", value: n.nome || "", placeholder: "Ex.: Opera Quatro · OS sob medida" });
    var inContato = el("input", { class: "bm-input", value: n.contato || "", placeholder: "Nome / @ / WhatsApp" });
    var selCli = selectDe(clis, n.cliente_id || "");
    var selEmb = selectDe(Object.keys(LABEL_EMBALAGEM).map(function (k) { return [k, LABEL_EMBALAGEM[k]]; }), n.embalagem || "consultoria");
    var selEtapa = selectDe(Object.keys(LABEL_ETAPA).map(function (k) { return [k, LABEL_ETAPA[k]]; }), n.etapa || "conversa");
    var selCont = selectDe(Object.keys(LABEL_CONTRATO).map(function (k) { return [k, LABEL_CONTRATO[k]]; }), n.status_contrato || "sem_contrato");
    var inSetup = el("input", { class: "bm-input", type: "number", step: "50", min: "0", value: n.valor_setup != null ? String(n.valor_setup) : "0" });
    var inMensal = el("input", { class: "bm-input", type: "number", step: "50", min: "0", value: n.valor_mensal != null ? String(n.valor_mensal) : "0" });
    var inFollow = el("input", { class: "bm-input", type: "date", value: n.followup_em || "" });
    var inProx = el("input", { class: "bm-input", value: n.proximo_passo || "", placeholder: "Ex.: Enviar link de agendamento / aguardar retorno" });
    var inNotas = el("textarea", { class: "bm-textarea", placeholder: "Contexto da negociação..." });
    inNotas.value = n.notas || "";
    var err = el("div", { class: "bm-mono", style: "color:#e25f5b;" });

    var btSalvar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: neg ? "Salvar negócio" : "Criar negócio" });
    btSalvar.addEventListener("click", async function () {
      err.textContent = ""; btSalvar.disabled = true;
      try {
        await BM.salvarNegocio({
          id: n.id, cliente_id: selCli.value || null, nome: inNome.value, contato: inContato.value,
          embalagem: selEmb.value, etapa: selEtapa.value, status_contrato: selCont.value,
          valor_setup: inSetup.value, valor_mensal: inMensal.value,
          followup_em: inFollow.value || null, proximo_passo: inProx.value, notas: inNotas.value
        });
        fechaModal();
        await recarregar(neg ? "Negócio atualizado." : "Oportunidade adicionada ao pipeline.");
      } catch (e) { err.textContent = e.message; btSalvar.disabled = false; }
    });

    abreModal(neg ? "Editar oportunidade" : "Nova oportunidade comercial", [
      campo("nome da oportunidade / cliente", inNome),
      el("div", { class: "bm-field-row" }, [campo("contato", inContato), campo("vincular conta existente", selCli)]),
      el("div", { class: "bm-field-row3" }, [campo("embalagem / oferta", selEmb), campo("etapa", selEtapa), campo("contrato", selCont)]),
      el("div", { class: "bm-field-row3" }, [campo("setup / fechado (R$)", inSetup), campo("recorrência/mês (R$)", inMensal), campo("próximo follow-up", inFollow)]),
      campo("próximo passo", inProx),
      campo("notas", inNotas),
      err
    ], [btSalvar]);
  }

  function modalCobranca(cob) {
    var c = cob || {};
    var clis = [["", "— informar nome abaixo —"]].concat((estado.clientes || []).map(function (x) { return [x.id, x.nome]; }));
    var projs = [["", "— opcional —"]].concat((estado.projetos || []).map(function (x) { return [x.id, x.nome]; }));
    var selCli = selectDe(clis, c.cliente_id || "");
    var selProj = selectDe(projs, c.projeto_id || "");
    var inCliNome = el("input", { class: "bm-input", value: c.cliente_nome || "", placeholder: "Ex.: Etico Digital, Imobiliário Quântico..." });
    var inDesc = el("input", { class: "bm-input", value: c.descricao || "", placeholder: "Ex.: Saldo 2ª LP · Mensalidade Dez" });
    var inValor = el("input", { class: "bm-input", type: "number", step: "10", min: "0", value: c.valor != null ? String(c.valor) : "0" });
    var inVenc = el("input", { class: "bm-input", type: "date", value: c.vencimento || BM.hojeIso() });
    var selTipo = selectDe([["setup", "setup"], ["recorrente", "recorrente"], ["avulso", "avulso"], ["kit", "kit / produto"]], c.tipo || "avulso");
    var selForma = selectDe([["pix", "Pix"], ["boleto", "Boleto"], ["asaas", "Asaas"], ["cartao", "Cartão"], ["transferencia", "Transferência"]], c.forma || "pix");
    var selSt = selectDe([["a_vencer", "a vencer"], ["atrasado", "em atraso"], ["pago", "pago"], ["cancelado", "cancelado"]], c.status || "a_vencer");
    var inPago = el("input", { class: "bm-input", type: "date", value: c.pago_em || "" });
    var inNotas = el("textarea", { class: "bm-textarea", placeholder: "Observação ou link do boleto/comprovante..." });
    inNotas.value = c.notas || "";
    var err = el("div", { class: "bm-mono", style: "color:#e25f5b;" });

    var btSalvar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: cob ? "Salvar cobrança" : "Registrar cobrança" });
    btSalvar.addEventListener("click", async function () {
      err.textContent = ""; btSalvar.disabled = true;
      try {
        var cliObj = cliMapa()[selCli.value];
        await BM.salvarCobranca({
          id: c.id, cliente_id: selCli.value || null, projeto_id: selProj.value || null,
          cliente_nome: inCliNome.value.trim() || (cliObj ? cliObj.nome : ""),
          descricao: inDesc.value, valor: inValor.value, vencimento: inVenc.value,
          tipo: selTipo.value, forma: selForma.value, status: selSt.value,
          pago_em: inPago.value || null, notas: inNotas.value
        });
        fechaModal();
        await recarregar(cob ? "Cobrança atualizada." : "Cobrança registrada.");
      } catch (e) { err.textContent = e.message; btSalvar.disabled = false; }
    });

    abreModal(cob ? "Editar cobrança" : "Nova cobrança / parcela", [
      el("div", { class: "bm-field-row" }, [campo("cliente da carteira", selCli), campo("ou nome livre", inCliNome)]),
      el("div", { class: "bm-field-row" }, [campo("descrição da parcela", inDesc), campo("projeto (opcional)", selProj)]),
      el("div", { class: "bm-field-row3" }, [campo("valor (R$)", inValor), campo("vencimento", inVenc), campo("status", selSt)]),
      el("div", { class: "bm-field-row3" }, [campo("tipo", selTipo), campo("forma", selForma), campo("pago em (se pago)", inPago)]),
      campo("notas", inNotas),
      err
    ], [btSalvar]);
  }

  function modalCusto(custo) {
    var cu = custo || {};
    var inNome = el("input", { class: "bm-input", value: cu.nome || "", placeholder: "Ex.: Claude / Supabase / Contadora" });
    var selCat = selectDe(Object.keys(LABEL_CAT_CUSTO).map(function (k) { return [k, LABEL_CAT_CUSTO[k]]; }), cu.categoria || "ferramentas");
    var inVal = el("input", { class: "bm-input", type: "number", step: "1", min: "0", value: cu.valor_mensal != null ? String(cu.valor_mensal) : "0" });
    var chkRec = el("input", { type: "checkbox", class: "bm-check" });
    chkRec.checked = cu.recorrente !== false;
    var err = el("div", { class: "bm-mono", style: "color:#e25f5b;" });

    var btSalvar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: custo ? "Salvar custo" : "Adicionar custo" });
    btSalvar.addEventListener("click", async function () {
      err.textContent = ""; btSalvar.disabled = true;
      try {
        await BM.salvarCusto({ id: cu.id, nome: inNome.value, categoria: selCat.value, valor_mensal: inVal.value, recorrente: chkRec.checked, mes_ref: chkRec.checked ? null : ui.caixaMes, ativo: cu.ativo !== false });
        fechaModal();
        await recarregar("Custo salvo.");
      } catch (e) { err.textContent = e.message; btSalvar.disabled = false; }
    });

    abreModal(custo ? "Editar custo operacional" : "Novo custo operacional", [
      campo("nome do custo", inNome),
      el("div", { class: "bm-field-row" }, [campo("categoria", selCat), campo("valor (R$)", inVal)]),
      el("label", { style: "display:flex;align-items:center;gap:8px;cursor:pointer;" }, [chkRec, el("span", { text: "Custo recorrente mensal" })]),
      err
    ], [btSalvar]);
  }

  function modalRecado(titulo, texto) {
    var ta = el("textarea", { class: "bm-textarea", style: "min-height:170px;" });
    ta.value = texto;
    var btCopiar = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "Copiar texto" });
    btCopiar.addEventListener("click", function () { copiarTexto(ta.value, "Recado copiado. Revisa antes de colar no WhatsApp."); });
    abreModal(titulo, [
      el("p", { class: "bm-muted", style: "margin:0;font-size:13px;", text: "Rascunho no tom da Cuida — nada é enviado automaticamente. Ajusta o que quiser e copia." }),
      ta
    ], [btCopiar]);
  }

  /* ============================================================ Visão 1: Mesa da Semana */
  function viewMesa() {
    var m = BM.calcularMetricas(estado);
    var cm = cliMapa();
    var studioUrl = studioHref();
    var blocos = [];

    // Cabeçalho
    var btNovaDem = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "+ Demanda" });
    btNovaDem.addEventListener("click", function () { modalDemanda({ na_semana: true }); });
    var btNovaCob = el("button", { type: "button", class: "bm-btn", text: "+ Cobrança" });
    btNovaCob.addEventListener("click", function () { modalCobranca(null); });
    var btNovoCli = el("button", { type: "button", class: "bm-btn", text: "+ Cliente Portal" });
    btNovoCli.addEventListener("click", modalNovoCliente);

    blocos.push(el("div", { class: "bm-head" }, [
      el("div", {}, [
        el("div", { class: "bm-mono bm-muted", text: "mesa da semana · " + dataBr(BM.hojeIso()) }),
        el("h1", { class: "bm-h1", tabindex: "-1", text: "Cuida Business. O que precisa de você agora?" })
      ]),
      el("div", { class: "bm-head__acoes" }, [
        btNovaDem, btNovaCob, btNovoCli,
        el("a", { class: "bm-btn bm-btn--ghost", href: studioUrl, target: "_blank", rel: "noopener noreferrer", text: "Cuida Studio ↗" })
      ])
    ]));

    // Aviso modo local (só quando ?local=1)
    if (API.modo === "local") {
      var btImp = el("button", { type: "button", class: "bm-btn bm-btn--sm", text: "Reimportar semente do Vault" });
      btImp.addEventListener("click", async function () {
        var n = await BM.importarSementeBusiness();
        await recarregar(n ? "Importados " + n + " registros novos do Vault." : "Semente já sincronizada.");
      });
      var btExp = el("button", { type: "button", class: "bm-btn bm-btn--sm", text: "Baixar backup JSON" });
      btExp.addEventListener("click", function () {
        baixarTexto("cuida-business-backup-" + BM.hojeIso() + ".json", JSON.stringify(estado, null, 2), "application/json");
      });
      var btLimp = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--perigo", text: "Limpar local" });
      btLimp.addEventListener("click", async function () {
        if (!window.confirm("Limpar todos os dados locais do Business Manager neste navegador?")) return;
        await BM.limparBusinessLocal();
        await recarregar("Dados locais do Business Manager limpos.");
      });
      blocos.push(el("div", { class: "bm-banner" }, [
        el("span", {}, [el("strong", { text: "Modo local (?local=1): " }), "dados salvos neste navegador com o mesmo schema do Supabase (cuida.*)."]),
        el("div", { class: "bm-item__acoes" }, [btImp, btExp, btLimp])
      ]));
    }

    // Bloco "Aguardando você agora" (máx. 3 cartões)
    var pendWrap = el("section", { style: "display:grid;gap:10px;" }, [
      el("div", { class: "bm-painel__head" }, [
        el("h2", { class: "bm-painel__titulo", text: "Aguardando você agora" }),
        el("span", { class: "bm-mono bm-faint", text: "máximo 3 prioridades reais" + (m.totalPendencias > 3 ? " · " + m.totalPendencias + " no total" : "") })
      ])
    ]);
    if (!m.pendencias.length) {
      pendWrap.appendChild(el("div", { class: "bm-item" }, [
        el("div", { class: "bm-item__titulo", text: "Nada travado aguardando você agora." }),
        el("div", { class: "bm-muted", style: "font-size:13px;", text: "Próximo passo natural: revisar o recorte da semana em Demandas ou checar os projetos ativos." })
      ]));
    } else {
      pendWrap.appendChild(el("div", { class: "bm-grid-3" }, m.pendencias.map(function (pd) {
        var tagCls = pd.urgencia === "acento" ? "bm-tag bm-tag--acento" : pd.urgencia === "aviso" ? "bm-tag bm-tag--aviso" : "bm-tag";
        return el("a", { class: "bm-pend" + (pd.urgencia === "acento" ? " bm-pend--acento" : ""), href: pd.href }, [
          el("div", { style: "display:grid;gap:8px;" }, [
            el("div", {}, [el("span", { class: tagCls, text: pd.badge })]),
            el("div", { class: "bm-pend__titulo", text: pd.titulo }),
            el("div", { class: "bm-pend__det", text: pd.detalhe })
          ]),
          el("span", { class: "bm-pend__acao", text: pd.acao })
        ]);
      })));
    }
    blocos.push(pendWrap);

    // Termômetros
    var cargaCls = m.pctCarga > 100 ? "is-acento" : m.pctCarga > 80 ? "is-aviso" : "";
    var pctSitioBar = m.metaSitio > 0 ? Math.min(100, Math.round((m.reservaSitioTotal / m.metaSitio) * 100)) : 0;
    var pctCiclo = m.metaCiclo > 0 ? Math.min(100, Math.round((m.recebidoTotal / m.metaCiclo) * 100)) : 0;
    var pctMes = (m.recebidoMes + m.aReceberMes) > 0 ? Math.round((m.recebidoMes / (m.recebidoMes + m.aReceberMes)) * 100) : 0;

    blocos.push(el("div", { class: "bm-grid-3" }, [
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "esforço sustentável · semana" }), el("span", { text: m.pctCarga + "%" })]),
        el("div", { class: "bm-kpi__val", text: m.horasTotal + "h / " + m.teto + "h" }),
        el("div", { class: "bm-barra" }, [el("div", { class: "bm-barra__fill " + cargaCls, style: "width:" + Math.min(100, m.pctCarga) + "%;" })]),
        el("div", { class: "bm-kpi__sub", text: m.horasProjetos + "h projetos ativos + " + m.horasDemandas + "h (" + m.demandasSemanaAbertas + " demandas)" })
      ]),
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "caixa do mês · " + m.mes }), el("span", { text: pctMes + "% recebido" })]),
        el("div", { class: "bm-kpi__val", text: brl(m.recebidoMes) }),
        el("div", { class: "bm-barra" }, [el("div", { class: "bm-barra__fill" + (m.atrasadoTotal > 0 ? " is-aviso" : ""), style: "width:" + pctMes + "%;" })]),
        el("div", { class: "bm-kpi__sub", text: "a receber: " + brl(m.aReceberMes) + (m.atrasadoTotal > 0 ? " · atrasado: " + brl(m.atrasadoTotal) : "") })
      ]),
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "reserva sítio (" + m.pctSitio + "%)" }), el("span", { text: pctSitioBar + "% de " + brl(m.metaSitio) })]),
        el("div", { class: "bm-kpi__val", text: brl(m.reservaSitioTotal) }),
        el("div", { class: "bm-barra" }, [el("div", { class: "bm-barra__fill", style: "width:" + pctSitioBar + "%;" })]),
        el("div", { class: "bm-kpi__sub", text: "ciclo " + brl(m.metaCiclo) + ": " + brl(m.recebidoTotal) + " (" + pctCiclo + "%)" })
      ])
    ]));

    // Dois painéis: Foco desta semana + Carteira ativa
    var demsSemana = (estado.demandas || []).filter(function (d) { return d.na_semana && d.status !== "feita"; });
    var painelSemana = el("div", { class: "bm-painel" }, [
      el("div", { class: "bm-painel__head" }, [
        el("h2", { class: "bm-painel__titulo", text: "Foco desta semana (" + demsSemana.length + ")" }),
        el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/demandas", text: "montar semana →" })
      ])
    ]);
    if (!demsSemana.length) {
      painelSemana.appendChild(el("p", { class: "bm-muted", style: "margin:0;font-size:13px;", text: "Nenhuma demanda marcada para esta semana ainda. Escolhe 3 a 5 prioridades em Demandas." }));
    } else {
      painelSemana.appendChild(el("div", { class: "bm-lista" }, demsSemana.slice(0, 7).map(function (dm) {
        var chk = el("input", { type: "checkbox", class: "bm-check", title: "Marcar como feita" });
        chk.addEventListener("change", async function () {
          await BM.atualizarDemandaParcial(dm.id, { status: "feita" });
          await recarregar("“" + dm.titulo + "” marcada como feita.");
        });
        var btVer = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "abrir" });
        btVer.addEventListener("click", function () { modalDemanda(dm); });
        return el("div", { class: "bm-item" }, [
          el("div", { class: "bm-item__topo" }, [
            el("div", { style: "display:flex;gap:10px;align-items:flex-start;min-width:0;flex:1;" }, [
              chk,
              el("div", { style: "display:grid;gap:4px;min-width:0;" }, [
                el("span", { class: "bm-item__titulo", text: dm.titulo }),
                el("div", { class: "bm-item__meta" }, [
                  dm.projeto ? el("span", { class: "bm-tag", text: dm.projeto }) : null,
                  el("span", { class: "bm-tag", text: (dm.peso || "M") + " · " + (BM.PESO_HORAS[dm.peso] || 3) + "h" }),
                  dm.status === "aguardando_mozi" ? el("span", { class: "bm-tag bm-tag--aviso", text: "aguardando você" }) : null
                ].filter(Boolean))
              ])
            ]),
            btVer
          ])
        ]);
      })));
    }

    var projsAtivos = (estado.projetos || []).filter(function (p) { return p.status === "ativo"; });
    var painelProjs = el("div", { class: "bm-painel" }, [
      el("div", { class: "bm-painel__head" }, [
        el("h2", { class: "bm-painel__titulo", text: "Carteira ativa (" + projsAtivos.length + ")" }),
        el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: "#/bm/projetos", text: "ver todos →" })
      ])
    ]);
    if (!projsAtivos.length) {
      painelProjs.appendChild(el("p", { class: "bm-muted", style: "margin:0;font-size:13px;", text: "Nenhum projeto ativo cadastrado ainda." }));
    } else {
      painelProjs.appendChild(el("div", { class: "bm-lista" }, projsAtivos.slice(0, 7).map(function (p) {
        var cli = p.cliente_id ? cm[p.cliente_id] : null;
        var acs = [];
        if (cli) acs.push(el("a", { class: "bm-btn bm-btn--sm", href: "#/c/" + cli.id, text: "Portal" }));
        if (p.studio_slug) acs.push(el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: studioUrl, target: "_blank", rel: "noopener noreferrer", text: "Studio ↗" }));
        var btEd = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "editar" });
        btEd.addEventListener("click", function () { modalProjeto(p); });
        acs.push(btEd);

        return el("div", { class: "bm-item" }, [
          el("div", { class: "bm-item__topo" }, [
            el("div", { style: "display:grid;gap:4px;min-width:0;" }, [
              el("span", { class: "bm-item__titulo", text: p.nome }),
              el("span", { class: "bm-muted", style: "font-size:12.5px;", text: p.proximo_marco || "Sem próximo marco definido" }),
              el("div", { class: "bm-item__meta" }, [
                el("span", { class: "bm-tag", text: LABEL_FASE[p.fase] || p.fase }),
                p.horas_semana ? el("span", { class: "bm-tag", text: p.horas_semana + "h/sem" }) : null,
                p.prazo ? el("span", { class: "bm-tag bm-tag--aviso", text: "prazo " + dataBr(p.prazo) }) : null
              ].filter(Boolean))
            ]),
            el("div", { class: "bm-item__acoes" }, acs)
          ])
        ]);
      })));
    }

    blocos.push(el("div", { class: "bm-grid-2" }, [painelSemana, painelProjs]));
    return blocos;
  }

  /* ============================================================ Visão 2: Clientes & Projetos */
  function viewProjetos() {
    var cm = cliMapa();
    var studioUrl = studioHref();
    var blocos = [];

    var btNovoProj = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "+ Novo projeto" });
    btNovoProj.addEventListener("click", function () { modalProjeto(null); });
    var btNovoCli = el("button", { type: "button", class: "bm-btn", text: "+ Novo cliente Portal" });
    btNovoCli.addEventListener("click", modalNovoCliente);

    blocos.push(el("div", { class: "bm-head" }, [
      el("div", {}, [
        el("div", { class: "bm-mono bm-muted", text: "carteira · escopos, prazos e portais" }),
        el("h1", { class: "bm-h1", tabindex: "-1", text: "Clientes & Projetos" })
      ]),
      el("div", { class: "bm-head__acoes" }, [btNovoProj, btNovoCli])
    ]));

    // Sub-abas
    var tabs = el("div", { class: "bm-tabs" }, [
      ["projetos", "Projetos (" + (estado.projetos || []).length + ")"],
      ["clientes", "Contas no Portal /clientes/ (" + (estado.clientes || []).length + ")"]
    ].map(function (t) {
      var b = el("button", { type: "button", class: "bm-tab" + (ui.projSub === t[0] ? " is-ativa" : ""), text: t[1] });
      b.addEventListener("click", function () { ui.projSub = t[0]; pintar(); });
      return b;
    }));

    var inBusca = el("input", { class: "bm-input", style: "max-width:280px;", value: ui.projBusca, placeholder: "Buscar cliente, projeto ou marco..." });
    inBusca.addEventListener("input", function () { ui.projBusca = inBusca.value; pintar(); });

    blocos.push(el("div", { class: "bm-filtros" }, [tabs, inBusca]));

    if (ui.projSub === "clientes") {
      var q = sem(ui.projBusca);
      var clis = (estado.clientes || []).filter(function (c) {
        return !q || sem(c.nome + " " + (c.contato || "") + " " + (c.instagram || "")).indexOf(q) >= 0;
      });
      if (!clis.length) {
        blocos.push(el("div", { class: "bm-painel" }, [el("p", { class: "bm-muted", style: "margin:0;", text: "Nenhuma conta encontrada no Portal /clientes/." })]));
      } else {
        blocos.push(el("div", { class: "bm-grid-2" }, clis.map(function (c) {
          var projsCli = (estado.projetos || []).filter(function (p) { return p.cliente_id === c.id; });
          return el("div", { class: "bm-item" }, [
            el("div", { class: "bm-item__topo" }, [
              el("div", { style: "display:grid;gap:4px;" }, [
                el("span", { class: "bm-item__titulo", text: c.nome }),
                el("span", { class: "bm-mono bm-muted", text: [c.contato, c.instagram, c.slug].filter(Boolean).join(" · ") }),
                el("div", { class: "bm-item__meta" }, [
                  el("span", { class: "bm-tag", text: projsCli.length + (projsCli.length === 1 ? " projeto ligado" : " projetos ligados") })
                ])
              ]),
              el("div", { class: "bm-item__acoes" }, [
                el("a", { class: "bm-btn bm-btn--sm bm-btn--primario", href: "#/c/" + c.id, text: "Abrir portal →" })
              ])
            ])
          ]);
        })));
      }
      return blocos;
    }

    // Filtro status projetos
    var stTabs = el("div", { class: "bm-tabs" }, [
      ["todos", "todos"], ["ativo", "ativos"], ["em_espera", "em espera"], ["pausado", "pausados"], ["concluido", "concluídos"]
    ].map(function (st) {
      var b = el("button", { type: "button", class: "bm-tab" + (ui.projStatus === st[0] ? " is-ativa" : ""), text: st[1] });
      b.addEventListener("click", function () { ui.projStatus = st[0]; pintar(); });
      return b;
    }));
    blocos.push(stTabs);

    var qb = sem(ui.projBusca);
    var lista = (estado.projetos || []).filter(function (p) {
      if (ui.projStatus !== "todos" && p.status !== ui.projStatus) return false;
      if (!qb) return true;
      var cli = p.cliente_id ? cm[p.cliente_id] : null;
      return sem(p.nome + " " + (p.proximo_marco || "") + " " + (p.escopo_dentro || "") + " " + (cli ? cli.nome : "")).indexOf(qb) >= 0;
    });

    if (!lista.length) {
      blocos.push(el("div", { class: "bm-painel" }, [el("p", { class: "bm-muted", style: "margin:0;", text: "Nenhum projeto nesse recorte." })]));
    } else {
      blocos.push(el("div", { class: "bm-grid-2" }, lista.map(function (p) {
        var cli = p.cliente_id ? cm[p.cliente_id] : null;
        var stTag = p.status === "ativo" ? "bm-tag bm-tag--ok" : p.status === "em_espera" ? "bm-tag bm-tag--aviso" : "bm-tag";
        var acs = [];
        if (cli) acs.push(el("a", { class: "bm-btn bm-btn--sm bm-btn--primario", href: "#/c/" + cli.id, text: "Portal cliente →" }));
        if (p.studio_slug) acs.push(el("a", { class: "bm-btn bm-btn--sm", href: studioUrl, target: "_blank", rel: "noopener noreferrer", text: "Cuida Studio ↗" }));
        if (p.notion_url) acs.push(el("a", { class: "bm-btn bm-btn--sm bm-btn--ghost", href: p.notion_url, target: "_blank", rel: "noopener noreferrer", text: "Notion ↗" }));
        var btEd = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Editar" });
        btEd.addEventListener("click", function () { modalProjeto(p); });
        var btDel = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--perigo", text: "Excluir" });
        btDel.addEventListener("click", async function () {
          if (!window.confirm("Excluir o projeto “" + p.nome + "”?")) return;
          await BM.excluirProjeto(p.id);
          await recarregar("Projeto excluído.");
        });
        acs.push(btEd, btDel);

        return el("div", { class: "bm-item" }, [
          el("div", { class: "bm-item__topo" }, [
            el("div", { style: "display:grid;gap:5px;" }, [
              el("span", { class: "bm-item__titulo", text: p.nome }),
              el("div", { class: "bm-item__meta" }, [
                el("span", { class: stTag, text: LABEL_STATUS_PROJ[p.status] || p.status }),
                el("span", { class: "bm-tag", text: LABEL_FASE[p.fase] || p.fase }),
                el("span", { class: "bm-tag", text: LABEL_TIPO_PROJ[p.tipo] || p.tipo }),
                p.horas_semana ? el("span", { class: "bm-tag", text: p.horas_semana + "h/sem" }) : null,
                Number(p.valor_contrato) > 0 ? el("span", { class: "bm-tag", text: brl(p.valor_contrato) + (p.modelo_cobranca === "recorrente" ? "/mês" : "") }) : null
              ].filter(Boolean))
            ]),
            p.prazo ? el("span", { class: "bm-mono bm-muted", text: "prazo " + dataBr(p.prazo) }) : null
          ]),
          p.proximo_marco ? el("div", { style: "font-size:13px;" }, [el("span", { class: "bm-mono bm-muted", text: "próximo marco: " }), p.proximo_marco]) : null,
          p.escopo_dentro ? el("div", { class: "bm-muted", style: "font-size:12.5px;" }, [el("strong", { text: "Dentro: " }), p.escopo_dentro]) : null,
          p.escopo_fora ? el("div", { class: "bm-faint", style: "font-size:12.5px;" }, [el("strong", { text: "Fora: " }), p.escopo_fora]) : null,
          p.vault_pasta ? el("div", { class: "bm-mono bm-faint", text: "vault: " + p.vault_pasta }) : null,
          el("div", { class: "bm-item__acoes", style: "border-top:1px solid var(--bm-borda);padding-top:8px;" }, acs)
        ]);
      })));
    }
    return blocos;
  }

  /* ============================================================ Visão 3: Demandas & Semana */
  function viewDemandas() {
    var m = BM.calcularMetricas(estado);
    var blocos = [];

    var btNova = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "+ Nova demanda" });
    btNova.addEventListener("click", function () { modalDemanda({ na_semana: ui.demFiltro === "semana" }); });

    blocos.push(el("div", { class: "bm-head" }, [
      el("div", {}, [
        el("div", { class: "bm-mono bm-muted", text: "cuida.demandas · separado do Embalo Pro (rotina pessoal)" }),
        el("h1", { class: "bm-h1", tabindex: "-1", text: "Demandas & Foco da Semana" })
      ]),
      el("div", { class: "bm-head__acoes" }, [btNova])
    ]));

    // Termômetro inline de carga da semana
    var cargaCls = m.pctCarga > 100 ? "is-acento" : m.pctCarga > 80 ? "is-aviso" : "";
    blocos.push(el("div", { class: "bm-kpi" }, [
      el("div", { class: "bm-kpi__rot" }, [
        el("span", { text: "capacidade da semana · projetos ativos (" + m.horasProjetos + "h) + demandas marcadas (" + m.horasDemandas + "h)" }),
        el("span", { text: m.horasTotal + "h / " + m.teto + "h (" + m.pctCarga + "%)" })
      ]),
      el("div", { class: "bm-barra" }, [el("div", { class: "bm-barra__fill " + cargaCls, style: "width:" + Math.min(100, m.pctCarga) + "%;" })]),
      m.horasTotal > m.teto
        ? el("div", { class: "bm-mono", style: "color:#e25f5b;", text: "Acima do teto sustentável em " + Math.round((m.horasTotal - m.teto) * 10) / 10 + "h — desmarca alguma demanda da semana antes de começar." })
        : el("div", { class: "bm-kpi__sub", text: "Folga de " + Math.round((m.teto - m.horasTotal) * 10) / 10 + "h abaixo do teto · pesos: P = 1h · M = 3h · G = 6h" })
    ]));

    // Filtros
    var dems = estado.demandas || [];
    var contSemana = dems.filter(function (d) { return d.na_semana && d.status !== "feita"; }).length;
    var contAg = dems.filter(function (d) { return d.status === "aguardando_mozi"; }).length;
    var contAtivas = dems.filter(function (d) { return d.status !== "feita" && d.status !== "pausada"; }).length;

    var tabs = el("div", { class: "bm-tabs" }, [
      ["semana", "Esta semana (" + contSemana + ")"],
      ["aguardando_mozi", "Aguardando você (" + contAg + ")"],
      ["ativas", "Ativas (" + contAtivas + ")"],
      ["em_andamento", "Em andamento"],
      ["nova", "Novas"],
      ["pausada", "Pausadas"],
      ["feita", "Feitas"],
      ["todas", "Todas (" + dems.length + ")"]
    ].map(function (t) {
      var b = el("button", { type: "button", class: "bm-tab" + (ui.demFiltro === t[0] ? " is-ativa" : ""), text: t[1] });
      b.addEventListener("click", function () { ui.demFiltro = t[0]; pintar(); });
      return b;
    }));

    var selPrio = selectDe([["todas", "Prioridade: todas"], ["alta", "Alta"], ["media", "Média"], ["baixa", "Baixa"]], ui.demPrio);
    selPrio.style.width = "auto";
    selPrio.addEventListener("change", function () { ui.demPrio = selPrio.value; pintar(); });

    var inBusca = el("input", { class: "bm-input", style: "max-width:250px;", value: ui.demBusca, placeholder: "Buscar demanda ou projeto..." });
    inBusca.addEventListener("input", function () { ui.demBusca = inBusca.value; pintar(); });

    blocos.push(el("div", { class: "bm-filtros" }, [tabs, el("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [selPrio, inBusca])]));

    var qb = sem(ui.demBusca);
    var filtradas = dems.filter(function (d) {
      if (ui.demFiltro === "semana" && !(d.na_semana && d.status !== "feita")) return false;
      else if (ui.demFiltro === "ativas" && (d.status === "feita" || d.status === "pausada")) return false;
      else if (["semana", "ativas", "todas"].indexOf(ui.demFiltro) < 0 && d.status !== ui.demFiltro) return false;
      if (ui.demPrio !== "todas" && d.prioridade !== ui.demPrio) return false;
      if (qb && sem(d.titulo + " " + (d.projeto || "") + " " + (d.situacao || "")).indexOf(qb) < 0) return false;
      return true;
    });

    // Ordenação: alta primeiro, depois aguardando_mozi
    var ordPrio = { alta: 0, media: 1, baixa: 2 };
    filtradas.sort(function (a, b) {
      var pa = ordPrio[a.prioridade] != null ? ordPrio[a.prioridade] : 1;
      var pb = ordPrio[b.prioridade] != null ? ordPrio[b.prioridade] : 1;
      if (pa !== pb) return pa - pb;
      return String(b.atualizado_em || "").localeCompare(String(a.atualizado_em || ""));
    });

    if (!filtradas.length) {
      blocos.push(el("div", { class: "bm-painel" }, [el("p", { class: "bm-muted", style: "margin:0;", text: "Nenhuma demanda nesse filtro." })]));
    } else {
      blocos.push(el("div", { class: "bm-lista" }, filtradas.map(function (dm) {
        var btSem = el("button", {
          type: "button",
          class: "bm-btn bm-btn--sm" + (dm.na_semana ? " bm-btn--acento" : ""),
          text: dm.na_semana ? "✓ na semana" : "+ semana"
        });
        btSem.addEventListener("click", async function () {
          await BM.atualizarDemandaParcial(dm.id, { na_semana: !dm.na_semana });
          await recarregar();
        });

        var pesoGrp = el("div", { class: "bm-peso-grp", role: "group", "aria-label": "Esforço da demanda" }, ["P", "M", "G"].map(function (ps) {
          var b = el("button", { type: "button", class: (dm.peso || "M") === ps ? "is-on" : "", text: ps, title: ps + " (" + BM.PESO_HORAS[ps] + "h)" });
          b.addEventListener("click", async function () {
            await BM.atualizarDemandaParcial(dm.id, { peso: ps });
            await recarregar();
          });
          return b;
        }));

        var selSt = selectDe(Object.keys(LABEL_STATUS_DEM).map(function (k) { return [k, LABEL_STATUS_DEM[k]]; }), dm.status);
        selSt.style.width = "auto";
        selSt.style.height = "28px";
        selSt.style.padding = "0 8px";
        selSt.style.fontSize = "12px";
        selSt.addEventListener("change", async function () {
          await BM.atualizarDemandaParcial(dm.id, { status: selSt.value });
          await recarregar();
        });

        var btDet = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Abrir" });
        btDet.addEventListener("click", function () { modalDemanda(dm); });
        var btDel = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--perigo", text: "Excluir" });
        btDel.addEventListener("click", async function () {
          if (!window.confirm("Excluir a demanda “" + dm.titulo + "”?")) return;
          await BM.excluirDemanda(dm.id);
          await recarregar("Demanda excluída.");
        });

        var prioCls = dm.prioridade === "alta" ? "bm-tag bm-tag--acento" : "bm-tag";
        return el("div", { class: "bm-item" }, [
          el("div", { class: "bm-item__topo" }, [
            el("div", { style: "display:grid;gap:5px;min-width:0;flex:1;" }, [
              el("span", { class: "bm-item__titulo", text: dm.titulo }),
              dm.situacao ? el("span", { class: "bm-muted", style: "font-size:12.5px;", text: dm.situacao }) : null,
              el("div", { class: "bm-item__meta" }, [
                dm.projeto ? el("span", { class: "bm-tag", text: dm.projeto }) : null,
                el("span", { class: prioCls, text: dm.prioridade || "média" }),
                dm.prazo ? el("span", { class: "bm-tag bm-tag--aviso", text: "prazo " + dataBr(dm.prazo) }) : null,
                dm.arquivo ? el("span", { class: "bm-mono bm-faint", text: dm.arquivo }) : null
              ].filter(Boolean))
            ]),
            el("div", { class: "bm-item__acoes" }, [btSem, pesoGrp, selSt, btDet, btDel])
          ])
        ]);
      })));
    }
    return blocos;
  }

  /* ============================================================ Visão 4: Comercial & Cobranças */
  function viewComercial() {
    var cm = cliMapa();
    var blocos = [];

    var btNovoNeg = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "+ Oportunidade" });
    btNovoNeg.addEventListener("click", function () { modalNegocio(null); });
    var btNovaCob = el("button", { type: "button", class: "bm-btn", text: "+ Cobrança" });
    btNovaCob.addEventListener("click", function () { modalCobranca(null); });

    blocos.push(el("div", { class: "bm-head" }, [
      el("div", {}, [
        el("div", { class: "bm-mono bm-muted", text: "manual v1 · revisão humana obrigatória antes de enviar qualquer mensagem" }),
        el("h1", { class: "bm-h1", tabindex: "-1", text: "Comercial, Contratos & Cobranças" })
      ]),
      el("div", { class: "bm-head__acoes" }, [btNovoNeg, btNovaCob])
    ]));

    var tabs = el("div", { class: "bm-tabs" }, [
      ["pipeline", "Pipeline (" + (estado.negocios || []).filter(function (n) { return n.etapa !== "perdido" && n.etapa !== "pausado"; }).length + ")"],
      ["cobrancas", "Cobranças & Parcelas (" + (estado.cobrancas || []).length + ")"]
    ].map(function (t) {
      var b = el("button", { type: "button", class: "bm-tab" + (ui.comSub === t[0] ? " is-ativa" : ""), text: t[1] });
      b.addEventListener("click", function () { ui.comSub = t[0]; location.hash = t[0] === "cobrancas" ? "#/bm/comercial/cobrancas" : "#/bm/comercial"; });
      return b;
    }));
    blocos.push(tabs);

    if (ui.comSub === "cobrancas") {
      // Filtros de cobrança
      var inMes = el("input", { class: "bm-input", type: "month", style: "width:auto;", value: ui.cobMes });
      inMes.addEventListener("change", function () { ui.cobMes = inMes.value; pintar(); });
      var btTodosMes = el("button", { type: "button", class: "bm-tab" + (!ui.cobMes ? " is-ativa" : ""), text: "todos os meses" });
      btTodosMes.addEventListener("click", function () { ui.cobMes = ui.cobMes ? "" : BM.hojeIso().slice(0, 7); pintar(); });

      var stTabs = el("div", { class: "bm-tabs" }, [
        ["todas", "todas"], ["atrasado", "em atraso"], ["a_vencer", "a vencer"], ["pago", "pagas"]
      ].map(function (st) {
        var b = el("button", { type: "button", class: "bm-tab" + (ui.cobStatus === st[0] ? " is-ativa" : ""), text: st[1] });
        b.addEventListener("click", function () { ui.cobStatus = st[0]; pintar(); });
        return b;
      }));
      blocos.push(el("div", { class: "bm-filtros" }, [stTabs, el("div", { style: "display:flex;gap:8px;align-items:center;" }, [inMes, btTodosMes])]));

      var cobs = (estado.cobrancas || []).filter(function (cb) {
        var st = BM.statusEfetivoCobranca(cb);
        if (ui.cobMes && String(cb.vencimento || "").slice(0, 7) !== ui.cobMes && String(cb.pago_em || "").slice(0, 7) !== ui.cobMes) return false;
        if (ui.cobStatus !== "todas" && st !== ui.cobStatus) return false;
        return true;
      });

      var totAberto = 0, totPago = 0;
      cobs.forEach(function (cb) {
        var st = BM.statusEfetivoCobranca(cb);
        if (st === "pago") totPago += Number(cb.valor) || 0;
        else if (st !== "cancelado") totAberto += Number(cb.valor) || 0;
      });
      blocos.push(el("div", { class: "bm-mono bm-muted", text: cobs.length + " lançamentos · pago: " + brl(totPago) + " · em aberto: " + brl(totAberto) }));

      if (!cobs.length) {
        blocos.push(el("div", { class: "bm-painel" }, [el("p", { class: "bm-muted", style: "margin:0;", text: "Nenhuma cobrança nesse recorte." })]));
      } else {
        blocos.push(el("div", { class: "bm-lista" }, cobs.map(function (cb) {
          var st = BM.statusEfetivoCobranca(cb);
          var cli = cb.cliente_id ? cm[cb.cliente_id] : null;
          var nomeCli = (cli && cli.nome) || cb.cliente_nome || "Cliente";
          var tagCls = st === "pago" ? "bm-tag bm-tag--ok" : st === "atrasado" ? "bm-tag bm-tag--acento" : "bm-tag bm-tag--aviso";

          var acs = [];
          if (st !== "pago") {
            var btPago = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ok", text: "Marcar pago ✓" });
            btPago.addEventListener("click", async function () {
              await BM.atualizarCobrancaParcial(cb.id, { status: "pago", pago_em: BM.hojeIso() });
              await recarregar("Baixa registrada em “" + cb.descricao + "”.");
            });
            var btRec = el("button", { type: "button", class: "bm-btn bm-btn--sm", text: "Recado WhatsApp" });
            btRec.addEventListener("click", function () {
              modalRecado("Recado de cobrança · " + nomeCli, BM.gerarRecadoCobranca(cb, nomeCli));
            });
            acs.push(btPago, btRec);
          }
          var btEd = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Editar" });
          btEd.addEventListener("click", function () { modalCobranca(cb); });
          var btDel = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--perigo", text: "Excluir" });
          btDel.addEventListener("click", async function () {
            if (!window.confirm("Excluir esta cobrança?")) return;
            await BM.excluirCobranca(cb.id);
            await recarregar("Cobrança excluída.");
          });
          acs.push(btEd, btDel);

          return el("div", { class: "bm-item" }, [
            el("div", { class: "bm-item__topo" }, [
              el("div", { style: "display:grid;gap:4px;" }, [
                el("span", { class: "bm-item__titulo", text: nomeCli + " · " + cb.descricao }),
                el("div", { class: "bm-item__meta" }, [
                  el("span", { class: tagCls, text: LABEL_COB_STATUS[st] || st }),
                  el("span", { class: "bm-tag", text: brl(cb.valor) }),
                  el("span", { class: "bm-tag", text: (cb.forma || "pix").toUpperCase() }),
                  el("span", { class: "bm-mono bm-muted", text: "venc. " + dataBr(cb.vencimento) + (cb.pago_em ? " · pago " + dataBr(cb.pago_em) : "") })
                ])
              ]),
              el("div", { class: "bm-item__acoes" }, acs)
            ])
          ]);
        })));
      }
      return blocos;
    }

    // Sub-visão Pipeline
    var abertos = (estado.negocios || []).filter(function (n) { return ["conversa", "diagnostico", "proposta", "contrato"].indexOf(n.etapa) >= 0; });
    var sumSetup = abertos.reduce(function (acc, n) { return acc + (Number(n.valor_setup) || 0); }, 0);
    var sumMensal = abertos.reduce(function (acc, n) { return acc + (Number(n.valor_mensal) || 0); }, 0);
    blocos.push(el("div", { class: "bm-mono bm-muted", text: abertos.length + " negociações abertas · potencial: " + brl(sumSetup) + " setup + " + brl(sumMensal) + "/mês" }));

    var pipe = el("div", { class: "bm-pipe" }, ORDEM_ETAPAS.map(function (et) {
      var itens = (estado.negocios || []).filter(function (n) { return n.etapa === et; });
      return el("div", { class: "bm-col" }, [
        el("div", { class: "bm-col__head" }, [
          el("span", { text: LABEL_ETAPA[et] }),
          el("span", { text: String(itens.length) })
        ])
      ].concat(itens.length ? itens.map(function (n) {
        var idx = ORDEM_ETAPAS.indexOf(n.etapa);
        var acs = [];
        if (idx >= 0 && idx < ORDEM_ETAPAS.length - 1) {
          var prox = ORDEM_ETAPAS[idx + 1];
          var btAv = el("button", { type: "button", class: "bm-btn bm-btn--sm", text: "→ " + LABEL_ETAPA[prox] });
          btAv.addEventListener("click", async function () {
            await BM.salvarNegocio(Object.assign({}, n, { etapa: prox }));
            await recarregar(n.nome + " avançou para " + LABEL_ETAPA[prox] + ".");
          });
          acs.push(btAv);
        }
        if (n.etapa === "fechado") {
          var btConv = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ok", text: "Virar projeto + cobrança" });
          btConv.addEventListener("click", function () { converterNegocio(n); });
          acs.push(btConv);
        } else {
          var btZap = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Follow-up" });
          btZap.addEventListener("click", function () { modalRecado("Follow-up · " + n.nome, BM.gerarRecadoFollowup(n)); });
          acs.push(btZap);
        }
        var btEd = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Editar" });
        btEd.addEventListener("click", function () { modalNegocio(n); });
        var btDel = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--perigo", text: "×" });
        btDel.title = "Excluir";
        btDel.addEventListener("click", async function () {
          if (!window.confirm("Excluir “" + n.nome + "” do pipeline?")) return;
          await BM.excluirNegocio(n.id);
          await recarregar("Oportunidade excluída.");
        });
        acs.push(btEd, btDel);

        var vencido = n.followup_em && n.followup_em <= BM.hojeIso() && n.etapa !== "fechado";
        return el("div", { class: "bm-item" }, [
          el("div", { class: "bm-item__titulo", text: n.nome }),
          n.contato ? el("div", { class: "bm-mono bm-muted", text: n.contato }) : null,
          el("div", { class: "bm-item__meta" }, [
            el("span", { class: "bm-tag", text: LABEL_EMBALAGEM[n.embalagem] || n.embalagem }),
            Number(n.valor_setup) > 0 ? el("span", { class: "bm-tag", text: brl(n.valor_setup) }) : null,
            Number(n.valor_mensal) > 0 ? el("span", { class: "bm-tag bm-tag--ok", text: brl(n.valor_mensal) + "/m" }) : null,
            n.status_contrato && n.status_contrato !== "sem_contrato" ? el("span", { class: "bm-tag", text: "contrato: " + LABEL_CONTRATO[n.status_contrato] }) : null,
            n.followup_em ? el("span", { class: "bm-tag" + (vencido ? " bm-tag--acento" : ""), text: "f/u " + dataBr(n.followup_em) }) : null
          ].filter(Boolean)),
          n.proximo_passo ? el("div", { class: "bm-muted", style: "font-size:12px;", text: n.proximo_passo }) : null,
          el("div", { class: "bm-item__acoes" }, acs)
        ]);
      }) : [el("p", { class: "bm-faint bm-mono", style: "margin:0;", text: "vazio" })]));
    }));
    blocos.push(pipe);

    var arq = (estado.negocios || []).filter(function (n) { return n.etapa === "pausado" || n.etapa === "perdido"; });
    if (arq.length) {
      blocos.push(el("details", { class: "bm-painel" }, [
        el("summary", { class: "bm-mono bm-muted", style: "cursor:pointer;", text: "Pausados / encerrados (" + arq.length + ")" }),
        el("div", { class: "bm-lista", style: "margin-top:10px;" }, arq.map(function (n) {
          var btEd = el("button", { type: "button", class: "bm-btn bm-btn--sm", text: "Reabrir / editar" });
          btEd.addEventListener("click", function () { modalNegocio(n); });
          return el("div", { class: "bm-item" }, [
            el("div", { class: "bm-item__topo" }, [
              el("div", {}, [el("strong", { text: n.nome }), el("span", { class: "bm-mono bm-muted", text: " · " + LABEL_ETAPA[n.etapa] + (n.proximo_passo ? " · " + n.proximo_passo : "") })]),
              btEd
            ])
          ]);
        }))
      ]));
    }
    return blocos;
  }

  // negócio fechado vira projeto ativo + cobrança inicial (usado no pipeline antigo e no Embalo)
  async function converterNegocio(n) {
    var proj = await BM.salvarProjeto({
              cliente_id: n.cliente_id || null,
              nome: n.nome,
              tipo: n.embalagem === "conteudo" ? "conteudo" : n.embalagem === "consultoria" || n.embalagem === "criando_em_paz" ? "consultoria" : "cliente",
              status: "ativo",
              fase: "execucao",
              valor_contrato: Number(n.valor_setup) || Number(n.valor_mensal) || 0,
              modelo_cobranca: Number(n.valor_mensal) > 0 ? "recorrente" : "fechado",
              proximo_marco: n.proximo_passo || "Onboarding e kick-off"
            });
            var valorIni = Number(n.valor_setup) || Number(n.valor_mensal) || 0;
            if (valorIni > 0) {
              await BM.salvarCobranca({
                cliente_id: n.cliente_id || null,
                projeto_id: proj.id,
                negocio_id: n.id,
                cliente_nome: n.nome,
                descricao: Number(n.valor_setup) > 0 ? "Setup / entrada" : "1ª mensalidade",
                tipo: Number(n.valor_setup) > 0 ? "setup" : "recorrente",
                valor: valorIni,
                vencimento: BM.hojeIso(),
                status: "a_vencer"
              });
            }
    await recarregar("Projeto e cobrança inicial criados para “" + n.nome + "”.");
  }

  /* ============================================================ Visão 5: Caixa & Metas */
  function viewCaixa() {
    var m = BM.calcularMetricas(estado, ui.caixaMes);
    var cfg = estado.config || {};
    var blocos = [];

    var inMes = el("input", { class: "bm-input", type: "month", style: "width:auto;", value: ui.caixaMes });
    inMes.addEventListener("change", function () { ui.caixaMes = inMes.value; pintar(); });
    var btNovoCusto = el("button", { type: "button", class: "bm-btn", text: "+ Custo operacional" });
    btNovoCusto.addEventListener("click", function () { modalCusto(null); });

    blocos.push(el("div", { class: "bm-head" }, [
      el("div", {}, [
        el("div", { class: "bm-mono bm-muted", text: "caixa PJ da Cuida · separado da LIBERDADE 3.0 (orçamento pessoal)" }),
        el("h1", { class: "bm-h1", tabindex: "-1", text: "Caixa, Metas & Espelho Vault" })
      ]),
      el("div", { class: "bm-head__acoes" }, [inMes, btNovoCusto])
    ]));

    blocos.push(el("div", { class: "bm-grid-4" }, [
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "recebido · " + ui.caixaMes })]),
        el("div", { class: "bm-kpi__val", text: brl(m.recebidoMes) }),
        el("div", { class: "bm-kpi__sub", text: "cobranças pagas no mês" })
      ]),
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "a receber · " + ui.caixaMes })]),
        el("div", { class: "bm-kpi__val", text: brl(m.aReceberMes) }),
        el("div", { class: "bm-kpi__sub", text: m.atrasadoTotal > 0 ? "atraso acumulado: " + brl(m.atrasadoTotal) : "sem atrasos" })
      ]),
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "custos diretos · mês" })]),
        el("div", { class: "bm-kpi__val", text: brl(m.custosMes) }),
        el("div", { class: "bm-kpi__sub", text: "ferramentas, IA, infra e contabilidade" })
      ]),
      el("div", { class: "bm-kpi" }, [
        el("div", { class: "bm-kpi__rot" }, [el("span", { text: "saldo + reserva sítio" })]),
        el("div", { class: "bm-kpi__val", text: brl(m.saldoMes) }),
        el("div", { class: "bm-kpi__sub", text: "reserva Sítio no mês (" + m.pctSitio + "%): " + brl(m.reservaSitioMes) })
      ])
    ]));

    // Painel esquerdo: Metas & Regra de Alocação / Painel direito: Custos operacionais
    var inCiclo = el("input", { class: "bm-input", type: "number", step: "1000", value: String(cfg.meta_ciclo != null ? cfg.meta_ciclo : 150000) });
    var inSitio = el("input", { class: "bm-input", type: "number", step: "1000", value: String(cfg.meta_sitio != null ? cfg.meta_sitio : 70000) });
    var inPct = el("input", { class: "bm-input", type: "number", step: "1", min: "0", max: "100", value: String(cfg.pct_sitio != null ? cfg.pct_sitio : 15) });
    var inIni = el("input", { class: "bm-input", type: "number", step: "100", min: "0", value: String(cfg.sitio_acumulado_inicial != null ? cfg.sitio_acumulado_inicial : 0) });
    var inTeto = el("input", { class: "bm-input", type: "number", step: "1", min: "1", max: "80", value: String(cfg.teto_horas_semana != null ? cfg.teto_horas_semana : 25) });
    var inStudio = el("input", { class: "bm-input", value: studioHref() });
    var btSalvaCfg = el("button", { type: "button", class: "bm-btn bm-btn--primario", text: "Salvar metas & teto" });
    btSalvaCfg.addEventListener("click", async function () {
      await BM.salvarConfig({
        meta_ciclo: inCiclo.value, meta_sitio: inSitio.value, pct_sitio: inPct.value,
        sitio_acumulado_inicial: inIni.value, teto_horas_semana: inTeto.value, studio_url: inStudio.value
      });
      await recarregar("Metas, alocação do Sítio e teto semanal salvos.");
    });

    var painelMetas = el("div", { class: "bm-painel" }, [
      el("div", { class: "bm-painel__head" }, [
        el("h2", { class: "bm-painel__titulo", text: "Metas do ciclo, Sítio & Capacidade" }),
        el("span", { class: "bm-tag bm-tag--ok", text: "Sítio: " + brl(m.reservaSitioTotal) })
      ]),
      el("div", { class: "bm-field-row" }, [campo("meta do ciclo (R$)", inCiclo), campo("meta entrada Sítio (R$)", inSitio)]),
      el("div", { class: "bm-field-row" }, [campo("% de cada recebimento pro Sítio", inPct), campo("já guardado pro Sítio (R$)", inIni)]),
      el("div", { class: "bm-field-row" }, [campo("teto sustentável (horas/semana)", inTeto), campo("URL do Cuida Studio", inStudio)]),
      el("div", { style: "display:flex;justify-content:flex-end;" }, [btSalvaCfg])
    ]);

    var custos = estado.custos || [];
    var painelCustos = el("div", { class: "bm-painel" }, [
      el("div", { class: "bm-painel__head" }, [
        el("h2", { class: "bm-painel__titulo", text: "Custos operacionais (" + custos.length + ")" }),
        el("span", { class: "bm-mono bm-muted", text: brl(m.custosMes) + "/mês" })
      ]),
      custos.length ? el("div", { class: "bm-lista" }, custos.map(function (c) {
        var btEd = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Editar" });
        btEd.addEventListener("click", function () { modalCusto(c); });
        var btDel = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--perigo", text: "×" });
        btDel.addEventListener("click", async function () {
          if (!window.confirm("Excluir o custo “" + c.nome + "”?")) return;
          await BM.excluirCusto(c.id);
          await recarregar("Custo removido.");
        });
        return el("div", { class: "bm-item" }, [
          el("div", { class: "bm-item__topo" }, [
            el("div", {}, [
              el("span", { class: "bm-item__titulo", text: c.nome }),
              el("div", { class: "bm-mono bm-muted", text: (LABEL_CAT_CUSTO[c.categoria] || c.categoria) + (c.recorrente ? " · mensal" : " · avulso") })
            ]),
            el("div", { class: "bm-item__acoes" }, [
              el("span", { class: "bm-tag", text: brl(c.valor_mensal) }),
              btEd, btDel
            ])
          ])
        ]);
      })) : el("p", { class: "bm-muted", style: "margin:0;font-size:13px;", text: "Nenhum custo cadastrado ainda (Claude, Supabase, domínios, contadora...)." })
    ]);

    blocos.push(el("div", { class: "bm-grid-2" }, [painelMetas, painelCustos]));

    // Espelho para o Vault (Áreas/Financeiro/visao-geral.md)
    var mdFin = BM.gerarMarkdownFinanceiro(estado, ui.caixaMes);
    var btCopMd = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--primario", text: "Copiar visao-geral.md" });
    btCopMd.addEventListener("click", function () { copiarTexto(mdFin, "Markdown de Áreas/Financeiro/visao-geral.md copiado."); });
    var btBaixMd = el("button", { type: "button", class: "bm-btn bm-btn--sm", text: "Baixar .md" });
    btBaixMd.addEventListener("click", function () { baixarTexto("visao-geral.md", mdFin, "text/markdown;charset=utf-8"); });
    var btBaixJson = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost", text: "Baixar snapshot JSON" });
    btBaixJson.addEventListener("click", function () {
      baixarTexto("cuida-business-snapshot-" + BM.hojeIso() + ".json", JSON.stringify(estado, null, 2), "application/json");
    });

    blocos.push(el("div", { class: "bm-painel" }, [
      el("div", { class: "bm-painel__head" }, [
        el("h2", { class: "bm-painel__titulo", text: "Espelho limpo para o Vault (Áreas/Financeiro/visao-geral.md)" }),
        el("div", { class: "bm-item__acoes" }, [btCopMd, btBaixMd, btBaixJson])
      ]),
      el("pre", { class: "bm-pre", text: mdFin })
    ]));

    return blocos;
  }

  /* ============================================================ Drawer (mobile) */
  var drawerAberto = false, drawerOrigem = null;
  function abreDrawer(origem) {
    var sh = document.querySelector(".bm-shell");
    if (!sh) return;
    drawerAberto = true; drawerOrigem = origem || null;
    sh.classList.add("is-drawer");
    if (origem) { origem.setAttribute("aria-expanded", "true"); origem.setAttribute("aria-label", "fechar menu"); }
    var primeiro = sh.querySelector(".bm-rail a, .bm-rail button");
    if (primeiro) primeiro.focus();
  }
  function fechaDrawer() {
    var sh = document.querySelector(".bm-shell");
    if (!drawerAberto || !sh) return;
    drawerAberto = false;
    sh.classList.remove("is-drawer");
    if (drawerOrigem) { drawerOrigem.setAttribute("aria-expanded", "false"); drawerOrigem.setAttribute("aria-label", "abrir menu"); drawerOrigem.focus(); }
  }
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && drawerAberto && !modalEl) fechaDrawer();
  });
  // captura global: "n" fora de campo de texto, ou Cmd/Ctrl+K em qualquer lugar
  document.addEventListener("keydown", function (ev) {
    var EMB = window.CUIDA_EMBALO;
    if (!EMB || !EMB.captura || !raizAtual || !estado || modalEl) return;
    var alvo = ev.target, emCampo = alvo && (alvo.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName));
    var atalhoK = (ev.metaKey || ev.ctrlKey) && !ev.altKey && (ev.key === "k" || ev.key === "K");
    var atalhoN = !emCampo && !ev.metaKey && !ev.ctrlKey && !ev.altKey && (ev.key === "n" || ev.key === "N");
    if (!atalhoK && !atalhoN) return;
    ev.preventDefault();
    EMB.captura(kitEmbalo(BM.calcularMetricas(estado)), modalAcaoRapida);
  });

  // tudo que os módulos do Embalo (js/embalo-modulos.js) precisam do BM
  function kitEmbalo(m) {
    return {
      el: el, svg: svg, get estado() { return estado; }, m: m, BM: BM, API: API, perfil: ctxAtual.perfil,
      recarregar: recarregar, pintar: pintar, notifica: notifica,
      modalDemanda: modalDemanda, abreModal: abreModal, fechaModal: fechaModal,
      campo: campo, selectDe: selectDe, dataBr: dataBr, brl: brl, sem: sem,
      studioHref: studioHref, LABEL_STATUS_DEM: LABEL_STATUS_DEM,
      sub: ctxAtual.sub || "",
      modalProjeto: modalProjeto, modalNovoCliente: modalNovoCliente, modalNegocio: modalNegocio,
      modalCobranca: modalCobranca, modalCusto: modalCusto, modalRecado: modalRecado,
      converterNegocio: converterNegocio, copiarTexto: copiarTexto, baixarTexto: baixarTexto,
      LABEL_STATUS_PROJ: LABEL_STATUS_PROJ, LABEL_FASE: LABEL_FASE, LABEL_TIPO_PROJ: LABEL_TIPO_PROJ,
      LABEL_ETAPA: LABEL_ETAPA, ORDEM_ETAPAS: ORDEM_ETAPAS, LABEL_EMBALAGEM: LABEL_EMBALAGEM,
      LABEL_CONTRATO: LABEL_CONTRATO, LABEL_COB_STATUS: LABEL_COB_STATUS, LABEL_CAT_CUSTO: LABEL_CAT_CUSTO,
      temaAtual: temaAtual, aplicaTema: aplicaTema, secao: ctxAtual.secao || "inicio",
      caixaMes: function (v) { if (v) ui.caixaMes = v; return ui.caixaMes; }
    };
  }

  /* cópia mais nova do workspace chegou do servidor: repinta a tela aberta (sem tirar o foco de quem tá digitando) */
  window.addEventListener("cuida-workspace-atualizado", function () {
    var ativo = document.activeElement;
    var digitando = ativo && raizAtual && raizAtual.contains(ativo) && /^(INPUT|TEXTAREA|SELECT)$/.test(ativo.tagName);
    if (!digitando) { pintar(); return; }
    ativo.addEventListener("blur", function () { setTimeout(pintar, 0); }, { once: true });
  });

  /* ============================================================ Shell & Render */
  function pintar() {
    if (!raizAtual || !ctxAtual || !estado) return;
    var EMB = window.CUIDA_EMBALO;
    var sec = ctxAtual.secao || "inicio";
    if (sec === "mesa" && EMB) sec = "inicio";
    if (sec === "comercial" && ctxAtual.sub === "cobrancas") ui.comSub = "cobrancas";
    var m = BM.calcularMetricas(estado);
    var tema = temaAtual();
    var studioUrl = studioHref();

    var titulos = {
      mesa: "Mesa da Semana",
      projetos: "Clientes & Projetos",
      demandas: "Demandas & Semana",
      comercial: "Comercial & Cobranças",
      caixa: "Caixa & Metas"
    };
    if (EMB) Object.keys(EMB.TITULOS).forEach(function (k) { titulos[k] = EMB.TITULOS[k]; });
    document.title = (titulos[sec] || "Embalo") + " · Embalo";

    // Rail esquerdo: colapsado (56px, só ícone + tooltip) ou aberto (232px, ícone + nome). Estado em localStorage.
    var railAberto = railEstaAberto();
    function itemRail(tag, attrs, icone, nome) {
      attrs["aria-label"] = nome;
      attrs["data-dica"] = nome;
      return el(tag, attrs, [icone, el("span", { class: "bm-rail__txt", "aria-hidden": "true", text: nome })]);
    }
    var btLogo = EMB
      ? el("button", { type: "button", class: "bm-rail__logo", "aria-label": "Embalo, início", "data-dica": "Embalo, início" }, [
          logoRail(),
          el("span", { class: "bm-rail__txt bm-rail__brand", "aria-hidden": "true" }, [
            el("strong", { text: "EMBALO" }),
            el("small", { text: "CUIDA COMPANY" })
          ])
        ])
      : itemRail("button", { type: "button", class: "bm-rail__logo" }, logoRail(), "Cuida Business, início");
    btLogo.addEventListener("click", function () { location.hash = EMB ? "#/bm/inicio" : "#/bm/mesa"; });

    var btAdd = EMB ? null : itemRail("button", { type: "button", class: "bm-rail__add" }, el("span", { class: "bm-rail__mais", "aria-hidden": "true", text: "+" }), "Criar agora");
    if (btAdd) btAdd.addEventListener("click", function () { modalAcaoRapida(); });

    var navDefs = [
      ["mesa", "Mesa da Semana", '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5Z"/>'],
      ["projetos", "Clientes & Projetos", '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v16"/>'],
      ["demandas", "Demandas & Semana", '<path d="M4 6h16M4 12h11M4 18h8"/><path d="m16 16 2 2 4-4"/>'],
      ["comercial", "Comercial & Cobranças", '<path d="M3 17 9 11l4 4 8-8"/><path d="M16 7h5v5"/>'],
      ["caixa", "Caixa & Metas", '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>']
    ];
    var studioAtivo = false;
    // href próprio abre na mesma aba; só `externo` força nova aba. Item sem secId (ex.: Casa) nunca fica "ativo".
    function navItem(secId, nome, icone, href, externo) {
      var ativo = !!secId && sec === secId;
      var at = { class: "bm-rail__btn" + (ativo ? " is-ativo" : ""), href: href || "#/bm/" + secId, "aria-current": ativo ? "page" : null };
      if (externo) { at.target = "_blank"; at.rel = "noopener noreferrer"; }
      var a = itemRail("a", at, svg(icone), nome);
      a.addEventListener("click", fechaDrawer);
      return a;
    }
    var navEls = [], navSistema = [];
    if (EMB) {
      EMB.NAV.forEach(function (bl) {
        var itens = bl.itens.map(function (it) {
          return navItem(it.secao, it.nome, it.icone, it.href || (it.externo ? studioUrl : null), it.externo);
        });
        if (bl.id === "sistema") { navSistema = itens; return; }
        if (!itens.length) return;
        navEls.push(el("div", { class: "bm-rail__bloco", "aria-hidden": "true", text: bl.rotulo }));
        navEls = navEls.concat(itens);
      });
      studioAtivo = true;
    } else {
      navEls = navDefs.map(function (n) { return navItem(n[0], n[1], n[2]); });
    }

    var btStudio = studioAtivo ? null : itemRail("a", { class: "bm-rail__btn", href: studioUrl },
      svg('<rect x="3" y="5" width="15" height="14" rx="2"/><path d="m18 10 4-2v8l-4-2"/>'), "Cuida Studio");

    var btTema = itemRail("button", { type: "button", class: "bm-rail__btn" },
      svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
      tema === "escuro" ? "Tema claro" : "Tema escuro");
    btTema.addEventListener("click", function () {
      aplicaTema(temaAtual() === "escuro" ? "claro" : "escuro");
      pintar();
    });

    var btRail = itemRail("button", { type: "button", class: "bm-rail__btn bm-rail__toggle", "aria-expanded": String(railAberto), "aria-controls": "bm-rail" },
      svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/><path d="' + (railAberto ? "m16 10-2 2 2 2" : "m13 10 2 2-2 2") + '"/>'),
      railAberto ? "Recolher menu" : "Abrir menu");
    btRail.addEventListener("click", function () {
      railAberto = !railAberto;
      salvaRail(railAberto);
      shell.classList.toggle("is-rail-aberto", railAberto);
      btRail.setAttribute("aria-expanded", String(railAberto));
      var nome = railAberto ? "Recolher menu" : "Abrir menu";
      btRail.setAttribute("aria-label", nome); btRail.setAttribute("data-dica", nome);
      btRail.querySelector(".bm-rail__txt").textContent = nome;
      btRail.querySelector("svg path:last-child").setAttribute("d", railAberto ? "m16 10-2 2 2 2" : "m13 10 2 2-2 2");
    });

    var rail = el("nav", { class: "bm-rail", id: "bm-rail", "aria-label": "Business Manager" }, [
      btLogo, btAdd
    ].concat(navEls).concat([
      btStudio ? el("div", { class: "bm-rail__sep" }) : null,
      btStudio,
      el("div", { class: "bm-rail__spacer" }),
      EMB ? el("div", { class: "bm-rail__bloco", "aria-hidden": "true", text: "sistema" }) : null
    ]).concat(navSistema).concat([
      btTema,
      btRail
    ]));

    // Topbar
    var btSair = el("button", { type: "button", class: "bm-btn-ico", "aria-label": "Sair", title: "Sair" },
      [svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>', 18)]);
    btSair.addEventListener("click", function () { if (ctxAtual.sair) ctxAtual.sair(); });

    var swMenu = el("div", { class: "bm-sw__menu", id: "bm-sw-menu", hidden: true }, [
      el("a", { class: "bm-sw__item is-atual", href: "#/bm/inicio" }, [
        el("span", { class: "bm-sw__ico" }, [svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', 18)]),
        el("span", { text: "Embalo" })
      ]),
      el("a", { class: "bm-sw__item", href: studioUrl }, [
        el("span", { class: "bm-sw__ico" }, [svg('<rect x="3" y="5" width="15" height="14" rx="2"/><path d="m18 10 4-2v8l-4-2"/>', 18)]),
        el("span", { text: "Studio" })
      ]),
      el("a", { class: "bm-sw__item", href: "#/clientes-lista" }, [
        el("span", { class: "bm-sw__ico" }, [svg('<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>', 18)]),
        el("span", { text: "Clientes" })
      ]),
      el("a", { class: "bm-sw__item", href: "../" }, [
        el("span", { class: "bm-sw__ico" }, [svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', 18)]),
        el("span", { text: "Site" })
      ])
    ]);
    var btSw = el("button", { type: "button", class: "bm-btn-ico", "aria-label": "Alternar aplicativo Cuida", "aria-expanded": "false", "aria-controls": "bm-sw-menu", title: "Aplicativos Cuida" },
      [svg('<circle cx="5" cy="5" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="5" r="1.8" fill="currentColor" stroke="none"/><circle cx="19" cy="5" r="1.8" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle cx="19" cy="12" r="1.8" fill="currentColor" stroke="none"/><circle cx="5" cy="19" r="1.8" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.8" fill="currentColor" stroke="none"/><circle cx="19" cy="19" r="1.8" fill="currentColor" stroke="none"/>', 18)]);
    btSw.addEventListener("click", function (ev) {
      ev.stopPropagation();
      var abrir = swMenu.hasAttribute("hidden");
      if (abrir) swMenu.removeAttribute("hidden"); else swMenu.setAttribute("hidden", "");
      btSw.setAttribute("aria-expanded", String(abrir));
    });
    var swWrap = el("div", { class: "bm-sw" }, [btSw, swMenu]);

    var capTagCls = m.pctCarga > 100 ? "bm-tag bm-tag--acento" : m.pctCarga > 80 ? "bm-tag bm-tag--aviso" : "bm-tag bm-tag--ok";
    var lockup = el("button", { type: "button", class: "bm-brand-lockup", title: "Cuida Business — Mesa da Semana" }, [
      el("img", { src: "../assets/img/logo/cuida-assinatura-a-mao-branco.png", alt: "cuida company", height: "24", class: "bm-brand-word bm-brand-word--dark" }),
      el("img", { src: "../assets/img/logo/cuida-assinatura-a-mao-preto.png", alt: "cuida company", height: "24", class: "bm-brand-word bm-brand-word--light" })
    ]);
    lockup.addEventListener("click", function () { location.hash = EMB ? "#/bm/inicio" : "#/bm/mesa"; });
    var btMenu = el("button", { type: "button", class: "bm-btn bm-btn--sm bm-btn--ghost bm-hamb", "aria-label": "abrir menu", "aria-controls": "bm-rail", "aria-expanded": "false" },
      [svg('<path d="M4 7h16M4 12h16M4 17h16"/>', 20)]);
    btMenu.addEventListener("click", function () { abreDrawer(btMenu); });
    var topbar = el("header", { class: "bm-topbar" }, [
      el("div", { class: "bm-crumb" }, [
        btMenu,
        lockup,
        el("span", { class: "bm-faint bm-crumb__opc", text: "/" }),
        el("span", { class: "bm-mono bm-crumb__opc", text: "embalo" }),
        el("span", { class: "bm-faint", text: "/" }),
        el("strong", { class: "bm-crumb__titulo", text: titulos[sec] || "Início" }),
        el("span", { class: "bm-tag bm-crumb__opc", text: API.modo === "local" ? "LOCAL" : "SUPABASE" })
      ]),
      el("div", { class: "bm-topbar__dir" }, [
        m.horasTotal > m.teto && (sec === "inicio" || sec === "caixa" || sec === "semana") ? el("a", { class: "bm-tag bm-topbar__carga", href: "#/bm/semana", title: "semana acima do teto", text: "semana cheia: " + m.horasTotal + "h pra " + m.teto + "h" }) : null,
        el("span", { class: "bm-mono bm-muted bm-topbar__opc", text: ctxAtual.perfil.email }),
        swWrap,
        btSair
      ])
    ]);

    // Conteúdo da aba ativa
    var conteudo = [];
    if (EMB && EMB.temTela(sec)) conteudo = EMB.render(sec, kitEmbalo(m));
    else if (sec === "projetos") conteudo = viewProjetos();
    else if (sec === "demandas") conteudo = viewDemandas();
    else if (sec === "comercial") conteudo = viewComercial();
    else if (sec === "caixa") conteudo = viewCaixa();
    else conteudo = viewMesa();

    var slotRecado = el("div", { id: "bm-recado-slot" });
    if (avisoAtual.texto) {
      slotRecado.appendChild(el("div", {
        class: "bm-recado" + (avisoAtual.erro ? " is-erro" : ""),
        role: avisoAtual.erro ? "alert" : "status",
        text: avisoAtual.texto
      }));
      avisoAtual = { texto: "", erro: false };
    }

    var body = el("div", { class: "bm-body" }, [slotRecado].concat(conteudo));
    var veu = el("div", { class: "bm-veu", "aria-hidden": "true" });
    veu.addEventListener("click", fechaDrawer);
    var shell = el("div", { class: "bm-shell" + (railAberto ? " is-rail-aberto" : "") }, [rail, veu, el("div", { class: "bm-main" }, [topbar, body])]);
    drawerAberto = false;

    if (EMB && EMB.fab) { var fab = EMB.fab(kitEmbalo(m)); if (fab) shell.appendChild(fab); }
    // Troca de aba com o app já montado: troca só o miolo (e o menu/topo, que marcam a aba ativa),
    // sem piscar a tela inteira nem perder a rolagem do menu.
    var velho = raizAtual.querySelector(":scope > .bm-shell");
    if (velho) {
      var vRail = velho.querySelector(":scope > .bm-rail, :scope > nav, :scope > aside");
      var rolagem = vRail ? vRail.scrollTop : 0;
      velho.replaceWith(shell);
      var nRail = shell.querySelector(":scope > .bm-rail, :scope > nav, :scope > aside");
      if (nRail) nRail.scrollTop = rolagem;
      var mainEl = shell.querySelector(".bm-main");
      if (mainEl) mainEl.scrollTop = 0;
      window.scrollTo(0, 0);
    } else {
      raizAtual.replaceChildren(shell);
    }
    raizAtual.removeAttribute("aria-busy");
  }

  window.CUIDA_BM = {
    async render(raiz, ctx) {
      if (!ctx || !ctx.perfil || !ctx.perfil.admin) return;
      raizAtual = raiz;
      ctxAtual = ctx;
      if (ctx.recadoInicial) {
        avisoAtual = { texto: ctx.recadoInicial, erro: false };
        if (ctx.limparRecado) ctx.limparRecado();
      }
      document.body.classList.add("bm-ativo");
      aplicaTema(temaAtual());
      // Já montado e com dados: só repinta (troca de aba sem recarregar nem buscar tudo de novo).
      if (estado && raiz.querySelector(":scope > .bm-shell")) { pintar(); return; }
      raiz.replaceChildren(el("div", { class: "bm-body" }, [el("p", { class: "bm-mono bm-muted", text: "carregando…" })]));
      estado = await BM.carregarTudo();
      try { BM.sincronizarWorkspace(estado); } catch (e) { /* armazenamento indisponível: segue sem workspace */ }
      pintar();
    },
    desmontar() {
      fechaModal();
      estado = null; // saiu do app (portal, login): na volta busca os dados de novo
      document.body.classList.remove("bm-ativo");
      document.body.removeAttribute("data-bm-tema");
      document.body.removeAttribute("data-emb-tema");
    }
  };
})();

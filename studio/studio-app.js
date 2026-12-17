// Cuida Studio — Controlador de Interface (Web Online + Worker Local Edita Core Pro)
(function () {
  "use strict";

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const API = window.CUIDA_STUDIO_API;

  const FUTUROS = {
    carrossel: { tag: "fase 2 · semanas 4–6", titulo: "Multiplicador de Carrossel", texto: "Deriva carrosséis 5/6/7 slides direto da transcrição do episódio, de notícias ou no Modo Turbo — caindo no mesmo Portal Unificado da cliente.", nota: "Motor pronto: news-to-carrossel + carrosseis/index.html" },
    virais: { tag: "fase 2 · semanas 4–6", titulo: "Biblioteca de Modelos Virais", texto: "Botão '+ Decodificar referência' extrai gancho (0–3s), estrutura e ritmo; 'Aplicar no cliente X' já abre a esteira preenchida no Brand Kit.", nota: "Evolui Referências Virais do Notion." },
    trends: { tag: "fase 3 · semanas 7–10", titulo: "Radar de Tendências BR", texto: "Coleta diária por nicho (Google Trends BR, TikTok Creative Center, RSS) com triagem em 1 clique: Virar Pauta de Episódio, Carrossel, Reel ou Descartar.", nota: "Evolui R1 News Scout + Radar Viral." },
    memes: { tag: "fase 3 · semanas 7–10", titulo: "Banco de Memes BR", texto: "50–100 templates 9:16 e 4:5 livres de copyright para peça solo (POV) ou cutaway de 2–3s dentro de cortes de podcast.", nota: "Cloudflare R2 ($0 egress) + injeção de copy no tom do cliente." }
  };

  window.estado = {
    modo: "web-online",
    workerUrl: null,
    health: null,
    clientes: [],
    projetos: [],
    pendencias: [],
    estilos: [],
    efeitos: [],
    perspectiva: "estudio",
    visao: "home",
    etapa: 3,
    temaEstudio: "escuro",
    shelf: "estilos",
    clienteId: null,
    clienteFiltro: null,
    projetoId: null,
    pecaId: null,
    clPecaId: null,
    clTab: "tudo",
    safeZone: false,
    tocando: false,
    timer: null,
    frame: 0,
    segundoSim: 18,
    slideIdx: 0,
    auditTimer: null,
    jobTimer: null
  };

  const estado = window.estado;

  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("visivel");
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove("visivel"), 2600);
  }
  window.toast = toast;

  function getProjeto() { return estado.projetos.find(p => p.id === estado.projetoId) || estado.projetos[0]; }
  function getCliente(id) { return estado.clientes.find(c => c.id === id) || estado.clientes[0]; }
  function getLote(proj = getProjeto()) { return (proj?.pecas || []).filter(p => p.selecionado !== false); }
  function getReels(proj = getProjeto()) { return getLote(proj).filter(p => p.tipo === "reel"); }
  function getPeca(id, proj = getProjeto()) { return getLote(proj).find(p => p.id === id) || getLote(proj)[0] || (proj?.pecas || [])[0]; }

  async function carregarTudo() {
    const data = await API.boot();
    estado.modo = data.modo;
    estado.workerUrl = data.workerUrl;
    estado.health = data.health;
    estado.clientes = data.clientes;
    estado.projetos = data.projetos;
    estado.pendencias = data.pendencias;
    if (estado.clienteFiltro) {
      estado.clientes = estado.clientes.filter(c => c.id === estado.clienteFiltro);
      estado.projetos = estado.projetos.filter(p => p.cliente_id === estado.clienteFiltro);
      const ids = new Set(estado.projetos.map(p => p.id));
      estado.pendencias = (estado.pendencias || []).filter(p => ids.has(p.projeto_id));
      estado.clienteId = estado.clienteFiltro;
    }
    estado.estilos = data.estilos;
    estado.efeitos = data.efeitos;

    if (!estado.projetos.find(p => p.id === estado.projetoId) && estado.projetos[0]) {
      estado.projetoId = estado.projetos[0].id;
    }
    const proj = getProjeto();
    if (proj) {
      if (!estado.clientes.find(c => c.id === estado.clienteId)) estado.clienteId = proj.cliente_id;
      const lote = getLote(proj);
      const first = lote[0];
      if ((!estado.pecaId || !lote.find(p => p.id === estado.pecaId)) && first) estado.pecaId = first.id;
      if ((!estado.clPecaId || !lote.find(p => p.id === estado.clPecaId)) && first) estado.clPecaId = first.id;
    }
    renderTudo();
  }

  if (API.onWorkerReconectado) {
    API.onWorkerReconectado(async () => {
      await carregarTudo();
      toast("worker local conectado!");
    });
  }

  const RAIL_KEY = "cuida-studio-rail";
  function railEstaAberto() {
    try { return localStorage.getItem(RAIL_KEY) !== "fechado"; } catch (_) { return true; }
  }
  function aplicarRail(aberto) {
    const shell = $("#appShell");
    const bt = $("#btnToggleRail");
    if (shell) shell.classList.toggle("is-rail-aberto", aberto);
    if (bt) {
      const nome = aberto ? "Recolher menu" : "Abrir menu";
      bt.setAttribute("aria-expanded", String(aberto));
      bt.setAttribute("aria-label", nome);
      bt.setAttribute("data-dica", nome);
      const txt = bt.querySelector(".rail__txt");
      if (txt) txt.textContent = nome;
      const seta = bt.querySelector("svg path:last-child");
      if (seta) seta.setAttribute("d", aberto ? "m16 10-2 2 2 2" : "m13 10 2 2-2 2");
    }
  }
  window.alternarRail = function () {
    const prox = !railEstaAberto();
    try { localStorage.setItem(RAIL_KEY, prox ? "aberto" : "fechado"); } catch (_) {}
    aplicarRail(prox);
  };
  aplicarRail(railEstaAberto());

  function setTema(tema) {
    document.documentElement.setAttribute("data-tema", tema);
    const btRail = $("#btnRailTema");
    if (btRail) {
      const cap = tema === "escuro" ? "Tema claro" : "Tema escuro";
      btRail.setAttribute("data-dica", cap);
      btRail.setAttribute("aria-label", cap);
      const txt = btRail.querySelector(".rail__txt");
      if (txt) txt.textContent = cap;
    }
  }

  (function initAppSwitcher() {
    const bt = $("#btnAppSwitcher");
    const menu = $("#appSwMenu");
    if (!bt || !menu) return;
    const fechar = () => { menu.hidden = true; bt.setAttribute("aria-expanded", "false"); };
    bt.addEventListener("click", (e) => {
      e.stopPropagation();
      const abrir = menu.hidden;
      menu.hidden = !abrir;
      bt.setAttribute("aria-expanded", String(abrir));
    });
    document.addEventListener("click", (e) => {
      if (!menu.hidden && !menu.contains(e.target) && e.target !== bt) fechar();
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) fechar(); });
  })();

  window.alternarTema = function () {
    const prox = document.documentElement.getAttribute("data-tema") === "escuro" ? "claro" : "escuro";
    if (estado.perspectiva === "estudio") estado.temaEstudio = prox;
    setTema(prox);
  };

  function pararPlayers() {
    estado.tocando = false;
    clearInterval(estado.timer);
    if ($("#btnPlayVideo")) $("#btnPlayVideo").textContent = "▶ prévia";
    if ($("#btnClPlay")) $("#btnClPlay").textContent = "▶ assistir prévia";
  }

  function mostrarVisaoDom(id) {
    $$(".visao").forEach(v => v.classList.toggle("ativa", v.id === `visao-${id}`));
  }

  window.setPerspectiva = function (p) {
    pararPlayers();
    estado.perspectiva = p;
    $("#appShell").classList.toggle("modo-cliente", p === "cliente");
    $("#swEstudio").classList.toggle("ativo", p === "estudio");
    $("#swCliente").classList.toggle("ativo", p === "cliente");
    if (p === "cliente") {
      setTema("claro");
      mostrarVisaoDom("cliente");
    } else {
      setTema(estado.temaEstudio);
      mostrarVisaoDom(estado.visao);
    }
    renderTudo();
  };

  window.irVisao = function (v) {
    pararPlayers();
    estado.perspectiva = "estudio";
    estado.visao = v;
    $("#appShell").classList.remove("modo-cliente");
    $("#swEstudio").classList.add("ativo");
    $("#swCliente").classList.remove("ativo");
    setTema(estado.temaEstudio);
    mostrarVisaoDom(v);
    renderTudo();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  window.abrirProjetoNaEtapa = function (projetoId, etapa, pecaId = null) {
    estado.projetoId = projetoId;
    const proj = getProjeto();
    if (proj) estado.clienteId = proj.cliente_id;
    if (pecaId) { estado.pecaId = pecaId; estado.clPecaId = pecaId; }
    estado.etapa = etapa;
    window.irVisao("esteira");
  };

  window.abrirEsteira = function (etapa) {
    estado.etapa = etapa;
    window.irVisao("esteira");
  };

  function abrirModalHtml(html) {
    $("#modalCard").innerHTML = html;
    $("#modalBg").classList.add("aberto");
  }
  window.fecharModal = function () { $("#modalBg").classList.remove("aberto"); };
  $("#modalBg").addEventListener("click", (e) => { if (e.target.id === "modalBg") window.fecharModal(); });

  window.abrirModalFuturo = function (key) {
    const f = FUTUROS[key];
    abrirModalHtml(`
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <span class="tag">${f.tag}</span>
        <button class="btn btn--sm btn--ghost" onclick="fecharModal()">fechar</button>
      </div>
      <h3 style="margin:0 0 8px; font-size:20px;">${f.titulo}</h3>
      <p class="muted" style="margin:0 0 12px;">${f.texto}</p>
      <div class="fala-row mono">${f.nota}</div>
    `);
  };

  window.abrirModalNovoProjeto = function () {
    abrirModalHtml(`
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <span class="tag tag--acento">novo projeto</span>
        <button class="btn btn--sm btn--ghost" onclick="fecharModal()">fechar</button>
      </div>
      <h3 style="margin:0 0 12px;">Criar entrega (Podcast ou Vídeo Avulso)</h3>
      <div style="display:flex; flex-direction:column; gap:10px;">
        <div><label class="label">cliente</label><select class="input" id="npCliente">${estado.clientes.map(c => `<option value="${c.id}">${c.nome}</option>`).join("")}</select></div>
        <div>
          <label class="label">modo de entrada</label>
          <select class="input" id="npModo">
            <option value="podcast_episode">Episódio Longo de Podcast (60+ min → vários cortes)</option>
            <option value="video_avulso">Vídeo Curto Avulso (1–3 min no celular → pula Caçador)</option>
          </select>
        </div>
        <div><label class="label">título da entrega</label><input class="input" id="npTitulo" placeholder="Ex.: Ep. 02 — ... ou Vídeo Avulso — Bastidor"></div>
        <div><label class="label">caminho do vídeo local (opcional)</label><input class="input" id="npVideo" placeholder="/Users/mozi/.../video.mp4"></div>
        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:6px;">
          <button class="btn btn--ghost" onclick="fecharModal()">cancelar</button>
          <button class="btn btn--acento" onclick="salvarNovoProjeto()">criar e abrir →</button>
        </div>
      </div>
    `);
  };

  window.salvarNovoProjeto = async function () {
    const payload = {
      cliente_id: $("#npCliente").value,
      modo: $("#npModo").value,
      titulo: $("#npTitulo").value.trim() || "Nova entrega Cuida",
      source_video: $("#npVideo").value.trim()
    };
    const res = await API.criarProjeto(payload);
    window.fecharModal();
    await carregarTudo();
    window.abrirProjetoNaEtapa(res.projeto.id, payload.modo === "video_avulso" ? 3 : 1);
    toast(payload.modo === "video_avulso" ? "vídeo avulso criado — foi direto pra Copy & Capa" : "episódio criado na esteira");
  };

  window.abrirModalNovoCliente = function () {
    abrirModalHtml(`
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <span class="tag tag--ok">brand kit vivo</span>
        <button class="btn btn--sm btn--ghost" onclick="fecharModal()">fechar</button>
      </div>
      <h3 style="margin:0 0 12px;">Cadastrar cliente</h3>
      <div style="display:flex; flex-direction:column; gap:10px;">
        <div><label class="label">nome da marca / projeto</label><input class="input" id="ncNome" placeholder="Ex.: Estúdio Sol"></div>
        <div class="col-2">
          <div><label class="label">contato</label><input class="input" id="ncContato" placeholder="Nome da pessoa"></div>
          <div><label class="label">instagram</label><input class="input" id="ncHandle" placeholder="@perfil"></div>
        </div>
        <div class="col-2">
          <div><label class="label">estilo padrão Edita Core Pro</label><select class="input" id="ncEstilo">${estado.estilos.map(e => `<option value="${e.id}">${e.nome}</option>`).join("")}</select></div>
          <div><label class="label">cor de acento</label><input class="input" id="ncCor" value="#B52B27"></div>
        </div>
        <div><label class="label">travas de linguagem (1 por linha)</label><textarea class="input" id="ncRegras" rows="3" placeholder="nunca usar tom coach&#10;preservar pausas"></textarea></div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button class="btn btn--ghost" onclick="fecharModal()">cancelar</button>
          <button class="btn btn--primario" onclick="salvarNovoCliente()">criar brand kit</button>
        </div>
      </div>
    `);
  };

  window.salvarNovoCliente = async function () {
    const nome = $("#ncNome").value.trim();
    if (!nome) { toast("informe o nome do cliente"); return; }
    const regras = $("#ncRegras").value.split("\n").map(s => s.trim()).filter(Boolean);
    const res = await API.criarCliente({
      nome, contato: $("#ncContato").value.trim(), handle: $("#ncHandle").value.trim(),
      estilo_padrao: $("#ncEstilo").value, cor: $("#ncCor").value.trim(), regras
    });
    window.fecharModal();
    estado.clienteId = res.cliente.id;
    await carregarTudo();
    window.irVisao("brand");
    toast("brand kit criado");
  };

  function renderBreadcrumb() {
    const proj = getProjeto();
    const cli = proj ? getCliente(proj.cliente_id) : null;
    if (estado.perspectiva === "cliente") {
      $("#breadcrumb").innerHTML = `<strong>${cli?.nome || "Cliente"}</strong> <span>/</span> <span>${proj?.titulo || "Entrega"} · portal unificado</span>`;
      return;
    }
    const navAtivo = estado.visao === "esteira" && estado.etapa === 3 ? "copy" : estado.visao;
    $$(".rail__btn[data-nav]").forEach(b => b.classList.toggle("ativo", b.dataset.nav === navAtivo));
    if (estado.visao === "home") {
      $("#breadcrumb").innerHTML = `<strong>studio</strong> <span>·</span> <span>início</span>`;
    } else if (estado.visao === "brand") {
      $("#breadcrumb").innerHTML = `<button onclick="irVisao('home')">studio</button> <span>/</span> <strong>brand kits</strong>`;
    } else {
      const nomes = ["", "01 ingestão", "02 cortes", "03 copy & capa", "04 vídeo & render", "05 portal & ajustes", "06 pacote & agenda"];
      $("#breadcrumb").innerHTML = `<button onclick="irVisao('home')">studio</button> <span>/</span> <span>${cli?.nome || ""}</span> <span>/</span> <strong>${nomes[estado.etapa]}</strong>`;
    }
  }

  function renderHome() {
    const onlineWorker = estado.modo === "worker-local";
    $("#badgeModo").textContent = onlineWorker ? "WORKER LOCAL" : "ONLINE";
    $("#statusTitulo").textContent = onlineWorker ? "Conectado ao Worker Local na sua máquina" : "Cuida Studio Online (conecte o Worker Local no Mac para render MP4)";
    const ed = estado.health?.edita_core_pro || {};
    const as = estado.health?.anti_slop || {};
    $("#statusMotores").innerHTML = `
      <span><span class="dot" style="color:${onlineWorker ? "var(--ok)" : "var(--aviso)"};"></span> edita-core-pro (${ed.estilos_count || 7} estilos · ${onlineWorker ? `${ed.efeitos_count} efeitos locais` : "catálogo web"})</span>
      <span><span class="dot" style="color:var(--ok);"></span> anti-slop (${as.jargoes || 14} jargões + regras IA)</span>
      <button class="btn btn--sm btn--ghost" onclick="reconectarWorker()">↻ checar worker local</button>
    `;

    const pends = estado.pendencias || [];
    $("#homePendencias").innerHTML = pends.length
      ? pends.map(p => `
        <div class="card-pendencia ${p.tipo === "ajuste" ? "ajuste" : ""}">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span class="tag ${p.tipo === "ajuste" ? "tag--acento" : (p.tipo === "entrega" ? "tag--ok" : "tag--aviso")}">${p.badge}</span>
              <span class="mono faint">${p.tipo}</span>
            </div>
            <div style="font-weight:600; font-size:14px; line-height:1.3;">${p.titulo}</div>
            <div class="muted" style="font-size:12.5px; margin-top:4px;">${p.detalhe}</div>
          </div>
          <div><button class="btn btn--sm ${p.tipo === "ajuste" ? "btn--acento" : ""}" onclick="abrirProjetoNaEtapa('${p.projeto_id}', ${p.etapa}, '${p.peca_id}')">${p.acao_label}</button></div>
        </div>
      `).join("")
      : `<div class="box muted">Nada pendente agora. Todas as peças revisadas e em dia.</div>`;

    $("#homeListaProjetos").innerHTML = estado.clientes.map(c => `
      <div class="proj-item ${c.id === estado.clienteId ? "ativo" : ""}" onclick="estado.clienteId='${c.id}'; irVisao('brand');">
        <div style="display:flex; align-items:center; gap:10px;">
          <span class="proj-cor" style="background:${c.cor};"></span>
          <div>
            <div style="font-weight:600; font-size:13.5px;">${c.nome}</div>
            <div class="mono faint">${c.estilo_padrao} · ${c.handle || c.tipo}</div>
          </div>
        </div>
        <span class="mono faint">→</span>
      </div>
    `).join("");

    $("#homeGridEntregas").innerHTML = estado.projetos.map(p => {
      const cli = getCliente(p.cliente_id);
      const lote = getLote(p);
      const aprov = lote.filter(x => x.aprovacao === "aprovado").length;
      const aj = lote.filter(x => x.aprovacao === "ajuste").length;
      const tag = aj ? `<span class="tag tag--acento">${aj} ajuste pedido</span>` : `<span class="tag tag--ok">${aprov}/${lote.length} aprovados</span>`;
      return `
        <div class="card-espaco" onclick="abrirProjetoNaEtapa('${p.id}', ${p.modo === "video_avulso" ? 3 : 2})">
          <div class="card-espaco__thumb">${tag}<span class="mono muted">${p.modo === "video_avulso" ? "vídeo avulso" : "podcast"} · ${lote.length} peças</span></div>
          <div class="card-espaco__body">
            <div class="card-espaco__nome">${p.titulo}</div>
            <div class="card-espaco__meta">${cli?.nome || p.cliente_id} · ${p.atualizado_em}</div>
          </div>
        </div>
      `;
    }).join("");

    $$("#homePrateleiraTabs .tab-btn").forEach(b => b.classList.toggle("ativa", b.dataset.shelf === estado.shelf));
    const q = ($("#homeBusca").value || "").trim().toLowerCase();
    if (estado.shelf === "estilos") {
      const list = estado.estilos.filter(e => !q || `${e.nome} ${e.descricao}`.toLowerCase().includes(q));
      $("#prateleiraHint").textContent = `${list.length} estilos oficiais do Edita Core Pro`;
      $("#homePrateleiraGrid").innerHTML = list.map(e => `
        <div class="card-ref" onclick="aplicarEstiloEIr('${e.id}')">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="tag">${e.legenda_tipo}</span>
            <span class="proj-cor" style="background:${e.cores.enfase};"></span>
          </div>
          <div><h4>${e.nome}</h4><p>${e.descricao || ""}</p></div>
        </div>
      `).join("");
    } else if (estado.shelf === "efeitos") {
      const list = estado.efeitos.filter(e => !q || `${e.titulo} ${e.descricao} ${e.funcao}`.toLowerCase().includes(q)).slice(0, 16);
      $("#prateleiraHint").textContent = list.length ? `${list.length} de ${estado.efeitos.length} efeitos curados (Worker Local)` : "ligue o Worker Local no Mac para ver as 82 miniaturas do Edita Core Pro";
      $("#homePrateleiraGrid").innerHTML = list.length
        ? list.map(e => `<div class="card-ref" onclick="abrirEsteira(4)">${e.thumb_url ? `<img class="thumb-img" src="${e.thumb_url}" alt="${e.titulo}" loading="lazy">` : ""}<div style="display:flex; justify-content:space-between;"><span class="tag">${e.funcao}</span><span class="mono faint">${e.duracao}s</span></div><div><h4>${e.titulo}</h4><p>${(e.descricao || "").slice(0, 90)}</p></div></div>`).join("")
        : `<div class="box muted" style="grid-column:1/-1;">Os 82 efeitos + miniaturas moram na pasta local do <strong>Edita Core Pro</strong>. Quando o servidor local (<code>run.sh --porta 4335</code>) estiver aberto no seu Mac, esta aba carrega todas as miniaturas ao vivo aqui no site.</div>`;
    } else if (estado.shelf === "virais") {
      $("#prateleiraHint").textContent = "roadmap fase 2 — decodificar referência + aplicar no cliente";
      $("#homePrateleiraGrid").innerHTML = [
        { tag: "fase 2 · reels", t: "Tese contra o senso comum", d: "Quebra de expectativa nos 3s → prova vivida → pergunta seca na legenda." },
        { tag: "fase 2 · carrossel", t: "Episódio → 6 slides", d: "Transforma fala do Banco de Sobras em carrossel no Brand Kit." },
        { tag: "fase 2 · bastidor", t: "Processo real sem glamour", d: "Mostra a operação acontecendo + aprendizado aplicável." }
      ].map(x => `<div class="card-ref" onclick="abrirModalFuturo('virais')"><span class="tag" style="align-self:flex-start;">${x.tag}</span><div><h4>${x.t}</h4><p>${x.d}</p></div></div>`).join("");
    } else {
      $("#prateleiraHint").textContent = "roadmap fase 3 — triagem diária por nicho";
      $("#homePrateleiraGrid").innerHTML = [
        { tag: "fase 3 · trends br", t: "Radar diário por nicho", d: "Google Trends BR + TikTok Creative Center → vira pauta de episódio, Reel ou Carrossel." },
        { tag: "fase 3 · memes br", t: "Cutaways & POV seguros", d: "Templates 9:16 e 4:5 livres de copyright para peça solo ou inserção em cortes." }
      ].map(x => `<div class="card-ref" onclick="abrirModalFuturo('trends')"><span class="tag" style="align-self:flex-start;">${x.tag}</span><div><h4>${x.t}</h4><p>${x.d}</p></div></div>`).join("");
    }
  }

  window.reconectarWorker = async function () {
    await carregarTudo();
    toast(estado.modo === "worker-local" ? "worker local conectado!" : "worker local não encontrado (rodando no modo web)");
  };

  window.aplicarEstiloEIr = async function (estiloId) {
    const proj = getProjeto();
    const pc = getPeca(estado.pecaId, proj);
    if (proj && pc && pc.tipo === "reel") {
      await API.atualizarPeca(proj.id, pc.id, { estilo_id: estiloId });
      pc.estilo_id = estiloId;
    }
    window.abrirEsteira(4);
    toast(`estilo "${estiloId}" carregado`);
  };

  $$("#homePrateleiraTabs .tab-btn").forEach(b => b.addEventListener("click", () => { estado.shelf = b.dataset.shelf; renderHome(); }));
  $("#homeBusca").addEventListener("input", renderHome);

  function renderEsteira() {
    const proj = getProjeto();
    if (!proj) return;
    const cli = getCliente(proj.cliente_id);
    const lote = getLote(proj);
    const reels = getReels(proj);
    const copiesOk = lote.filter(p => p.copy_ok).length;
    const aprovOk = lote.filter(p => p.aprovacao === "aprovado").length;
    const ajustes = lote.filter(p => p.aprovacao === "ajuste").length;

    $("#esteiraSubtitulo").textContent = `${cli?.nome || proj.cliente_id} · ${proj.modo === "video_avulso" ? "modo vídeo avulso" : "modo episódio longo"}`;
    $("#esteiraTitulo").textContent = proj.titulo;
    $("#tagResumoEsteira").textContent = `${lote.length} peças · ${copiesOk}/${lote.length} copies ok · ${aprovOk}/${lote.length} aprovados`;

    $("#subEtapa1").textContent = proj.modo === "video_avulso" ? "avulso" : "local";
    $("#subEtapa2").textContent = `${lote.length} peças`;
    $("#subEtapa3").textContent = `${copiesOk}/${lote.length} ok`;
    $("#subEtapa4").textContent = `${reels.filter(r => r.render_ok).length}/${reels.length} mp4`;
    $("#subEtapa5").textContent = ajustes ? `${ajustes} ajuste` : `${aprovOk}/${lote.length} ok`;
    $("#subEtapa6").textContent = `${lote.filter(p => p.postado).length}/${lote.length} post`;

    $$(".passo").forEach(p => {
      const n = +p.dataset.etapa;
      p.classList.toggle("ativo", n === estado.etapa);
      p.classList.toggle("feito", n < estado.etapa);
    });
    $$(".etapa-pane").forEach(p => p.classList.toggle("ativa", p.id === `etapa-${estado.etapa}`));

    $("#tagModoProjeto").textContent = proj.modo === "video_avulso" ? "vídeo avulso (pula caçador)" : "episódio longo";
    const ws1 = $("#workerStatusEtapa1");
    if (ws1) {
      const online = estado.modo === "worker-local";
      const diag = API.diagnosticarWorker ? API.diagnosticarWorker() : {};
      if (online) {
        ws1.innerHTML = `<span class="tag tag--ok">worker conectado (${estado.workerUrl || "127.0.0.1:4335"})</span>`;
      } else {
        const aviso = diag.motivo === "bloqueado-navegador-https"
          ? "navegador bloqueou HTTPS → 127.0.0.1 (ex.: Safari/Brave)"
          : (diag.detalhe || "worker local offline");
        ws1.innerHTML = `
          <span class="tag tag--aviso">${aviso}</span>
          <button type="button" class="btn btn--sm btn--ghost" onclick="reconectarWorker()">↻ checar</button>
          <a class="btn btn--sm btn--ghost" href="http://127.0.0.1:4335" target="_blank" rel="noopener noreferrer">abrir editor local ↗</a>
        `;
      }
    }
    $("#inSourceVideo").value = proj.source_video || "";
    $("#inSourceAudio").value = proj.source_audio || "";
    $("#inSourceMeta").textContent = proj.source_meta || "";
    mostraSrt(API.legendaUrl ? API.legendaUrl(proj.id) : null);
    $("#btnAvancarEtapa1").textContent = proj.modo === "video_avulso" ? "pular caçador → ir direto pra copy & capa →" : "avançar para seleção de cortes →";
    $("#btnAvancarEtapa1").onclick = () => window.abrirEsteira(proj.modo === "video_avulso" ? 3 : 2);
    $("#resumoKitEtapa1").innerHTML = cli ? `
      <div class="fala-row"><span class="mono muted">estilo padrão Edita Core Pro</span><div style="font-weight:600;">${cli.estilo_padrao} · ${cli.fonte}</div></div>
      <div class="fala-row"><span class="mono muted">travas de linguagem (${cli.regras.length})</span><div>${cli.regras.map(r => `· ${r}`).join("<br>")}</div></div>
    ` : "";

    const bf = ($("#buscaFala").value || "").trim().toLowerCase();
    $("#qtdLoteEtapa2").textContent = `${lote.length} no lote`;
    $("#listaTranscricao").innerHTML = (proj.transcricao || [])
      .filter(t => !bf || t.texto.toLowerCase().includes(bf))
      .map(t => {
        const pc = proj.pecas.find(x => x.id === t.peca_id);
        const on = pc && pc.selecionado !== false;
        return `
          <div class="fala-row ${on ? "no-lote" : ""}" onclick="clicarFalaTranscricao('${t.id}', '${t.peca_id || ""}')">
            <div style="display:flex; justify-content:space-between; margin-bottom:4px; gap:8px;">
              <span class="mono muted">${t.tempo} · ${t.falante}</span>
              ${pc ? `<span class="tag ${on ? "tag--acento" : ""}">${on ? "no lote" : "fora"} · ${pc.duracao}</span>` : `<span class="tag tag--aviso">${t.sobra ? "sobra · clique p/ virar corte" : "+ marcar corte manual"}</span>`}
            </div>
            <div style="font-size:13.5px;">${t.texto}</div>
          </div>
        `;
      }).join("") || `<div class="muted" style="font-size:13px;">Sem transcrição ainda. No Modo Vídeo Avulso você pode avançar direto para Copy &amp; Capa.</div>`;

    $("#listaCortesEtapa2").innerHTML = proj.pecas.map(c => `
      <div class="corte-row ${c.selecionado !== false ? "no-lote" : ""}">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <label style="display:flex; align-items:center; gap:8px; cursor:pointer;">
            <input type="checkbox" ${c.selecionado !== false ? "checked" : ""} onchange="togglePecaLote('${c.id}')" style="accent-color:var(--acento);">
            <span class="mono">${c.tipo === "carousel" ? "CARROSSEL" : `${c.inicio} → ${c.fim}`} (${c.duracao})</span>
          </label>
          <span class="tag ${c.score >= 92 ? "tag--ok" : ""}">gancho ${c.score}</span>
        </div>
        <div style="font-weight:600; font-size:14px;">${c.titulo}</div>
        <div class="muted" style="font-size:12.5px;">"${c.hook}"</div>
      </div>
    `).join("");

    const ativo = getPeca(estado.pecaId, proj);
    if (!ativo) return;
    estado.pecaId = ativo.id;

    $("#copyProgresso").textContent = `${copiesOk}/${lote.length} ok`;
    $("#filaCopy").innerHTML = lote.map((c, i) => `
      <div class="fila-item ${c.id === ativo.id ? "ativo" : ""}" onclick="selecionarPeca('${c.id}')">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
          <span class="mono faint">0${i + 1} · ${c.tipo}</span>
          <span class="tag ${c.copy_ok ? "tag--ok" : "tag--aviso"}">${c.copy_ok ? "ok" : "revisar"}</span>
        </div>
        <div style="font-weight:600; font-size:13px; margin-top:4px; line-height:1.3;">${c.titulo}</div>
      </div>
    `).join("");

    $("#copyCabecalho").textContent = `${ativo.tipo === "carousel" ? "Carrossel" : `Reel · ${ativo.inicio} → ${ativo.fim}`} (v${ativo.versao || 1})`;
    $("#cpTitulo").value = ativo.titulo;
    $("#cpHook").value = ativo.hook;
    $("#cpLegenda").value = ativo.legenda;
    $("#btnMarcarCopyOk").textContent = ativo.copy_ok ? "copy aprovada ✓" : "aprovar copy ✓";
    rodarAuditoriaCopy(ativo, cli);

    const reelAtivo = reels.find(r => r.id === ativo.id) || reels[0];
    $("#qtdFila4").textContent = reels.length;
    $("#filaVideo").innerHTML = reels.map((c, i) => `
      <div class="fila-item ${reelAtivo && c.id === reelAtivo.id ? "ativo" : ""}" onclick="selecionarPeca('${c.id}')">
        <div style="display:flex; justify-content:space-between;" class="mono faint">
          <span>0${i + 1} · ${c.duracao}</span><span>${c.estilo_id || "mozi"}</span>
        </div>
        <div style="font-weight:600; font-size:13px; margin-top:3px; line-height:1.3;">${c.titulo}</div>
      </div>
    `).join("");

    if (reelAtivo) {
      const estId = reelAtivo.estilo_id || "mozi";
      $("#videoPreview").className = `player-916 est-${estId}${estado.safeZone ? " com-safe" : ""}`;
      $("#vpTagCliente").textContent = (cli?.nome || "").toLowerCase();
      $("#vpDur").textContent = reelAtivo.duracao;
      $("#vpCapa").textContent = reelAtivo.titulo;
      const frames = reelAtivo.frames || [`<span>${reelAtivo.hook}</span>`];
      $("#vpSub").innerHTML = `<span>${frames[estado.frame % frames.length]}</span>`;
      $("#vpModeloLabel").textContent = `estilo: ${estId}`;
      $("#selEnquadramento").value = reelAtivo.enquadramento || "1-rosto";
      $("#selTrilha").value = reelAtivo.trilha || "sem";

      $("#gridModelosVideo").innerHTML = estado.estilos.map(m => `
        <div class="modelo-card ${m.id === estId ? "ativo" : ""}" onclick="aplicarEstiloPeca('${reelAtivo.id}', '${m.id}')">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="mono faint">${m.legenda_tipo}</span>
            <span class="proj-cor" style="background:${m.cores.enfase};"></span>
          </div>
          <div style="font-weight:600; font-size:13px; margin:3px 0;">${m.nome}</div>
          <div class="muted" style="font-size:11px; line-height:1.3;">${(m.descricao || "").slice(0, 62)}</div>
        </div>
      `).join("");
    }

    const portalHref = `${location.origin}${location.pathname}?portal=1&entrega=${encodeURIComponent(proj.slug)}`;
    $("#linkPortalUnificado").textContent = portalHref;
    $("#resumoEtapa5").textContent = `${aprovOk}/${lote.length} aprovados · ${ajustes} ajuste(s)`;
    $("#tabelaRetornoEtapa5").innerHTML = lote.map((c, i) => {
      const cls = c.aprovacao === "aprovado" ? "tag--ok" : (c.aprovacao === "ajuste" ? "tag--acento" : "");
      const lbl = c.aprovacao === "aprovado" ? "aprovado" : (c.aprovacao === "ajuste" ? "ajuste pedido" : "aguardando");
      return `
        <div class="fala-row ${c.id === ativo.id ? "no-lote" : ""}" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;" onclick="selecionarPeca('${c.id}')">
          <div>
            <div style="font-weight:600;">0${i + 1}. ${c.titulo} <span class="mono faint">v${c.versao || 1}</span></div>
            <div class="mono muted">${c.tipo} · ${c.duracao} · copy ${c.copy_ok ? "ok" : "revisar"}${c.nota_cliente ? " · ⚠ " + c.nota_cliente : ""}</div>
          </div>
          <span class="tag ${cls}">${lbl}</span>
        </div>
      `;
    }).join("");

    const pecaAjuste = lote.find(p => p.id === ativo.id && p.aprovacao === "ajuste") || lote.find(p => p.aprovacao === "ajuste") || ativo;
    $("#tagVersaoRetrabalho").textContent = `v${pecaAjuste.versao || 1} → v${(pecaAjuste.versao || 1) + 1}`;
    if (pecaAjuste.aprovacao === "ajuste") {
      $("#conteudoRetrabalho").innerHTML = `
        <div class="check-item alerta" style="margin-bottom:12px;">
          <span class="mono" style="font-weight:700; color:var(--acento);">!</span>
          <div><div style="font-weight:600;">Pedido da cliente em "${pecaAjuste.titulo}"</div><div style="margin-top:3px;">${pecaAjuste.nota_cliente}</div></div>
        </div>
        <div style="margin-bottom:10px;"><label class="label">novo título da capa</label><input class="input" id="rtTitulo" value="${pecaAjuste.titulo.replace(/"/g, "&quot;")}"></div>
        <div style="margin-bottom:10px;"><label class="label">nova legenda do post</label><textarea class="input" id="rtLegenda" rows="3">${pecaAjuste.legenda}</textarea></div>
        <div style="margin-bottom:12px;"><label class="label">salvar aprendizado no Brand Kit? (opcional)</label><input class="input" id="rtRegra" placeholder="Ex.: evitar gíria X na capa"></div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn--ok btn--sm" onclick="resolverRetrabalho('${pecaAjuste.id}', 'legenda')">resolver só texto (v${(pecaAjuste.versao || 1) + 1})</button>
          <button class="btn btn--acento btn--sm" onclick="resolverRetrabalho('${pecaAjuste.id}', 'video')">re-renderizar só esta peça (v${(pecaAjuste.versao || 1) + 1})</button>
        </div>
      `;
    } else {
      const hist = pecaAjuste.historico || [];
      $("#conteudoRetrabalho").innerHTML = `
        <p class="muted" style="margin:0 0 10px; font-size:13px;">Nenhum ajuste aberto nesta peça (<strong>${pecaAjuste.titulo}</strong>).</p>
        ${hist.length ? `<div class="mono muted">Histórico:</div>${hist.map(h => `<div class="fala-row mono" style="margin-top:6px;">v${h.versao} (${h.resolvido_em}) · ${h.tipo_ajuste}: ${h.nota_cliente}</div>`).join("")}` : ""}
      `;
    }

    $("#resumoEtapa6").textContent = `${lote.filter(p => p.postado).length}/${lote.length} marcados como postado`;
    $("#listaAgendaEtapa6").innerHTML = lote.map((c, i) => `
      <div class="fala-row" style="margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap;">
        <div style="min-width:220px; flex:1;">
          <div style="font-weight:600;">0${i + 1}. ${c.titulo} <span class="tag">${c.tipo}</span></div>
          <div class="mono muted">status cliente: ${c.aprovacao} · v${c.versao || 1}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <input class="input" style="width:170px; height:32px; padding:4px 8px; font-size:12.5px;" value="${c.dia_agenda || ""}" onchange="atualizarAgendaPeca('${c.id}', this.value)">
          <button class="btn btn--sm ${c.postado ? "btn--ok" : ""}" onclick="togglePostado('${c.id}')">${c.postado ? "postado ✓" : "marcar postado"}</button>
        </div>
      </div>
    `).join("");
  }

  async function rodarAuditoriaCopy(peca, cli) {
    const res = await API.auditarCopy({ cliente_id: cli?.id, titulo: peca.titulo, hook: peca.hook, legenda: peca.legenda }, cli);
    $("#cpContagem").textContent = `${res.caracteres_legenda} caracteres · título com ${res.palavras_titulo} palavras`;
    $("#copyFonteInfo").textContent = `Regras do Engine anti-padroes.md + travas de ${cli?.nome || "marca"}.`;
    $("#copyScoreTag").className = `tag ${res.ok ? "tag--ok" : "tag--acento"}`;
    $("#copyScoreTag").textContent = res.ok ? "limpa" : `${res.alertas} alerta${res.alertas > 1 ? "s" : ""}`;
    $("#listaAuditoriaCopy").innerHTML = res.checks.map(ch => `
      <div class="check-item ${ch.ok ? "ok" : "alerta"}">
        <span class="mono" style="font-weight:700; color:${ch.ok ? "var(--ok)" : "var(--acento)"};">${ch.ok ? "✓" : "!"}</span>
        <div><div style="font-weight:600;">${ch.titulo}</div><div class="muted" style="font-size:11.5px; margin-top:2px;">${ch.detalhe}</div></div>
      </div>
    `).join("");
  }


  // ---------- selecionar arquivo (vídeo bruto / áudio master) ----------
  function ligaSeletores(escolher, aoEscolher) {
    document.querySelectorAll("[data-escolher]").forEach((bt) => {
      const alvo = document.getElementById(bt.dataset.alvo);
      const arq = document.querySelector(`[data-arquivo-alvo="${bt.dataset.alvo}"]`);
      const preenche = (v) => { alvo.value = v; aoEscolher(); };
      bt.addEventListener("click", async () => {
        bt.disabled = true;
        try {
          const r = await escolher(bt.dataset.escolher);
          if (r && r.caminho) preenche(r.caminho);
          else if (r && r.cancelado) return;
          else if (r && r.semWorker && arq) arq.click();
        } catch (e) {
          toast("erro ao abrir seletor: " + (e.message || "falha no worker local"));
          renderEsteira();
        } finally { bt.disabled = false; }
      });
      if (arq) arq.addEventListener("change", () => {
        const f = arq.files && arq.files[0];
        if (!f) return;
        alvo.value = f.name; arq.value = "";
        const diag = API.diagnosticarWorker ? API.diagnosticarWorker() : {};
        if (diag.motivo === "bloqueado-navegador-https") {
          toast("nome guardado. Esse navegador bloqueou o editor local em HTTPS — usa 'abrir editor local ↗' ou Chrome.");
        } else {
          toast("nome do arquivo guardado. Pra validar e renderizar, liga o editor local no Mac e seleciona de novo.");
        }
      });
      alvo.addEventListener("dragover", (e) => { e.preventDefault(); alvo.classList.add("drag-over"); });
      alvo.addEventListener("dragleave", () => alvo.classList.remove("drag-over"));
      alvo.addEventListener("drop", (e) => {
        e.preventDefault(); alvo.classList.remove("drag-over");
        const f = e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) { alvo.value = f.path || f.name; if (!f.path) toast("o navegador só passa o nome. Pro caminho completo, usa o selecionar… com o editor local ligado."); }
      });
    });
  }
  ligaSeletores((tipo) => API.escolherArquivo(tipo), () => $("#btnInspecionarMidia").click());


  // ---------- transcrição + legenda reais (worker local) ----------
  function mostraSrt(url) { const a = $("#linkSrt"); if (!a) return; if (url) { a.href = url; a.hidden = false; } else a.hidden = true; }
  $("#btnTranscrever").addEventListener("click", async () => {
    const proj = getProjeto();
    const bt = $("#btnTranscrever"), msg = $("#transcMsg");
    bt.disabled = true; msg.textContent = "começando…";
    try {
      const r = await API.transcrever(proj.id);
      if (r && r.semWorker) { msg.textContent = "liga o editor local no Mac (run.sh) pra transcrever"; return; }
      let falhas = 0;
      const fim = await new Promise((ok, rej) => {
        const t = setInterval(async () => {
          let job;
          try { job = await API.obterJob(r.job.id); falhas = 0; }
          catch (e) {
            falhas += 1;
            if (falhas >= 5) { clearInterval(t); rej(e); }
            return;
          }
          const ult = (job.log || []).slice(-1)[0] || "";
          msg.textContent = `${job.progresso}% · ${ult.replace(/^\[[^\]]+\]\s*/, "").slice(0, 90)}`;
          if (job.estado === "pronto" || job.estado === "erro") { clearInterval(t); ok(job); }
        }, 1500);
      });
      if (fim.estado === "erro") { msg.textContent = (fim.log || []).slice(-1)[0] || "deu erro"; toast("a transcrição falhou — veja a mensagem"); return; }
      await carregarTudo();
      mostraSrt(API.legendaUrl(proj.id));
      msg.textContent = "✓ transcrição pronta · legenda .srt gerada ao lado do vídeo";
      toast("transcrição pronta");
      window.abrirEsteira(2);
    } catch (e) { msg.textContent = "erro: " + e.message; }
    finally { bt.disabled = false; }
  });
  $("#buscaFala").addEventListener("input", renderEsteira);
  $("#btnInspecionarMidia").addEventListener("click", async () => {
    const proj = getProjeto();
    const bt = $("#btnInspecionarMidia");
    bt.disabled = true;
    try {
      const res = await API.ingerirMidia(proj.id, { source_video: $("#inSourceVideo").value.trim(), source_audio: $("#inSourceAudio").value.trim() });
      if (res.projeto) Object.assign(proj, res.projeto);
      renderEsteira();
      if (res.midia?.existe) toast(`arquivo validado (${res.midia.tamanho_mb} MB · 0 MB upload)`);
      else if (estado.modo === "worker-local") toast(res.midia?.erro || "caminho não encontrado no Mac — usa selecionar…");
      else toast("caminho registrado (modo web)");
    } catch (e) {
      toast("erro ao inspecionar: " + (e.message || "falha no worker"));
    } finally { bt.disabled = false; }
  });

  window.clicarFalaTranscricao = async function (tId, pecaId) {
    const proj = getProjeto();
    if (pecaId) return window.togglePecaLote(pecaId);
    const fala = proj.transcricao.find(t => t.id === tId);
    if (!fala) return;
    await API.criarCorteManual(proj.id, { transcricao_id: fala.id, tempo: fala.tempo, texto: fala.texto });
    await carregarTudo();
    toast("corte manual criado a partir da transcrição!");
  };

  window.togglePecaLote = async function (pecaId) {
    const proj = getProjeto();
    const pc = proj.pecas.find(x => x.id === pecaId);
    if (!pc) return;
    pc.selecionado = pc.selecionado === false;
    await API.atualizarPeca(proj.id, pecaId, { selecionado: pc.selecionado });
    renderEsteira();
  };

  window.selecionarPeca = function (id) {
    estado.pecaId = id;
    estado.frame = 0;
    pararPlayers();
    renderEsteira();
  };

  function agendarCopy() {
    const proj = getProjeto();
    const pc = getPeca(estado.pecaId, proj);
    const cli = getCliente(proj.cliente_id);
    pc.titulo = $("#cpTitulo").value;
    pc.hook = $("#cpHook").value;
    pc.legenda = $("#cpLegenda").value;
    clearTimeout(estado.auditTimer);
    estado.auditTimer = setTimeout(async () => {
      await API.atualizarPeca(proj.id, pc.id, { titulo: pc.titulo, hook: pc.hook, legenda: pc.legenda });
      rodarAuditoriaCopy(pc, cli);
    }, 220);
  }
  $("#cpTitulo").addEventListener("input", agendarCopy);
  $("#cpHook").addEventListener("input", agendarCopy);
  $("#cpLegenda").addEventListener("input", agendarCopy);

  $("#btnTrocarAnguloCopy").addEventListener("click", async () => {
    const proj = getProjeto();
    const pc = getPeca(estado.pecaId, proj);
    if (!pc.angulos || !pc.angulos.length) { toast("sem variação extra cadastrada nesta peça"); return; }
    const atual = pc.legenda;
    pc.legenda = pc.angulos.shift();
    pc.angulos.push(atual);
    await API.atualizarPeca(proj.id, pc.id, { legenda: pc.legenda });
    renderEsteira();
    toast("ângulo editorial trocado");
  });

  $("#btnMarcarCopyOk").addEventListener("click", async () => {
    const proj = getProjeto();
    const pc = getPeca(estado.pecaId, proj);
    pc.copy_ok = !pc.copy_ok;
    const r = await API.atualizarPeca(proj.id, pc.id, { copy_ok: pc.copy_ok });
    estado.pendencias = r.pendencias;
    renderTudo();
    toast(pc.copy_ok ? "copy aprovada para render" : "copy reaberta");
  });

  window.aplicarEstiloPeca = async function (pecaId, estiloId) {
    const proj = getProjeto();
    const pc = proj.pecas.find(x => x.id === pecaId);
    if (!pc) return;
    pc.estilo_id = estiloId;
    await API.atualizarPeca(proj.id, pecaId, { estilo_id: estiloId });
    renderEsteira();
    toast(`estilo "${estiloId}" aplicado`);
  };

  $("#btnAplicarModeloLote").addEventListener("click", async () => {
    const proj = getProjeto();
    const reels = getReels(proj);
    const ativo = reels.find(r => r.id === estado.pecaId) || reels[0];
    if (!ativo) return;
    const r = await API.aplicarEstiloLote(proj.id, ativo.estilo_id);
    if (r.projeto) Object.assign(proj, r.projeto);
    renderEsteira();
    toast(`estilo "${ativo.estilo_id}" aplicado no lote inteiro`);
  });

  $("#selEnquadramento").addEventListener("change", async (e) => {
    const proj = getProjeto();
    const pc = getReels(proj).find(r => r.id === estado.pecaId) || getReels(proj)[0];
    if (!pc) return;
    pc.enquadramento = e.target.value;
    await API.atualizarPeca(proj.id, pc.id, { enquadramento: pc.enquadramento });
    toast(`enquadramento: ${pc.enquadramento}`);
  });

  $("#selTrilha").addEventListener("change", async (e) => {
    const proj = getProjeto();
    const pc = getReels(proj).find(r => r.id === estado.pecaId) || getReels(proj)[0];
    if (!pc) return;
    pc.trilha = e.target.value;
    await API.atualizarPeca(proj.id, pc.id, { trilha: pc.trilha });
    toast("áudio atualizado");
  });

  $("#btnToggleSafe").addEventListener("click", () => {
    estado.safeZone = !estado.safeZone;
    $("#videoPreview").classList.toggle("com-safe", estado.safeZone);
    toast(estado.safeZone ? "safe zone 9:16 + grade 3:4 ligada" : "safe zone oculta");
  });

  $("#btnRenderizarLote").addEventListener("click", async () => {
    const proj = getProjeto();
    $("#renderLog").style.display = "block";
    const r = await API.renderizar(proj.id, {});
    if (r.simulado) {
      $("#renderMsg").textContent = `✓ lote validado (${r.job.total} peças)`;
      $("#renderLog").textContent = r.job.log.join("\n");
      await carregarTudo();
      toast("lote validado! ligue o Worker Local no Mac para render MP4");
      return;
    }
    clearInterval(estado.jobTimer);
    estado.jobTimer = setInterval(async () => {
      const job = await API.obterJob(r.job.id);
      $("#renderMsg").textContent = `${job.estado === "pronto" ? "✓ concluído" : "renderizando"} · ${job.concluidos}/${job.total} (${job.progresso}%)`;
      $("#renderLog").textContent = (job.log || []).join("\n");
      if (job.estado === "pronto" || job.estado === "erro") {
        clearInterval(estado.jobTimer);
        await carregarTudo();
        toast(job.estado === "pronto" ? "render em lote concluído!" : "erro no job");
      }
    }, 450);
  });

  window.resolverRetrabalho = async function (pecaId, tipoAjuste) {
    const proj = getProjeto();
    const res = await API.resolverAjuste(proj.id, pecaId, {
      tipo_ajuste: tipoAjuste,
      titulo: $("#rtTitulo").value.trim(),
      legenda: $("#rtLegenda").value.trim(),
      salvar_regra: $("#rtRegra").value.trim()
    });
    await carregarTudo();
    toast(`v${res.peca.versao} liberada para a cliente!`);
  };

  window.atualizarAgendaPeca = async function (pecaId, dia) {
    const proj = getProjeto();
    await API.atualizarPeca(proj.id, pecaId, { dia_agenda: dia });
    const pc = proj.pecas.find(x => x.id === pecaId);
    if (pc) pc.dia_agenda = dia;
    toast("agenda salva");
  };

  window.togglePostado = async function (pecaId) {
    const proj = getProjeto();
    const pc = proj.pecas.find(x => x.id === pecaId);
    if (!pc) return;
    pc.postado = !pc.postado;
    const r = await API.atualizarPeca(proj.id, pecaId, { postado: pc.postado });
    estado.pendencias = r.pendencias;
    renderTudo();
    toast(pc.postado ? "marcado como postado ✓" : "desmarcado");
  };

  window.copiarRecadoWhatsapp = function () {
    const proj = getProjeto();
    const cli = getCliente(proj.cliente_id);
    const lote = getLote(proj);
    const link = `${location.origin}${location.pathname}?portal=1&entrega=${encodeURIComponent(proj.slug)}`;
    const nome = (cli?.contato || "").split(" ")[0] || "oi";
    const txt = `Oi ${nome}! Subi a entrega de "${proj.titulo}" no seu portal da Cuida (${lote.length} peças com prévia, legenda e agenda sugerida da semana): ${link} — Nada vai ao ar sem o seu ok!`;
    navigator.clipboard?.writeText(txt).catch(() => {});
    toast("recado copiado para o WhatsApp");
  };
  $("#btnCopiarRecadoWpp").addEventListener("click", window.copiarRecadoWhatsapp);
  $("#btnBaixarZip").addEventListener("click", () => API.baixarZip(getProjeto(), getCliente(getProjeto().cliente_id)));
  $("#btnClZip").addEventListener("click", () => API.baixarZip(getProjeto(), getCliente(getProjeto().cliente_id)));

  function renderBrand() {
    const cli = getCliente(estado.clienteId);
    if (!cli) return;
    $("#brandLista").innerHTML = `
      <div class="painel__head"><span class="painel__titulo">Clientes (${estado.clientes.length})</span></div>
      ${estado.clientes.map(c => `
        <div class="proj-item ${c.id === cli.id ? "ativo" : ""}" onclick="estado.clienteId='${c.id}'; renderBrand();">
          <div style="display:flex; align-items:center; gap:9px;">
            <span class="proj-cor" style="background:${c.cor};"></span>
            <div><div style="font-weight:600; font-size:13.5px;">${c.nome}</div><div class="mono faint">${c.handle || c.id}</div></div>
          </div>
        </div>
      `).join("")}
    `;
    $("#brandEditor").innerHTML = `
      <div class="box__title"><span>${cli.nome}</span><span class="mono faint">brand kit · ${cli.id}</span></div>
      <div class="col-2" style="margin-bottom:12px;">
        <div><label class="label">contato</label><input class="input" id="bkContato" value="${cli.contato || ""}"></div>
        <div><label class="label">e-mail de acesso</label><input class="input" id="bkEmail" value="${cli.email || ""}"></div>
        <div><label class="label">instagram</label><input class="input" id="bkHandle" value="${cli.handle || ""}"></div>
        <div><label class="label">fonte / alfabeto</label><input class="input" id="bkFonte" value="${cli.fonte || ""}"></div>
        <div><label class="label">estilo padrão Edita Core Pro</label>
          <select class="input" id="bkEstilo">${estado.estilos.map(e => `<option value="${e.id}" ${e.id === cli.estilo_padrao ? "selected" : ""}>${e.nome}</option>`).join("")}</select>
        </div>
      </div>
      <div style="margin-bottom:12px;"><label class="label">link de acesso direto (só projetos deste cliente)</label><input class="input mono" readonly value="${location.origin}${location.pathname}?cliente=${encodeURIComponent(cli.id)}" onclick="this.select(); navigator.clipboard?.writeText(this.value).catch(()=>{}); toast('link de acesso copiado');"></div>
      <div style="margin-bottom:12px;"><label class="label">palavras banidas extras (vírgula)</label><input class="input" id="bkBanidas" value="${(cli.palavras_banidas || []).join(", ")}"></div>
      <div style="margin-bottom:14px;"><label class="label">travas de linguagem e aprendizados (1 por linha)</label><textarea class="input" id="bkRegras" rows="4">${(cli.regras || []).join("\n")}</textarea></div>
      <button class="btn btn--primario btn--sm" onclick="salvarBrandKit('${cli.id}')">salvar alterações</button>
    `;
  }
  window.renderBrand = renderBrand;

  window.salvarBrandKit = async function (cid) {
    await API.salvarCliente(cid, {
      contato: $("#bkContato").value.trim(),
      email: $("#bkEmail").value.trim(),
      handle: $("#bkHandle").value.trim(),
      fonte: $("#bkFonte").value.trim(),
      estilo_padrao: $("#bkEstilo").value,
      palavras_banidas: $("#bkBanidas").value.split(",").map(s => s.trim()).filter(Boolean),
      regras: $("#bkRegras").value.split("\n").map(s => s.trim()).filter(Boolean)
    });
    await carregarTudo();
    toast("brand kit salvo");
  };

  function renderVisaoCliente() {
    const proj = getProjeto();
    if (!proj) return;
    const cli = getCliente(proj.cliente_id);
    const lote = getLote(proj);
    const aprovados = lote.filter(p => p.aprovacao === "aprovado").length;

    $("#clSubHero").textContent = `${cli?.nome || ""} · entrega preparada pela Cuida`;
    $("#clTituloHero").textContent = proj.titulo;
    $("#clResumoBadge").textContent = `${aprovados} de ${lote.length} aprovados`;
    $("#clContatoHero").textContent = `${cli?.contato || ""} · link único da entrega`;

    $$("#clAbas .tab-btn").forEach(b => b.classList.toggle("ativa", b.dataset.cltab === estado.clTab));
    const emAgenda = estado.clTab === "agenda";
    $("#clModoPecas").style.display = emAgenda ? "none" : "block";
    $("#clModoAgenda").style.display = emAgenda ? "block" : "none";

    if (emAgenda) {
      $("#clListaAgenda").innerHTML = lote.map((c, i) => `
        <div class="fala-row" style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;" onclick="estado.clTab='tudo'; estado.clPecaId='${c.id}'; renderVisaoCliente();">
          <div><span class="tag" style="margin-right:6px;">${c.dia_agenda || "A definir"}</span><strong>0${i + 1}. ${c.titulo}</strong> <span class="mono faint">${c.tipo === "carousel" ? "Carrossel" : "Reel"}</span></div>
          <span class="tag ${c.aprovacao === "aprovado" ? "tag--ok" : (c.aprovacao === "ajuste" ? "tag--aviso" : "")}">${c.aprovacao}</span>
        </div>
      `).join("");
      return;
    }

    const filtradas = lote.filter(p => estado.clTab === "tudo" || p.tipo === estado.clTab);
    const atual = filtradas.find(p => p.id === estado.clPecaId) || filtradas[0];
    if (!atual) { $("#clCapitulos").innerHTML = `<div class="muted">Nenhuma peça nesta aba.</div>`; return; }
    estado.clPecaId = atual.id;

    $("#clCapitulos").innerHTML = filtradas.map((c, i) => {
      const st = c.aprovacao === "aprovado" ? `<span class="tag tag--ok">aprovado</span>` : (c.aprovacao === "ajuste" ? `<span class="tag tag--aviso">ajuste</span>` : `<span class="tag">aguardando</span>`);
      return `<button class="cap-btn ${c.id === atual.id ? "ativo" : ""}" onclick="selecionarPecaCliente('${c.id}')"><div style="display:flex; justify-content:space-between; margin-bottom:5px;"><span class="mono faint">${c.tipo === "carousel" ? "carrossel" : `reel 0${i + 1}`} · v${c.versao || 1}</span>${st}</div><div style="font-weight:600; font-size:13px; line-height:1.3;">${c.titulo}</div></button>`;
    }).join("");

    if (atual.tipo === "carousel") {
      const slides = atual.slides || [atual.titulo];
      const sIdx = estado.slideIdx % slides.length;
      $("#clMidiaCol").innerHTML = `
        <div class="slide-card-preview">
          <span class="mono faint">carrossel · slide ${sIdx + 1}/${slides.length}</span>
          <div style="font-size:18px; font-weight:700; line-height:1.3;">${slides[sIdx]}</div>
          <span class="mono faint">${cli?.handle || ""}</span>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn btn--sm" onclick="mudarSlide(-1)">← anterior</button>
          <button class="btn btn--sm" onclick="mudarSlide(1)">próximo →</button>
        </div>
      `;
    } else {
      const frames = atual.frames || [`<span>${atual.hook}</span>`];
      $("#clMidiaCol").innerHTML = `
        <div class="player-916 est-${atual.estilo_id || "cartao-papel"}" id="clPlayer">
          <div class="player-916__bg"></div>
          <div class="player-916__z" style="display:flex; justify-content:space-between;">
            <span class="mono" style="font-size:10px; opacity:.85;">${(cli?.nome || "").toLowerCase()}</span>
            <span class="mono" style="font-size:10px; opacity:.85;">${atual.duracao}</span>
          </div>
          <div class="player-916__z"><div class="capa-preview">${atual.titulo}</div></div>
          <div class="player-916__z"><div class="sub-preview" id="clSub"><span>${frames[estado.frame % frames.length]}</span></div><div class="prog"><div class="prog__fill" id="clBar"></div></div></div>
        </div>
        <div style="display:flex; gap:8px; align-items:center;">
          <button class="btn btn--sm" id="btnClPlay" onclick="togglePlay('cliente')">▶ assistir prévia</button>
          <span class="mono muted" id="clTempoAtual">00:${String(estado.segundoSim).padStart(2, "0")}</span>
        </div>
      `;
    }

    $("#clMetaPeca").textContent = `${atual.tipo === "carousel" ? "carrossel" : `reel · ${atual.inicio} → ${atual.fim}`} · ${atual.duracao} · sugestão: ${atual.dia_agenda || "a definir"} · v${atual.versao || 1}`;
    $("#clTituloPeca").textContent = atual.titulo;
    $("#clLegendaTexto").textContent = atual.legenda;
    const stCls = atual.aprovacao === "aprovado" ? "tag--ok" : (atual.aprovacao === "ajuste" ? "tag--aviso" : "");
    $("#clStatusPeca").className = `tag ${stCls}`;
    $("#clStatusPeca").textContent = atual.aprovacao === "aprovado" ? "aprovado" : (atual.aprovacao === "ajuste" ? "ajuste enviado" : "aguardando seu ok");
    $("#btnClAprovar").textContent = atual.aprovacao === "aprovado" ? "✓ Peça aprovada" : "Aprovar peça e texto";
    if (atual.nota_cliente) {
      $("#clNotaExibicao").style.display = "block";
      $("#clNotaExibicao").innerHTML = `<strong>Seu pedido de ajuste:</strong> ${atual.nota_cliente}`;
    } else {
      $("#clNotaExibicao").style.display = "none";
    }
    $("#clBoxAjuste").style.display = "none";
  }
  window.renderVisaoCliente = renderVisaoCliente;

  $$("#clAbas .tab-btn").forEach(b => b.addEventListener("click", () => { estado.clTab = b.dataset.cltab; renderVisaoCliente(); }));

  window.mudarSlide = function (delta) {
    const atual = getPeca(estado.clPecaId);
    const total = (atual?.slides || []).length || 1;
    estado.slideIdx = (estado.slideIdx + delta + total) % total;
    renderVisaoCliente();
  };

  window.selecionarPecaCliente = function (id) {
    pararPlayers();
    estado.clPecaId = id;
    estado.frame = 0;
    estado.slideIdx = 0;
    renderVisaoCliente();
  };

  $("#btnClAprovar").addEventListener("click", async () => {
    const proj = getProjeto();
    await API.aprovarPeca(proj.id, estado.clPecaId);
    await carregarTudo();
    toast("peça aprovada!");
  });

  $("#btnClAbrirAjuste").addEventListener("click", () => {
    const box = $("#clBoxAjuste");
    const aberto = box.style.display === "block";
    box.style.display = aberto ? "none" : "block";
    if (!aberto) {
      const t = $("#clTempoAtual")?.textContent || "00:18";
      if (!$("#clTxtAjuste").value) $("#clTxtAjuste").value = `Em ${t}: `;
      $("#clTxtAjuste").focus();
    }
  });
  $("#btnClCancelarAjuste").addEventListener("click", () => { $("#clBoxAjuste").style.display = "none"; });

  $("#btnClEnviarAjuste").addEventListener("click", async () => {
    const txt = $("#clTxtAjuste").value.trim();
    if (!txt) { toast("escreva o que quer ajustar"); return; }
    const proj = getProjeto();
    await API.pedirAjuste(proj.id, estado.clPecaId, txt);
    $("#clTxtAjuste").value = "";
    await carregarTudo();
    toast("ajuste enviado para a Cuida");
  });

  $("#btnClCopiarLegenda").addEventListener("click", () => {
    const pc = getPeca(estado.clPecaId);
    navigator.clipboard?.writeText(pc?.legenda || "").catch(() => {});
    toast("legenda copiada");
  });

  window.togglePlay = function (modo) {
    if (estado.tocando) { pararPlayers(); return; }
    estado.tocando = true;
    if (modo === "estudio" && $("#btnPlayVideo")) $("#btnPlayVideo").textContent = "❚❚ pausar";
    if (modo === "cliente" && $("#btnClPlay")) $("#btnClPlay").textContent = "❚❚ pausar";
    let pct = 20;
    estado.timer = setInterval(() => {
      const c = getPeca(modo === "estudio" ? estado.pecaId : estado.clPecaId);
      const frames = c?.frames || ["<span>prévia</span>"];
      estado.frame = (estado.frame + 1) % frames.length;
      estado.segundoSim = (estado.segundoSim + 6) % 52;
      pct = pct >= 92 ? 18 : pct + 26;
      if (modo === "estudio") {
        if ($("#vpSub")) $("#vpSub").innerHTML = `<span>${frames[estado.frame]}</span>`;
        if ($("#vpBar")) $("#vpBar").style.width = `${pct}%`;
      } else {
        if ($("#clSub")) $("#clSub").innerHTML = `<span>${frames[estado.frame]}</span>`;
        if ($("#clBar")) $("#clBar").style.width = `${pct}%`;
        if ($("#clTempoAtual")) $("#clTempoAtual").textContent = `00:${String(estado.segundoSim).padStart(2, "0")}`;
      }
    }, 1250);
  };
  $("#btnPlayVideo").addEventListener("click", () => window.togglePlay("estudio"));

  function renderTudo() {
    renderBreadcrumb();
    renderHome();
    renderEsteira();
    renderBrand();
    renderVisaoCliente();
  }

  const qsInit = new URLSearchParams(location.search);
  estado.clienteFiltro = qsInit.get("cliente") || qsInit.get("conta") || null;

  carregarTudo().then(() => {
    const qs = qsInit;
    if (qs.get("entrega")) {
      const found = estado.projetos.find(p => p.slug === qs.get("entrega") || p.id === qs.get("entrega"));
      if (found) { estado.projetoId = found.id; estado.clienteId = found.cliente_id; }
    }
    if (qs.get("portal") === "1" || qs.get("visao") === "cliente") {
      window.setPerspectiva("cliente");
    }
  });
})();

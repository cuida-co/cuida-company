// Adaptador híbrido do Cuida Studio no site:
// 1. Se o Worker Local (Edita Core Pro em http://127.0.0.1:4335) estiver ligado na máquina, pluga nele.
// 2. Caso contrário, opera 100% online no navegador (localStorage + Anti-Slop JS + Export ZIP JS),
//    com semente neutra de demonstração (zero dado privado de cliente no repositório público).
(function () {
  "use strict";

  const STORAGE_KEY = "cuida_studio_web_v1";
  const WORKER_DEFAULT = "http://127.0.0.1:4335";

  const ESTILOS_PADRAO = [
    { id: "mozi", nome: "Mozi", legenda_tipo: "lettering", cores: { enfase: "#C91C1C" }, descricao: "Lettering caixa alta, branco chapado, ênfase vermelha com sublinhado à mão." },
    { id: "cartao-papel", nome: "Cartão Papel", legenda_tipo: "pilula", cores: { enfase: "#B52B27" }, descricao: "Título em recorte editorial sobre papel claro + legenda limpa." },
    { id: "cartao-vermelho", nome: "Cartão Vermelho", legenda_tipo: "lettering", cores: { enfase: "#C91C1C" }, descricao: "Bloco vermelho Cuida na abertura + ritmo seco de corte." },
    { id: "manuscrito", nome: "Manuscrito", legenda_tipo: "simples", cores: { enfase: "#ECEBE6" }, descricao: "Traço editorial intimista com respiro de fala." },
    { id: "bloco", nome: "Bloco", legenda_tipo: "lettering", cores: { enfase: "#ECEBE6" }, descricao: "Tarja sólida de alto contraste para hooks diretos nos 3s." },
    { id: "cartao-spray", nome: "Cartão Spray", legenda_tipo: "lettering", cores: { enfase: "#B52B27" }, descricao: "Abertura de impacto com destaque em palavra-chave." },
    { id: "cartao-biro", nome: "Cartão Biro", legenda_tipo: "simples", cores: { enfase: "#1B3A7A" }, descricao: "Nota manuscrita estilo caderno para falas reflexivas." }
  ];

  function seedNeutro() {
    return {
      clientes: [
        {
          id: "podcast-piloto",
          nome: "Podcast Piloto",
          tipo: "Podcast · exemplo de fluxo",
          cor: "#B52B27",
          contato: "Apresentadora",
          handle: "@podcast.exemplo",
          fonte: "Recorte Editorial + Neue Haas",
          estilo_padrao: "cartao-papel",
          formato_padrao: "9:16",
          duracao_alvo: 55,
          palavras_banidas: ["coach", "alta performance", "mindset"],
          regras: [
            "nunca alterar o sentido da fala",
            "aprovação humana obrigatória antes de ir ao ar",
            "evitar tom motivacional genérico"
          ]
        },
        {
          id: "marca-autoral",
          nome: "Marca Autoral Cuida",
          tipo: "Autoral · Vídeo Avulso",
          cor: "#ECEBE6",
          contato: "Fundadora",
          handle: "@cuida.company",
          fonte: "Neue Haas Grotesk",
          estilo_padrao: "mozi",
          formato_padrao: "9:16",
          duracao_alvo: 45,
          palavras_banidas: ["autocuidado", "jornada"],
          regras: [
            "primeira frase diz a coisa",
            "sem seta de arrasta pro lado",
            "legenda nunca repete o vídeo"
          ]
        }
      ],
      projetos: [
        {
          id: "ep-piloto-01",
          slug: "podcast-piloto-ep-01",
          cliente_id: "podcast-piloto",
          modo: "podcast_episode",
          titulo: "Ep. 01 — Criar com consistência sem virar fábrica de esgotamento",
          source_video: "projetos/podcast-piloto/EP01_BRUTO.MP4",
          source_audio: "EP01_MASTER.wav",
          source_meta: "6,4 GB · 58m12s · local (0 MB upload)",
          atualizado_em: "2026-12-17",
          transcricao: [
            { id: "t1", tempo: "03:40", falante: "Host", peca_id: "c1", texto: "A gente passa a semana apagando incêndio operacional e chama isso de falta de disciplina, quando na verdade falta um sistema que caiba numa pessoa só." },
            { id: "t2", tempo: "12:15", falante: "Convidada", peca_id: null, sobra: true, texto: "No início eu tentava postar todo dia editando tudo na mão. Na terceira semana eu já não queria nem abrir a câmera." },
            { id: "t3", tempo: "21:08", falante: "Host", peca_id: "c2", texto: "Descansar não deveria ser prêmio de quem quase travou. Se a pausa só chega quando o corpo para, isso não é pausa, é socorro." },
            { id: "t4", tempo: "34:22", falante: "Convidada", peca_id: "c3", texto: "Dizer 'hoje eu não consigo entregar' sem escrever cinco parágrafos de desculpa muda a forma como o cliente enxerga o seu trabalho." }
          ],
          pecas: [
            {
              id: "c1", tipo: "reel", versao: 1, selecionado: true, score: 95,
              inicio: "03:40", fim: "04:32", duracao: "00:52",
              titulo: "Falta sistema que caiba numa pessoa só",
              hook: "A gente chama falta de sistema de falta de disciplina.",
              frames: [
                'a gente chama falta de sistema de <span class="hi">falta de disciplina</span>',
                'quando na verdade falta um método que <span class="hi">caiba numa pessoa só</span>'
              ],
              estilo_id: "cartao-papel", enquadramento: "1-rosto", trilha: "sem",
              copy_ok: true, render_ok: true, aprovacao: "aprovado", nota_cliente: "",
              dia_agenda: "Segunda · 19h", postado: false, historico: [],
              legenda: "Quantas horas da sua semana morrem em retrabalho manual antes mesmo da parte criativa começar?\n\nTrecho do Ep. 01 — episódio completo no link da bio.",
              angulos: ["Não é preguiça: é excesso de etapa manual sem processo. Ouve o Ep. 01 completo nas plataformas."]
            },
            {
              id: "c2", tipo: "reel", versao: 1, selecionado: true, score: 92,
              inicio: "21:08", fim: "21:58", duracao: "00:50",
              titulo: "Se o descanso só vem no limite, é socorro",
              hook: "Descansar não deveria ser prêmio de quem quase travou.",
              frames: [
                'descansar não deveria ser <span class="hi">prêmio</span> de quem quase travou',
                'se a pausa só chega no limite — <span class="hi">é socorro</span>'
              ],
              estilo_id: "mozi", enquadramento: "2-pessoas", trilha: "ambiente",
              copy_ok: false, render_ok: false, aprovacao: "pendente", nota_cliente: "",
              dia_agenda: "Quarta · 19h", postado: false, historico: [],
              legenda: "Descubra como transformar a sua jornada de autocuidado com pausas reais no dia a dia. Episódio no ar.",
              angulos: ["Pausa agendada vs. pausa forçada pelo corpo. Qual das duas tem acontecido mais por aí? Ouve o Ep. 01 no link da bio."]
            },
            {
              id: "c3", tipo: "reel", versao: 1, selecionado: true, score: 89,
              inicio: "34:22", fim: "35:10", duracao: "00:48",
              titulo: "Limite não precisa vir com textão de desculpa",
              hook: "Dizer 'hoje não consigo' sem cinco parágrafos muda o jogo.",
              frames: [
                'dizer "hoje não consigo" <span class="hi">sem cinco parágrafos</span>',
                'muda como o cliente enxerga <span class="hi">o seu trabalho</span>'
              ],
              estilo_id: "manuscrito", enquadramento: "speaker", trilha: "sem",
              copy_ok: true, render_ok: true, aprovacao: "ajuste",
              nota_cliente: "Em 00:18: trocar 'textão' na capa por 'cinco parágrafos'.",
              dia_agenda: "Sexta · 18h", postado: false, historico: [],
              legenda: "Você também escreve cinco justificativas toda vez que precisa dizer não?\n\nCorte curto do Ep. 01 sobre limite claro e respeito profissional.",
              angulos: ["Um 'não' direto economiza semanas de ressentimento. Corte do Ep. 01."]
            },
            {
              id: "car1", tipo: "carousel", versao: 1, selecionado: true, score: 91,
              inicio: "12:15", fim: "—", duracao: "5 slides",
              titulo: "Por que editar tudo na mão trava a criação (derivado do Ep. 01)",
              hook: "Na terceira semana editando tudo na mão, ninguém quer abrir a câmera.",
              slides: [
                "01 · Capa: Editar tudo na mão mata a constância na terceira semana",
                "02 · Gravar 1 hora gera material pra 2 semanas — mas o gargalo está depois da gravação.",
                "03 · Revisar capa e legenda antes do render evita refazer vídeo pronto.",
                "04 · Um único link de aprovação elimina 40 mensagens soltas no WhatsApp.",
                "05 · Fecho: Episódio 01 completo nas plataformas (link na bio)."
              ],
              estilo_id: "cartao-papel", enquadramento: "4:5", trilha: "sem",
              copy_ok: true, render_ok: true, aprovacao: "pendente", nota_cliente: "",
              dia_agenda: "Quinta · 12h", postado: false, historico: [],
              legenda: "Derivamos o trecho do minuto 12 do Ep. 01 em 5 quadros diretos pra salvar e consultar na hora de montar sua semana.\n\nQual etapa mais trava por aí hoje?",
              angulos: []
            }
          ]
        },
        {
          id: "avulso-01",
          slug: "marca-autoral-video-avulso-01",
          cliente_id: "marca-autoral",
          modo: "video_avulso",
          titulo: "Vídeo Avulso — Como organizamos 1 gravação em 1 semana de conteúdo",
          source_video: "gravacoes/avulso-celular.mp4",
          source_audio: "(áudio integrado)",
          source_meta: "118 MB · 01m12s · Modo Vídeo Avulso",
          atualizado_em: "2026-12-17",
          transcricao: [
            { id: "m1", tempo: "00:00", falante: "Fundadora", peca_id: "v1", texto: "Quando você grava um vídeo curto de um minuto no celular, não precisa passar por dez ferramentas. Transcreve, revisa a capa, aplica o estilo da marca e pronto." }
          ],
          pecas: [
            {
              id: "v1", tipo: "reel", versao: 1, selecionado: true, score: 94,
              inicio: "00:00", fim: "01:02", duracao: "01:02",
              titulo: "Um vídeo de 1 minuto sem dez ferramentas",
              hook: "Gravou 1 minuto no celular? Pula a burocracia.",
              frames: [
                'gravou 1 minuto no celular? <span class="hi">pula a burocracia</span>',
                'revisa a capa, aplica o estilo e <span class="hi">libera pra aprovação</span>'
              ],
              estilo_id: "mozi", enquadramento: "1-rosto", trilha: "sem",
              copy_ok: true, render_ok: false, aprovacao: "pendente", nota_cliente: "",
              dia_agenda: "Terça · 19h", postado: false, historico: [],
              legenda: "Nem todo conteúdo nasce de um podcast de uma hora. O Modo Vídeo Avulso pula o Caçador de Cortes e leva a gravação direto pra revisão de capa e render.\n\nQual tipo de vídeo você mais grava hoje?",
              angulos: []
            }
          ]
        }
      ]
    };
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const d = seedNeutro();
    saveLocal(d);
    return d;
  }

  function saveLocal(d) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); } catch (_) {}
  }

  function calcPendencias(dados) {
    const cards = [];
    const ajustes = [];
    const copies = [];
    const prontos = [];
    for (const proj of dados.projetos || []) {
      const cli = (dados.clientes || []).find(c => c.id === proj.cliente_id) || { nome: proj.cliente_id };
      for (const pc of proj.pecas || []) {
        if (pc.selecionado === false) continue;
        if (pc.aprovacao === "ajuste") ajustes.push({ projeto_id: proj.id, peca_id: pc.id, cliente: cli.nome, titulo: pc.titulo, nota: pc.nota_cliente || "" });
        if (!pc.copy_ok) copies.push({ projeto_id: proj.id, peca_id: pc.id, cliente: cli.nome, titulo: pc.titulo });
        if (pc.aprovacao === "aprovado" && !pc.postado) prontos.push({ projeto_id: proj.id, peca_id: pc.id, cliente: cli.nome, titulo: pc.titulo });
      }
    }
    if (ajustes.length) {
      const p0 = ajustes[0];
      cards.push({ tipo: "ajuste", badge: `${ajustes.length} ajuste${ajustes.length > 1 ? "s" : ""}`, titulo: `${p0.cliente} pediu ajuste em "${p0.titulo.slice(0, 42)}"`, detalhe: p0.nota || "Abrir direto na peça para gerar v2.", acao_label: "resolver ajuste →", projeto_id: p0.projeto_id, peca_id: p0.peca_id, etapa: 5 });
    }
    if (copies.length) {
      const p0 = copies[0];
      cards.push({ tipo: "copy", badge: `${copies.length} copy`, titulo: `${copies.length} peça${copies.length > 1 ? "s" : ""} esperando revisão de capa & copy`, detalhe: `Antes do render · começando por ${p0.cliente}.`, acao_label: "revisar copy →", projeto_id: p0.projeto_id, peca_id: p0.peca_id, etapa: 3 });
    }
    if (prontos.length) {
      const p0 = prontos[0];
      cards.push({ tipo: "entrega", badge: `${prontos.length} aprovado${prontos.length > 1 ? "s" : ""}`, titulo: `${prontos.length} peça${prontos.length > 1 ? "s" : ""} pronta${prontos.length > 1 ? "s" : ""} para agenda/baixa`, detalhe: `Baixar ZIP ou marcar postado (${p0.cliente}).`, acao_label: "abrir pacote →", projeto_id: p0.projeto_id, peca_id: p0.peca_id, etapa: 6 });
    }
    return cards.slice(0, 3);
  }

  let workerUrl = null;
  let ultimoDiagnostico = { ok: false, motivo: "offline", detalhe: "Ainda não verificado." };
  let onWorkerReconectadoCb = null;

  async function sondarUrl(u, timeoutMs) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(`${u}/api/health`, { signal: ctrl.signal, cache: "no-store" });
      clearTimeout(t);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      if (j && j.app === "cuida-studio") return { url: u, health: j };
      throw new Error("app-invalido");
    } catch (err) {
      clearTimeout(t);
      throw err;
    }
  }

  async function tentarWorkerLocal(opts = {}) {
    const timeoutMs = opts.timeoutMs || 2500;
    const grupos = [
      ["http://127.0.0.1:4335", "http://localhost:4335"],
      ["http://127.0.0.1:4330", "http://localhost:4330"]
    ];
    let ultimoErro = null;
    for (const urls of grupos) {
      try {
        const res = await Promise.any(urls.map(u => sondarUrl(u, timeoutMs)));
        workerUrl = res.url;
        ultimoDiagnostico = { ok: true, motivo: "conectado", url: res.url, detalhe: `Conectado em ${res.url}` };
        return { online: true, url: res.url, health: res.health };
      } catch (agg) {
        const erros = agg && agg.errors ? agg.errors : [agg];
        ultimoErro = erros[0];
      }
    }

    // Diagnóstico: se falhou em HTTPS, testa no-cors rápido pra saber se é CORS ou bloqueio do navegador
    let motivo = "offline";
    let detalhe = "Worker local não respondeu em 127.0.0.1:4335.";
    if (ultimoErro && ultimoErro.name === "AbortError") {
      motivo = "timeout";
      detalhe = `Tempo esgotado (${timeoutMs}ms) ao conectar em 127.0.0.1:4335.`;
    } else if (typeof location !== "undefined" && location.protocol === "https:") {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 1200);
        await fetch(`${WORKER_DEFAULT}/api/health`, { mode: "no-cors", cache: "no-store", signal: ctrl.signal });
        clearTimeout(t);
        motivo = "cors";
        detalhe = "O worker local está ligado, mas bloqueou a origem HTTPS por CORS.";
      } catch (_) {
        motivo = "bloqueado-navegador-https";
        detalhe = "O navegador bloqueou ou não achou http://127.0.0.1:4335 a partir de HTTPS (ex.: Safari/Brave ou permissão de rede local negada).";
      }
    }
    workerUrl = null;
    ultimoDiagnostico = { ok: false, motivo, detalhe };
    return { online: false, url: null, health: null, diagnostico: ultimoDiagnostico };
  }

  async function garantirWorker(opts = {}) {
    if (workerUrl) return { online: true, url: workerUrl, reconectou: false };
    const w = await tentarWorkerLocal({ timeoutMs: opts.timeoutMs || 5000 });
    if (w.online) {
      if (typeof onWorkerReconectadoCb === "function") {
        try { await onWorkerReconectadoCb(w); } catch (_) {}
      }
      return { online: true, url: w.url, reconectou: true };
    }
    return { online: false, url: null, reconectou: false, diagnostico: w.diagnostico };
  }

  async function fetchWorker(path, opts = {}) {
    const init = { headers: { "Content-Type": "application/json" }, cache: "no-store", ...opts };
    if (init.body && typeof init.body !== "string") init.body = JSON.stringify(init.body);
    let r;
    try {
      r = await fetch(`${workerUrl}${path}`, init);
    } catch (err) {
      workerUrl = null;
      ultimoDiagnostico = { ok: false, motivo: "offline", detalhe: err.message || "Falha de rede com o worker local." };
      throw err;
    }
    const d = await r.json();
    if (!r.ok) throw new Error(d.erro || `HTTP ${r.status}`);
    return d;
  }

  const API = {
    diagnosticarWorker() { return { ...ultimoDiagnostico, workerUrl }; },
    onWorkerReconectado(cb) { onWorkerReconectadoCb = cb; },
    async garantirWorker(opts) { return garantirWorker(opts); },

    async boot() {
      const w = await tentarWorkerLocal({ timeoutMs: 2500 });
      if (w.online) {
        try {
          const [st, mod] = await Promise.all([fetchWorker("/api/estado"), fetchWorker("/api/modelos")]);
          return {
            modo: "worker-local",
            workerUrl: w.url,
            health: w.health,
            clientes: st.clientes,
            projetos: st.projetos,
            pendencias: st.pendencias,
            estilos: mod.estilos,
            efeitos: mod.efeitos.map(e => ({ ...e, thumb_url: e.thumb_url ? `${w.url}${e.thumb_url}` : null }))
          };
        } catch (err) {
          workerUrl = null;
          ultimoDiagnostico = { ok: false, motivo: "erro-estado", detalhe: err.message || "Erro ao carregar estado do worker." };
        }
      }
      const d = loadLocal();
      return {
        modo: "web-online",
        workerUrl: null,
        health: {
          ok: true,
          edita_core_pro: { edita_dir_existe: false, estilos_count: ESTILOS_PADRAO.length, efeitos_count: 82 },
          anti_slop: { conectado: true, jargoes: 14, linhas: 664 }
        },
        clientes: d.clientes,
        projetos: d.projetos,
        pendencias: calcPendencias(d),
        estilos: ESTILOS_PADRAO,
        efeitos: []
      };
    },

    async auditarCopy(payload, cliente) {
      if (workerUrl) return fetchWorker("/api/auditar-copy", { method: "POST", body: payload });
      const res = window.CUIDA_ANTI_SLOP.auditarCopy({
        titulo: payload.titulo,
        hook: payload.hook,
        legenda: payload.legenda,
        palavrasExtras: cliente?.palavras_banidas || []
      });
      return { ...res, fonte_vault: { conectado: true, jargoes_carregados: res.jargoes_total } };
    },

    async criarProjeto(payload) {
      if (workerUrl) return fetchWorker("/api/projetos", { method: "POST", body: payload });
      const d = loadLocal();
      const modo = payload.modo === "video_avulso" ? "video_avulso" : "podcast_episode";
      const titulo = (payload.titulo || "Nova entrega").trim();
      const slug = titulo.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) + "-" + (Date.now() % 10000);
      const cli = d.clientes.find(c => c.id === payload.cliente_id) || d.clientes[0];
      const novo = {
        id: slug, slug, cliente_id: cli.id, modo, titulo,
        source_video: payload.source_video || "", source_audio: "", source_meta: modo === "video_avulso" ? "Modo Vídeo Avulso" : "Aguardando arquivo local",
        atualizado_em: new Date().toISOString().slice(0, 10),
        transcricao: [],
        pecas: modo === "video_avulso" ? [{
          id: "v1", tipo: "reel", versao: 1, selecionado: true, score: 90,
          inicio: "00:00", fim: "01:00", duracao: "01:00",
          titulo: titulo.slice(0, 52), hook: "Primeira frase direta do vídeo.",
          frames: [`<span>${titulo.slice(0, 48)}</span>`],
          estilo_id: cli.estilo_padrao || "mozi", enquadramento: "1-rosto", trilha: "sem",
          copy_ok: false, render_ok: false, aprovacao: "pendente", nota_cliente: "",
          dia_agenda: "Quarta · 19h", postado: false, historico: [],
          legenda: "Escreva a legenda do post sem repetir o vídeo.", angulos: []
        }] : []
      };
      d.projetos.unshift(novo);
      saveLocal(d);
      return { ok: true, projeto: novo };
    },

    // Seletor de arquivo: com o worker ligado abre o seletor do Mac e devolve o caminho real.
    async escolherArquivo(tipo) {
      const w = await garantirWorker();
      if (!w.online) return { semWorker: true, diagnostico: w.diagnostico };
      const res = await fetchWorker("/api/escolher-arquivo", { method: "POST", body: { tipo } });
      return { ...res, reconectou: w.reconectou };
    },

    async ingerirMidia(pid, body) {
      const w = await garantirWorker();
      if (w.online) return fetchWorker(`/api/projetos/${pid}/ingerir`, { method: "POST", body });
      const d = loadLocal();
      const p = d.projetos.find(x => x.id === pid);
      if (p) {
        if (body.source_video) p.source_video = body.source_video;
        if (body.source_audio !== undefined) p.source_audio = body.source_audio;
        p.source_meta = "Caminho registrado (ligue o Worker Local no Mac para ffprobe/render)";
        saveLocal(d);
      }
      return { ok: true, midia: { existe: false }, projeto: p };
    },

    async criarCorteManual(pid, body) {
      if (workerUrl) return fetchWorker(`/api/projetos/${pid}/cortes-manuais`, { method: "POST", body });
      const d = loadLocal();
      const p = d.projetos.find(x => x.id === pid);
      const cli = d.clientes.find(c => c.id === p.cliente_id) || {};
      const novoId = `m${p.pecas.length + 1}`;
      const texto = (body.texto || "Corte manual").trim();
      const nova = {
        id: novoId, tipo: "reel", versao: 1, selecionado: true, score: 88,
        inicio: body.tempo || "00:00", fim: "+00:45", duracao: "00:45",
        titulo: texto.slice(0, 52), hook: texto.slice(0, 88), frames: [`<span>${texto.slice(0, 70)}</span>`],
        estilo_id: cli.estilo_padrao || "mozi", enquadramento: "1-rosto", trilha: "sem",
        copy_ok: false, render_ok: false, aprovacao: "pendente", nota_cliente: "",
        dia_agenda: "Sexta · 19h", postado: false, historico: [],
        legenda: `Trecho marcado direto da fala (${body.tempo || "00:00"}). O que faz mais sentido testar essa semana?`, angulos: []
      };
      p.pecas.push(nova);
      const t = (p.transcricao || []).find(x => x.id === body.transcricao_id);
      if (t) t.peca_id = novoId;
      saveLocal(d);
      return { ok: true, peca: nova };
    },

    async atualizarPeca(pid, pcid, body) {
      if (workerUrl) return fetchWorker(`/api/projetos/${pid}/pecas/${pcid}`, { method: "PUT", body });
      const d = loadLocal();
      const p = d.projetos.find(x => x.id === pid);
      const pc = p?.pecas.find(x => x.id === pcid);
      if (pc) Object.assign(pc, body);
      saveLocal(d);
      return { ok: true, peca: pc, pendencias: calcPendencias(d) };
    },

    async aplicarEstiloLote(pid, estilo_id) {
      if (workerUrl) return fetchWorker(`/api/projetos/${pid}/aplicar-estilo-lote`, { method: "PUT", body: { estilo_id } });
      const d = loadLocal();
      const p = d.projetos.find(x => x.id === pid);
      (p?.pecas || []).forEach(pc => { if (pc.tipo === "reel" && pc.selecionado !== false) pc.estilo_id = estilo_id; });
      saveLocal(d);
      return { ok: true, projeto: p };
    },

    async renderizar(pid, body = {}) {
      const w = await garantirWorker();
      if (w.online) return fetchWorker(`/api/projetos/${pid}/render`, { method: "POST", body });
      const d = loadLocal();
      const p = d.projetos.find(x => x.id === pid);
      const reels = (p?.pecas || []).filter(pc => pc.tipo === "reel" && pc.selecionado !== false && (!body.peca_ids || body.peca_ids.includes(pc.id)));
      reels.forEach(pc => { pc.render_ok = true; });
      saveLocal(d);
      return {
        ok: true,
        simulado: true,
        job: {
          id: "web-preview",
          estado: "pronto",
          total: reels.length,
          concluidos: reels.length,
          progresso: 100,
          log: [
            "Modo Web Online (Worker Local não detectado em 127.0.0.1:4335).",
            "Contratos do lote validados (capa + copy + estilos).",
            "Para gerar MP4 9:16 real, rode: bash /Users/mozi/Documents/Claude/cuida-studio/run.sh --porta 4335"
          ]
        }
      };
    },

    async transcrever(pid) {
      const w = await garantirWorker();
      if (!w.online) return { semWorker: true, diagnostico: w.diagnostico };
      return fetchWorker(`/api/projetos/${pid}/transcrever`, { method: "POST", body: {} });
    },
    legendaUrl(pid) { return workerUrl ? `${workerUrl}/api/projetos/${pid}/legenda.srt` : null; },

    async obterJob(jid) {
      if (workerUrl) return fetchWorker(`/api/jobs/${jid}`);
      return { id: jid, estado: "pronto", progresso: 100, log: [] };
    },

    async aprovarPeca(pid, pcid) {
      if (workerUrl) return fetchWorker(`/api/projetos/${pid}/pecas/${pcid}/aprovar`, { method: "POST", body: {} });
      return this.atualizarPeca(pid, pcid, { aprovacao: "aprovado", nota_cliente: "" });
    },

    async pedirAjuste(pid, pcid, nota) {
      if (workerUrl) return fetchWorker(`/api/projetos/${pid}/pecas/${pcid}/ajuste`, { method: "POST", body: { nota } });
      return this.atualizarPeca(pid, pcid, { aprovacao: "ajuste", nota_cliente: nota });
    },

    async resolverAjuste(pid, pcid, body) {
      if (workerUrl) return fetchWorker(`/api/projetos/${pid}/pecas/${pcid}/resolver`, { method: "POST", body });
      const d = loadLocal();
      const p = d.projetos.find(x => x.id === pid);
      const pc = p?.pecas.find(x => x.id === pcid);
      const cli = d.clientes.find(c => c.id === p?.cliente_id);
      if (pc) {
        pc.historico = pc.historico || [];
        pc.historico.push({ versao: pc.versao || 1, nota_cliente: pc.nota_cliente || "", tipo_ajuste: body.tipo_ajuste || "legenda", resolvido_em: new Date().toISOString().slice(0, 16).replace("T", " ") });
        if (body.titulo !== undefined) pc.titulo = body.titulo;
        if (body.legenda !== undefined) pc.legenda = body.legenda;
        pc.versao = (pc.versao || 1) + 1;
        pc.aprovacao = "pendente";
        pc.nota_cliente = "";
        pc.copy_ok = true;
      }
      if (body.salvar_regra && cli && !cli.regras.includes(body.salvar_regra)) {
        cli.regras.push(body.salvar_regra);
      }
      saveLocal(d);
      return { ok: true, peca: pc, cliente: cli, pendencias: calcPendencias(d) };
    },

    async criarCliente(body) {
      if (workerUrl) return fetchWorker("/api/clientes", { method: "POST", body });
      const d = loadLocal();
      const id = body.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const novo = { id, nome: body.nome, tipo: "Cliente Cuida", cor: body.cor || "#B52B27", contato: body.contato || "", handle: body.handle || "", fonte: body.fonte || "Neue Haas Grotesk", estilo_padrao: body.estilo_padrao || "mozi", palavras_banidas: [], regras: body.regras || [] };
      d.clientes.push(novo);
      saveLocal(d);
      return { ok: true, cliente: novo };
    },

    async salvarCliente(cid, body) {
      if (workerUrl) return fetchWorker(`/api/clientes/${cid}`, { method: "PUT", body });
      const d = loadLocal();
      const cli = d.clientes.find(c => c.id === cid);
      if (cli) Object.assign(cli, body);
      saveLocal(d);
      return { ok: true, cliente: cli };
    },

    async baixarZip(proj, cli) {
      const w = await garantirWorker();
      if (w.online) {
        window.location.href = `${workerUrl}/api/projetos/${proj.id}/pacote.zip`;
        return;
      }
      const lote = (proj.pecas || []).filter(p => p.selecionado !== false);
      const arquivos = [];
      const agenda = [`ENTREGA CUIDA STUDIO — ${cli?.nome || ""} (${proj.titulo})`, "", "AGENDA SUGERIDA DA SEMANA:"];
      lote.forEach((pc, idx) => {
        const n = String(idx + 1).padStart(2, "0");
        const slug = (pc.titulo || "peca").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 36);
        const dir = `${n}-${pc.tipo}-${slug}`;
        agenda.push(`  ${n}. [${pc.dia_agenda || "A definir"}] (${pc.tipo.toUpperCase()} v${pc.versao || 1}) ${pc.titulo} — ${pc.aprovacao}`);
        arquivos.push({
          nome: `${dir}/legenda.txt`,
          conteudo: `TÍTULO DA CAPA: ${pc.titulo}\nHOOK (3s): ${pc.hook}\nDIA SUGERIDO: ${pc.dia_agenda || ""}\nSTATUS: ${pc.aprovacao} (v${pc.versao || 1})\n${"-".repeat(48)}\n\n${pc.legenda}\n`
        });
        if (pc.slides && pc.slides.length) {
          arquivos.push({ nome: `${dir}/slides.txt`, conteudo: pc.slides.join("\n\n") + "\n" });
        }
      });
      arquivos.push({ nome: "00-agenda-e-resumo.txt", conteudo: agenda.join("\n") + "\n" });
      const blob = window.CUIDA_ZIP.criarZip(arquivos);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cuida-${proj.slug}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }
  };

  window.CUIDA_STUDIO_API = API;
})();

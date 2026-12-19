// cuida: acesso aos dados da área de clientes. Uma interface (window.CUIDA_API), dois adaptadores:
//   "supabase": Auth por link no e-mail, Postgres e Storage privado (a RLS do banco é quem manda; este arquivo não decide permissão).
//   "local":    tudo em localStorage, só neste navegador, para testar o fluxo sem Supabase. Imita as mesmas regras, sem valor de segurança.
// Nada aqui escreve resposta de cliente no console.
(function () {
  "use strict";
  var C = window.CUIDA_CLIENTES || {};
  var MIME = { md: "text/markdown", html: "text/html", pdf: "application/pdf" };
  var LIMITE = 20 * 1024 * 1024;
  var STATUS_SISTEMA = ["ativo", "em_implantacao", "manutencao", "pausado"];
  var MODOS_SISTEMA = ["nova_aba", "mesma_aba", "embutido"];
  var ICONES_SISTEMA = ["painel", "calendario", "mensagens", "agentes", "planilha", "estrela", "pasta", "link"];

  var MSG_PERMISSAO = "Você não tem permissão pra isso.";
  var MSG_JA_EXISTE = "Isso já está cadastrado.";
  var MSG_EMAIL = "Esse e-mail não parece completo. Confere o @ e o final (.com).";
  var MSG_URL = "Usa um endereço que comece com https:// ou uma rota interna (/caminho).";
  function erro(msg) { return new Error(msg); }
  function agora() { return new Date().toISOString(); }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
  }
  function slug(s) {
    return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  function tipoDoArquivo(nome) {
    var m = /\.([a-z0-9]+)$/i.exec(nome || ""), e = m ? m[1].toLowerCase() : "";
    if (e === "md" || e === "markdown") return "md";
    if (e === "html" || e === "htm") return "html";
    if (e === "pdf") return "pdf";
    return null;
  }
  function nomeSeguro(nome, tipo) {
    var base = slug((nome || "arquivo").replace(/\.[a-z0-9]+$/i, "")) || "arquivo";
    return base + "." + tipo;
  }
  function emailOk(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
  function urlSistemaOk(u) { return /^(https:\/\/[^\s]+|\/[^/\s][^\s]*)$/.test(u) && u.length <= 500; }
  function normalizaSistema(d, parcial) {
    var nome = String(d.nome || "").trim();
    if (!nome) throw erro("Falta o nome do app.");
    if (nome.length > 120) throw erro("Nome grande demais (máximo 120 letras).");
    var url = String(d.url || "").trim();
    if (!urlSistemaOk(url)) throw erro(MSG_URL);
    var desc = String(d.descricao || "").trim();
    if (desc.length > 280) throw erro("Descrição grande demais (máximo 280 letras).");
    var status = d.status || "ativo";
    if (STATUS_SISTEMA.indexOf(status) < 0) throw erro("Status inválido.");
    var modo = d.modo_abertura || "nova_aba";
    if (MODOS_SISTEMA.indexOf(modo) < 0) throw erro("Modo de abertura inválido.");
    var icone = d.icone || "painel";
    if (ICONES_SISTEMA.indexOf(icone) < 0) throw erro("Ícone inválido.");
    var ordem = Number.isFinite(Number(d.ordem)) ? Math.trunc(Number(d.ordem)) : 0;
    var out = { nome: nome, descricao: desc || null, url: url, modo_abertura: modo, status: status, icone: icone, ordem: ordem };
    if (!parcial || d.slug) {
      var sl = slug(d.slug || nome);
      if (!sl) throw erro("Não consegui gerar o identificador do app.");
      out.slug = sl;
    }
    return out;
  }
  function checaArquivo(arquivo) {
    var tipo = tipoDoArquivo(arquivo && arquivo.name);
    if (!tipo) throw erro("Só entram arquivos .md, .html e .pdf.");
    if (arquivo.size > LIMITE) throw erro("O arquivo passa de 20 MB. Reduz e tenta de novo.");
    if (!arquivo.size) throw erro("O arquivo está vazio.");
    return tipo;
  }

  var MODO = (function () {
    var q = new URLSearchParams(location.search);
    if (q.get("local") === "1" || C.MODO_LOCAL) return "local";
    var ok = function (v) { return v && !/COLE-AQUI/.test(v); };
    if (ok(C.SUPABASE_URL) && ok(C.SUPABASE_ANON_KEY)) return "supabase";
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return "local";
    return "desligado";
  })();

  // formato único do perfil nos dois adaptadores. `admin` continua existindo porque as telas antigas usam.
  function montaPerfil(email, b) {
    return { email: email, admin: b.tipo === "admin", tipo: b.tipo, acesso: b.acesso || "total", encerrado_em: b.encerrado_em || null, clientes: b.clientes || [] };
  }

  /* ============================================================ Supabase */
  function criaSupabase() {
    var sb = null;
    function cliente() {
      if (!sb) {
        if (!window.supabase || !window.supabase.createClient) throw erro("Faltou carregar uma parte da página. Recarrega e tenta de novo.");
        sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
          db: { schema: C.SCHEMA || "cuida" }
        });
      }
      return sb;
    }
    function traduz(e) {
      var c = String(e && (e.code || e.status) || ""), s = e && e.status, t = String(e && e.message || "");
      if (c === "42501") return MSG_PERMISSAO;
      if (c === "23505") return MSG_JA_EXISTE;
      if (s === 429 || c === "429" || /rate.?limit|after \d+ seconds/i.test(c + " " + t)) return "Muita tentativa seguida. Espera um minuto e tenta de novo.";
      if (s === 0 || /fetch|network|offline|timeout/i.test(t)) return "Sem conexão. Confere a internet e tenta de novo.";
      if (/otp|token|expired|invalid/i.test(t)) return "Código errado ou vencido. Confere os números ou pede outro.";
      return "Não deu certo. Tenta de novo.";
    }
    function ok(res) { if (res.error) throw erro(traduz(res.error)); return res.data; }
    // delete filtrado pela RLS não dá erro, só devolve 0 linhas: tratar como falta de permissão
    function apagou(linhas) { if (!linhas || !linhas.length) throw erro(MSG_PERMISSAO); }

    var perfilCache = null;
    var api = {
      modo: "supabase",
      _sb: cliente,
      async sessao() {
        var s = ok(await cliente().auth.getSession());
        if (!s || !s.session || !s.session.user || !s.session.user.email) { perfilCache = null; return null; }
        var email = s.session.user.email.toLowerCase();
        if (!perfilCache || perfilCache.email !== email) {
          // o perfil vem do banco (cuida.meu_perfil), calculado pelo e-mail do token; nunca de campo editável
          var base = null, r = await cliente().rpc("meu_perfil");
          if (!r.error && r.data && r.data.tipo) base = r.data;
          else {
            // meu_perfil indisponível (sem supabase/perfil.sql ou erro de rede): nunca presume "empresa".
            // admin só se eh_admin confirmar; se confirmar que não é, vira pessoa (a RLS segue valendo); se nem isso responder, erro.
            var a = await cliente().rpc("eh_admin");
            if (a.error) throw erro(traduz(a.error));
            base = { tipo: a.data === true ? "admin" : "pessoa", acesso: "total", encerrado_em: null, clientes: [] };
          }
          perfilCache = montaPerfil(email, base);
        }
        return perfilCache;
      },
      async entrar(email) {
        var r = await cliente().auth.signInWithOtp({
          email: email,
          options: { emailRedirectTo: location.origin + location.pathname, shouldCreateUser: true }
        });
        if (r.error) {
          var tx = String(r.error.message || "");
          if (/e-?mail/i.test(tx) && /invalid|valid/i.test(tx) && !/token|otp/i.test(tx)) throw erro(MSG_EMAIL);
          if (r.error.status >= 500) throw erro("Não consegui mandar o e-mail agora. Tenta de novo daqui a pouco.");
          throw erro(traduz(r.error));
        }
        return { direto: false };
      },
      async confirmarCodigo(email, codigo) {
        var r = await cliente().auth.verifyOtp({ email: email, token: String(codigo).replace(/\s+/g, ""), type: "email" });
        if (r.error) throw erro(traduz(r.error));
      },
      async sair() { perfilCache = null; await cliente().auth.signOut(); },
      aoMudarSessao(cb) {
        cliente().auth.onAuthStateChange(function (evento) {
          if (evento === "SIGNED_IN" || evento === "SIGNED_OUT") { perfilCache = null; setTimeout(cb, 0); }
        });
      },

      async listarClientes() { return ok(await cliente().from("clientes").select("*").order("nome")); },
      async obterCliente(id) { return ok(await cliente().from("clientes").select("*").eq("id", id).maybeSingle()); },
      async criarCliente(d) {
        var email = String(d.email || "").trim().toLowerCase();
        if (!emailOk(email)) throw erro(MSG_EMAIL);
        var c = ok(await cliente().from("clientes").insert({
          slug: slug(d.nome), nome: d.nome.trim(), contato: (d.contato || "").trim() || null, instagram: (d.instagram || "").trim() || null
        }).select().single());
        ok(await cliente().from("membros_cliente").insert({ cliente_id: c.id, email: email }));
        return c;
      },
      async listarMembros(clienteId) { return ok(await cliente().from("membros_cliente").select("email").eq("cliente_id", clienteId).order("email")); },
      async adicionarMembro(clienteId, email) {
        email = String(email || "").trim().toLowerCase();
        if (!emailOk(email)) throw erro(MSG_EMAIL);
        ok(await cliente().from("membros_cliente").insert({ cliente_id: clienteId, email: email }));
      },
      async removerMembro(clienteId, email) { apagou(ok(await cliente().from("membros_cliente").delete().eq("cliente_id", clienteId).eq("email", email).select())); },

      async listarQuestionarios(clienteId) { return ok(await cliente().from("questionarios").select("*").eq("cliente_id", clienteId).order("criado_em")); },
      async criarQuestionario(clienteId, def) {
        return ok(await cliente().from("questionarios").insert({ cliente_id: clienteId, codigo: def.codigo, titulo: def.titulo }).select().single());
      },
      async obterQuestionario(id) {
        var q = ok(await cliente().from("questionarios").select("*").eq("id", id).maybeSingle());
        if (!q) return null;
        var rs = ok(await cliente().from("respostas").select("campo,valor,atualizado_em,atualizado_por").eq("questionario_id", id));
        var mapa = {}; rs.forEach(function (r) { mapa[r.campo] = r; });
        return { q: q, respostas: mapa };
      },
      async salvarResposta(qid, campo, valor) {
        var r = ok(await cliente().from("respostas").upsert({ questionario_id: qid, campo: campo, valor: valor }, { onConflict: "questionario_id,campo" }).select("atualizado_em").single());
        return r.atualizado_em;
      },
      async definirStatus(qid, status) {
        var r = ok(await cliente().from("questionarios").update({ status: status }).eq("id", qid).select().maybeSingle());
        if (!r) throw erro(MSG_PERMISSAO);
        return r;
      },
      async excluirQuestionario(qid) { apagou(ok(await cliente().from("questionarios").delete().eq("id", qid).select())); },

      async listarApps(clienteId) { return ok(await cliente().from("apps").select("*").eq("cliente_id", clienteId).order("criado_em", { ascending: false })); },
      async obterApp(id) { return ok(await cliente().from("apps").select("*").eq("id", id).maybeSingle()); },
      async subirApp(clienteId, d) {
        var tipo = checaArquivo(d.arquivo);
        var caminho = clienteId + "/" + uuid().slice(0, 8) + "-" + nomeSeguro(d.arquivo.name, tipo);
        var up = await cliente().storage.from(C.BUCKET).upload(caminho, d.arquivo, { contentType: MIME[tipo], upsert: false });
        if (up.error) throw erro(traduz(up.error));
        var r = await cliente().from("apps").insert({
          cliente_id: clienteId, titulo: d.titulo.trim(), descricao: (d.descricao || "").trim() || null, tipo: tipo, caminho: caminho, tamanho: d.arquivo.size
        }).select().single();
        if (r.error) { await cliente().storage.from(C.BUCKET).remove([caminho]); throw erro(traduz(r.error)); }
        return r.data;
      },
      async abrirApp(a) {
        // link assinado de vida curta (C.LINK_SEGUNDOS), usado na hora; o arquivo vira Blob e o link morre.
        var s = await cliente().storage.from(C.BUCKET).createSignedUrl(a.caminho, C.LINK_SEGUNDOS || 60);
        if (s.error) throw erro(traduz(s.error));
        var resp = await fetch(s.data.signedUrl, { cache: "no-store", referrerPolicy: "no-referrer" });
        if (!resp.ok) throw erro("Não consegui abrir o arquivo.");
        var blob = new Blob([await resp.blob()], { type: MIME[a.tipo] });
        return { tipo: a.tipo, blob: blob, texto: a.tipo === "pdf" ? null : await blob.text() };
      },
      async excluirApp(a) {
        // linha primeiro: se a RLS não deixar, nada acontece; depois o arquivo
        apagou(ok(await cliente().from("apps").delete().eq("id", a.id).select()));
        var r = await cliente().storage.from(C.BUCKET).remove([a.caminho]);
        if (r.error) throw erro(traduz(r.error));
      },

      async listarSistemas(clienteId) {
        return ok(await cliente().from("sistemas").select("*").eq("cliente_id", clienteId).order("ordem").order("nome"));
      },
      async obterSistema(id) {
        return ok(await cliente().from("sistemas").select("*").eq("id", id).maybeSingle());
      },
      async criarSistema(clienteId, d) {
        var payload = normalizaSistema(d, false);
        payload.cliente_id = clienteId;
        return ok(await cliente().from("sistemas").insert(payload).select().single());
      },
      async atualizarSistema(id, d) {
        var payload = normalizaSistema(d, true);
        var r = ok(await cliente().from("sistemas").update(payload).eq("id", id).select().maybeSingle());
        if (!r) throw erro(MSG_PERMISSAO);
        return r;
      },
      async excluirSistema(id) {
        apagou(ok(await cliente().from("sistemas").delete().eq("id", id).select()));
      }
    };
    return api;
  }

  /* ============================================================ Local (localStorage) */
  function criaLocal() {
    var LK = "cuida-clientes-local-v1";
    function vazio() { return { v: 1, sessao: null, clientes: [], membros: [], questionarios: [], respostas: [], apps: [], sistemas: [] }; }
    function carrega() {
      try {
        var d = JSON.parse(localStorage.getItem(LK));
        if (d && d.v === 1) { if (!Array.isArray(d.sistemas)) d.sistemas = []; return d; }
      } catch (e) { /* começa vazio */ }
      return vazio();
    }
    function grava(d) {
      try { localStorage.setItem(LK, JSON.stringify(d)); } catch (e) { throw erro("O armazenamento do navegador está cheio."); }
    }
    function gravaArq(id, obj) {
      try { localStorage.setItem(LK + ":arq:" + id, JSON.stringify(obj)); } catch (e) { throw erro("O armazenamento do navegador está cheio. Arquivo grande demais para o modo local."); }
    }
    function leArq(id) { try { return JSON.parse(localStorage.getItem(LK + ":arq:" + id)); } catch (e) { return null; } }
    function lerComoDataUrl(arquivo) {
      return new Promise(function (res, rej) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.onerror = function () { rej(erro("Não consegui ler o arquivo.")); }; f.readAsDataURL(arquivo); });
    }

    function admins() { return (C.ADMINS_LOCAIS || []).map(function (e) { return e.toLowerCase(); }); }
    function eu(d) { return d.sessao; }
    function souAdmin(d) { return !!d.sessao && admins().indexOf(d.sessao) >= 0; }
    function souMembro(d, cid) { return !!d.sessao && d.membros.some(function (m) { return m.cliente_id === cid && m.email === d.sessao; }); }
    function veCliente(d, cid) { return souAdmin(d) || souMembro(d, cid); }
    function encerrado(d, cid) { var c = d.clientes.filter(function (x) { return x.id === cid; })[0]; return !!c && c.status === "encerrado"; }
    function exigeAdmin(d) { if (!souAdmin(d)) throw erro(MSG_PERMISSAO); }
    function exigeVer(d, cid) { if (!veCliente(d, cid)) throw erro(MSG_PERMISSAO); }
    var ouvintes = [];

    var api = {
      modo: "local",
      async sessao() {
        var d = carrega(); if (!d.sessao) return null;
        if (souAdmin(d)) return montaPerfil(d.sessao, { tipo: "admin" });
        var meus = d.clientes.filter(function (c) { return souMembro(d, c.id); });
        if (!meus.length) return montaPerfil(d.sessao, { tipo: "pessoa" });
        var ativos = meus.filter(function (c) { return c.status !== "encerrado"; });
        var fim = meus.map(function (c) { return c.encerrado_em || ""; }).sort().pop() || null;
        return montaPerfil(d.sessao, {
          tipo: "empresa", acesso: ativos.length ? "total" : "leitura", encerrado_em: ativos.length ? null : fim,
          clientes: meus.map(function (c) { return { id: c.id, slug: c.slug, nome: c.nome, status: c.status || "ativo" }; })
        });
      },
      async entrar(email) {
        email = String(email || "").trim().toLowerCase();
        if (!emailOk(email)) throw erro(MSG_EMAIL);
        var d = carrega(); d.sessao = email; grava(d);
        setTimeout(function () { ouvintes.forEach(function (f) { f(); }); }, 0);
        return { direto: true };
      },
      async confirmarCodigo() { throw erro("No modo local não há código."); },
      async sair() { var d = carrega(); d.sessao = null; grava(d); setTimeout(function () { ouvintes.forEach(function (f) { f(); }); }, 0); },
      aoMudarSessao(cb) { ouvintes.push(cb); },
      emailsDeTeste() { var d = carrega(); var s = {}; admins().forEach(function (e) { s[e] = "admin"; }); d.membros.forEach(function (m) { s[m.email] = s[m.email] || "cliente"; }); return s; },

      async listarClientes() {
        var d = carrega();
        return d.clientes.filter(function (c) { return veCliente(d, c.id); }).sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
      },
      async obterCliente(id) { var d = carrega(); if (!veCliente(d, id)) return null; return d.clientes.filter(function (c) { return c.id === id; })[0] || null; },
      async criarCliente(x) {
        var d = carrega(); exigeAdmin(d);
        var email = String(x.email || "").trim().toLowerCase();
        if (!emailOk(email)) throw erro(MSG_EMAIL);
        var s = slug(x.nome);
        if (d.clientes.some(function (c) { return c.slug === s; })) throw erro(MSG_JA_EXISTE);
        var c = { id: uuid(), slug: s, nome: x.nome.trim(), contato: (x.contato || "").trim() || null, instagram: (x.instagram || "").trim() || null, criado_em: agora() };
        d.clientes.push(c); d.membros.push({ cliente_id: c.id, email: email, criado_em: agora() }); grava(d);
        return c;
      },
      async listarMembros(cid) { var d = carrega(); exigeAdmin(d); return d.membros.filter(function (m) { return m.cliente_id === cid; }).map(function (m) { return { email: m.email }; }); },
      async adicionarMembro(cid, email) {
        var d = carrega(); exigeAdmin(d); email = String(email || "").trim().toLowerCase();
        if (!emailOk(email)) throw erro(MSG_EMAIL);
        if (d.membros.some(function (m) { return m.cliente_id === cid && m.email === email; })) throw erro(MSG_JA_EXISTE);
        d.membros.push({ cliente_id: cid, email: email, criado_em: agora() }); grava(d);
      },
      async removerMembro(cid, email) { var d = carrega(); exigeAdmin(d); d.membros = d.membros.filter(function (m) { return !(m.cliente_id === cid && m.email === email); }); grava(d); },

      async listarQuestionarios(cid) {
        var d = carrega(); exigeVer(d, cid);
        return d.questionarios.filter(function (q) { return q.cliente_id === cid; });
      },
      async criarQuestionario(cid, def) {
        var d = carrega(); exigeAdmin(d);
        if (d.questionarios.some(function (q) { return q.cliente_id === cid && q.codigo === def.codigo; })) throw erro(MSG_JA_EXISTE);
        var q = { id: uuid(), cliente_id: cid, codigo: def.codigo, titulo: def.titulo, status: "nao_iniciado", criado_em: agora(), atualizado_em: agora(), enviado_em: null };
        d.questionarios.push(q); grava(d); return q;
      },
      async obterQuestionario(id) {
        var d = carrega(); var q = d.questionarios.filter(function (z) { return z.id === id; })[0];
        if (!q || !veCliente(d, q.cliente_id)) return null;
        var mapa = {}; d.respostas.forEach(function (r) { if (r.questionario_id === id) mapa[r.campo] = { campo: r.campo, valor: r.valor, atualizado_em: r.atualizado_em, atualizado_por: r.atualizado_por }; });
        return { q: q, respostas: mapa };
      },
      async salvarResposta(qid, campo, valor) {
        var d = carrega(); var q = d.questionarios.filter(function (z) { return z.id === qid; })[0];
        if (!q || !veCliente(d, q.cliente_id)) throw erro(MSG_PERMISSAO);
        if (!souAdmin(d) && (q.status === "enviado" || encerrado(d, q.cliente_id))) throw erro(MSG_PERMISSAO);
        if (valor.length > 20000) throw erro("Texto grande demais.");
        var t = agora(), r = d.respostas.filter(function (z) { return z.questionario_id === qid && z.campo === campo; })[0];
        if (r) { r.valor = valor; r.atualizado_em = t; r.atualizado_por = eu(d); }
        else d.respostas.push({ questionario_id: qid, campo: campo, valor: valor, atualizado_em: t, atualizado_por: eu(d) });
        q.atualizado_em = t;
        if (q.status === "nao_iniciado" && valor.trim()) q.status = "em_andamento";
        grava(d); return t;
      },
      async definirStatus(qid, status) {
        var d = carrega(); var q = d.questionarios.filter(function (z) { return z.id === qid; })[0];
        if (!q || !veCliente(d, q.cliente_id) || (!souAdmin(d) && encerrado(d, q.cliente_id))) throw erro(MSG_PERMISSAO);
        if (["nao_iniciado", "em_andamento", "enviado"].indexOf(status) < 0) throw erro("Status inválido.");
        q.status = status; q.atualizado_em = agora(); q.enviado_em = status === "enviado" ? agora() : null; grava(d); return q;
      },
      async excluirQuestionario(qid) { var d = carrega(); exigeAdmin(d); d.questionarios = d.questionarios.filter(function (q) { return q.id !== qid; }); d.respostas = d.respostas.filter(function (r) { return r.questionario_id !== qid; }); grava(d); },

      async listarApps(cid) {
        var d = carrega(); exigeVer(d, cid);
        return d.apps.filter(function (a) { return a.cliente_id === cid; }).sort(function (a, b) { return a.criado_em < b.criado_em ? 1 : -1; });
      },
      async obterApp(id) {
        var d = carrega(); var a = d.apps.filter(function (x) { return x.id === id; })[0];
        return a && veCliente(d, a.cliente_id) ? a : null;
      },
      async subirApp(cid, x) {
        var d = carrega(); exigeAdmin(d);
        var tipo = checaArquivo(x.arquivo), id = uuid();
        var dados = tipo === "pdf" ? { tipo: tipo, url: await lerComoDataUrl(x.arquivo) } : { tipo: tipo, texto: await x.arquivo.text() };
        gravaArq(id, dados);
        var a = { id: id, cliente_id: cid, titulo: x.titulo.trim(), descricao: (x.descricao || "").trim() || null, tipo: tipo, caminho: cid + "/" + nomeSeguro(x.arquivo.name, tipo), tamanho: x.arquivo.size, criado_em: agora() };
        d.apps.push(a); grava(d); return a;
      },
      async abrirApp(a) {
        var d = carrega(); exigeVer(d, a.cliente_id);
        var dados = leArq(a.id); if (!dados) throw erro("Não consegui abrir o arquivo.");
        if (a.tipo === "pdf") { var b = await (await fetch(dados.url)).blob(); return { tipo: "pdf", blob: new Blob([b], { type: MIME.pdf }), texto: null }; }
        return { tipo: a.tipo, blob: new Blob([dados.texto], { type: MIME[a.tipo] }), texto: dados.texto };
      },
      async excluirApp(a) {
        var d = carrega(); exigeAdmin(d);
        d.apps = d.apps.filter(function (x) { return x.id !== a.id; }); localStorage.removeItem(LK + ":arq:" + a.id); grava(d);
      },

      async listarSistemas(cid) {
        var d = carrega(); exigeVer(d, cid);
        return d.sistemas.filter(function (s) { return s.cliente_id === cid; }).sort(function (a, b) {
          var o = (a.ordem || 0) - (b.ordem || 0);
          return o !== 0 ? o : a.nome.localeCompare(b.nome, "pt-BR");
        });
      },
      async obterSistema(id) {
        var d = carrega(); var s = d.sistemas.filter(function (x) { return x.id === id; })[0];
        return s && veCliente(d, s.cliente_id) ? s : null;
      },
      async criarSistema(cid, x) {
        var d = carrega(); exigeAdmin(d);
        var p = normalizaSistema(x, false);
        if (d.sistemas.some(function (s) { return s.cliente_id === cid && s.slug === p.slug; })) throw erro(MSG_JA_EXISTE);
        var t = agora();
        var s = { id: uuid(), cliente_id: cid, slug: p.slug, nome: p.nome, descricao: p.descricao, url: p.url, modo_abertura: p.modo_abertura, status: p.status, icone: p.icone, ordem: p.ordem, criado_em: t, atualizado_em: t };
        d.sistemas.push(s); grava(d); return s;
      },
      async atualizarSistema(id, x) {
        var d = carrega(); exigeAdmin(d);
        var s = d.sistemas.filter(function (z) { return z.id === id; })[0];
        if (!s) throw erro(MSG_PERMISSAO);
        var p = normalizaSistema(x, true);
        if (p.slug && p.slug !== s.slug && d.sistemas.some(function (z) { return z.cliente_id === s.cliente_id && z.slug === p.slug && z.id !== id; })) throw erro(MSG_JA_EXISTE);
        s.nome = p.nome; s.descricao = p.descricao; s.url = p.url; s.modo_abertura = p.modo_abertura; s.status = p.status; s.icone = p.icone; s.ordem = p.ordem;
        if (p.slug) s.slug = p.slug;
        s.atualizado_em = agora(); grava(d); return s;
      },
      async excluirSistema(id) {
        var d = carrega(); exigeAdmin(d);
        d.sistemas = d.sistemas.filter(function (x) { return x.id !== id; }); grava(d);
      },

      // importa clientes/semente-local.json (gerado por: node tools/semear-cliente.mjs --todos --local). Não sobrescreve o que já existe.
      async importarSemente() {
        var d = carrega(); exigeAdmin(d);
        var r = await fetch("semente-local.json", { cache: "no-store" });
        if (!r.ok) throw erro("clientes/semente-local.json não encontrado. Rode: node tools/semear-cliente.mjs <slug> --local");
        var s = await r.json(), novos = 0;
        function junta(lista, chave) { (s[lista] || []).forEach(function (x) { if (!d[lista].some(function (y) { return chave(y) === chave(x); })) { d[lista].push(x); novos++; } }); }
        junta("clientes", function (x) { return x.id; });
        junta("membros", function (x) { return x.cliente_id + "|" + x.email; });
        junta("questionarios", function (x) { return x.id; });
        junta("apps", function (x) { return x.id; });
        junta("sistemas", function (x) { return x.id; });
        Object.keys(s.arquivos || {}).forEach(function (id) { if (!leArq(id)) gravaArq(id, s.arquivos[id]); });
        grava(d); return novos;
      },
      async limparTudo() {
        Object.keys(localStorage).filter(function (k) { return k.indexOf(LK) === 0; }).forEach(function (k) { localStorage.removeItem(k); });
        setTimeout(function () { ouvintes.forEach(function (f) { f(); }); }, 0);
      }
    };
    return api;
  }

  var api = MODO === "supabase" ? criaSupabase() : MODO === "local" ? criaLocal() : { modo: "desligado" };
  api.checaArquivo = checaArquivo;
  api.limiteBytes = LIMITE;
  window.CUIDA_API = api;
})();

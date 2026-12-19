// cuida: camada de dados do Cuida Business Manager (100% admin-only).
// Mesmo contrato dual de clientes-api.js:
//   - "supabase": fala com o schema `cuida` (projetos, demandas, negocios, cobrancas, custos_fixos, config_negocio) sob RLS cuida.eh_admin().
//   - "local":    salva em localStorage (chave própria) e importa clientes/semente-business.json quando disponível.
// Nunca grava dados sensíveis no console.
(function () {
  "use strict";
  var API = window.CUIDA_API;
  if (!API) return;

  var LK = "cuida-business-local-v1";
  var PESO_HORAS = { P: 1, M: 3, G: 6 };
  var MSG_PERMISSAO = "Você não tem permissão pra isso.";

  function erro(msg) { return new Error(msg); }
  function agora() { return new Date().toISOString(); }
  function hojeIso() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join("");
    return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join("-");
  }
  function slug(s) {
    return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
  }
  function num(v, padrao) {
    var n = Number(v);
    return Number.isFinite(n) ? n : (padrao || 0);
  }
  function configPadrao() {
    return {
      id: "padrao",
      teto_horas_semana: 25,
      meta_ciclo: 150000,
      meta_sitio: 70000,
      pct_sitio: 15,
      sitio_acumulado_inicial: 0,
      studio_url: "/studio/",
      atualizado_em: agora()
    };
  }

  /* ============================================================ Validação */
  function normalizaProjeto(d) {
    var nome = String(d.nome || "").trim();
    if (!nome) throw erro("Falta o nome do projeto.");
    var sl = slug(d.slug || nome);
    if (!sl) throw erro("Não consegui gerar o identificador do projeto.");
    var notion = String(d.notion_url || "").trim();
    if (notion && !/^https:\/\//i.test(notion)) throw erro("O link do Notion precisa começar com https://.");
    return {
      slug: sl,
      cliente_id: d.cliente_id || null,
      nome: nome.slice(0, 160),
      tipo: ["cliente", "produto_proprio", "consultoria", "conteudo"].indexOf(d.tipo) >= 0 ? d.tipo : "cliente",
      status: ["ativo", "em_espera", "concluido", "pausado"].indexOf(d.status) >= 0 ? d.status : "ativo",
      fase: ["descoberta", "proposta", "execucao", "entrega", "manutencao"].indexOf(d.fase) >= 0 ? d.fase : "execucao",
      escopo_dentro: String(d.escopo_dentro || "").trim(),
      escopo_fora: String(d.escopo_fora || "").trim(),
      proximo_marco: String(d.proximo_marco || "").trim() || null,
      prazo: d.prazo || null,
      horas_semana: Math.max(0, Math.min(80, num(d.horas_semana, 0))),
      valor_contrato: Math.max(0, num(d.valor_contrato, 0)),
      modelo_cobranca: ["fechado", "recorrente", "sessao", "produto"].indexOf(d.modelo_cobranca) >= 0 ? d.modelo_cobranca : "fechado",
      vault_pasta: String(d.vault_pasta || "").trim() || null,
      studio_slug: String(d.studio_slug || "").trim() || null,
      notion_url: notion || null,
      notas: String(d.notas || "").trim()
    };
  }

  function normalizaDemanda(d) {
    var titulo = String(d.titulo || "").trim();
    if (!titulo) throw erro("Falta o título da demanda.");
    var sl = slug(d.slug || titulo);
    if (!sl) throw erro("Não consegui gerar o identificador da demanda.");
    return {
      slug: sl,
      titulo: titulo.slice(0, 300),
      projeto: String(d.projeto || "").trim() || null,
      projeto_id: d.projeto_id || null,
      cliente_id: d.cliente_id || null,
      status: ["nova", "em_andamento", "aguardando_mozi", "pausada", "feita", "backlog"].indexOf(d.status) >= 0 ? d.status : "nova",
      prioridade: ["alta", "media", "baixa"].indexOf(d.prioridade) >= 0 ? d.prioridade : "media",
      situacao: String(d.situacao || "").trim() || null,
      origem: String(d.origem || "").trim() || null,
      aberto_em: d.aberto_em || hojeIso(),
      prazo: d.prazo || null,
      na_semana: !!d.na_semana,
      peso: ["P", "M", "G"].indexOf(d.peso) >= 0 ? d.peso : "M",
      corpo_md: String(d.corpo_md || ""),
      arquivo: String(d.arquivo || "").trim() || null
    };
  }

  function normalizaNegocio(d) {
    var nome = String(d.nome || "").trim();
    if (!nome) throw erro("Falta o nome do lead ou oportunidade.");
    return {
      cliente_id: d.cliente_id || null,
      nome: nome.slice(0, 160),
      contato: String(d.contato || "").trim() || null,
      embalagem: ["criando_em_paz", "consultoria", "sistema", "conteudo", "kits", "outro"].indexOf(d.embalagem) >= 0 ? d.embalagem : "consultoria",
      etapa: ["conversa", "diagnostico", "proposta", "contrato", "fechado", "pausado", "perdido"].indexOf(d.etapa) >= 0 ? d.etapa : "conversa",
      valor_setup: Math.max(0, num(d.valor_setup, 0)),
      valor_mensal: Math.max(0, num(d.valor_mensal, 0)),
      status_contrato: ["sem_contrato", "rascunho", "enviado", "assinado"].indexOf(d.status_contrato) >= 0 ? d.status_contrato : "sem_contrato",
      proximo_passo: String(d.proximo_passo || "").trim() || null,
      followup_em: d.followup_em || null,
      notas: String(d.notas || "").trim()
    };
  }

  function normalizaCobranca(d) {
    var desc = String(d.descricao || "").trim();
    if (!desc) throw erro("Falta a descrição da cobrança.");
    if (!d.vencimento) throw erro("Falta a data de vencimento.");
    var st = ["a_vencer", "atrasado", "pago", "cancelado"].indexOf(d.status) >= 0 ? d.status : "a_vencer";
    return {
      cliente_id: d.cliente_id || null,
      projeto_id: d.projeto_id || null,
      negocio_id: d.negocio_id || null,
      cliente_nome: String(d.cliente_nome || "").trim() || null,
      descricao: desc.slice(0, 200),
      tipo: ["setup", "recorrente", "avulso", "kit"].indexOf(d.tipo) >= 0 ? d.tipo : "avulso",
      forma: ["pix", "boleto", "cartao", "asaas", "transferencia"].indexOf(d.forma) >= 0 ? d.forma : "pix",
      valor: Math.max(0, num(d.valor, 0)),
      vencimento: d.vencimento,
      pago_em: st === "pago" ? (d.pago_em || hojeIso()) : (d.pago_em || null),
      status: st,
      externo_id: String(d.externo_id || "").trim() || null,
      notas: String(d.notas || "").trim()
    };
  }

  function normalizaCusto(d) {
    var nome = String(d.nome || "").trim();
    if (!nome) throw erro("Falta o nome do custo.");
    return {
      nome: nome.slice(0, 140),
      categoria: ["ferramentas", "ia", "infra", "contabilidade", "imposto", "equipe", "outro"].indexOf(d.categoria) >= 0 ? d.categoria : "ferramentas",
      valor_mensal: Math.max(0, num(d.valor_mensal, 0)),
      recorrente: d.recorrente !== false,
      mes_ref: d.recorrente === false ? (d.mes_ref || hojeIso().slice(0, 7)) : null,
      ativo: d.ativo !== false
    };
  }

  function normalizaConfig(d) {
    return {
      id: "padrao",
      teto_horas_semana: Math.max(1, Math.min(80, num(d.teto_horas_semana, 25))),
      meta_ciclo: Math.max(0, num(d.meta_ciclo, 150000)),
      meta_sitio: Math.max(0, num(d.meta_sitio, 70000)),
      pct_sitio: Math.max(0, Math.min(100, num(d.pct_sitio, 15))),
      sitio_acumulado_inicial: Math.max(0, num(d.sitio_acumulado_inicial, 0)),
      studio_url: String(d.studio_url || "/studio/").trim() || "/studio/"
    };
  }

  /* ============================================================ Supabase */
  function criaSupabase() {
    function sb() {
      if (!API._sb) throw erro("Adaptador Supabase não inicializado.");
      return API._sb();
    }
    function ok(res) {
      if (res.error) {
        var c = String(res.error.code || "");
        if (c === "42501") throw erro(MSG_PERMISSAO);
        if (c === "23505") throw erro("Já existe um registro com esse identificador.");
        if (c === "42P01" || /does not exist|schema/i.test(String(res.error.message || ""))) {
          throw erro("Falta rodar supabase/business.sql no SQL Editor do Supabase.");
        }
        throw erro(res.error.message || "Não deu certo no servidor.");
      }
      return res.data;
    }

    return {
      modo: "supabase",
      async carregarTudo() {
        var c = sb();
        var [clientes, projetos, demandas, negocios, cobrancas, custos, cfg] = await Promise.all([
          API.listarClientes(),
          c.from("projetos").select("*").order("nome").then(ok),
          c.from("demandas").select("*").order("atualizado_em", { ascending: false }).then(ok),
          c.from("negocios").select("*").order("atualizado_em", { ascending: false }).then(ok),
          c.from("cobrancas").select("*").order("vencimento", { ascending: true }).then(ok),
          c.from("custos_fixos").select("*").order("nome").then(ok),
          c.from("config_negocio").select("*").eq("id", "padrao").maybeSingle().then(ok)
        ]);
        return {
          clientes: clientes || [],
          projetos: projetos || [],
          demandas: demandas || [],
          negocios: negocios || [],
          cobrancas: cobrancas || [],
          custos: custos || [],
          config: cfg || configPadrao()
        };
      },
      async salvarProjeto(d) {
        var p = normalizaProjeto(d);
        if (d.id) return ok(await sb().from("projetos").update(p).eq("id", d.id).select().single());
        return ok(await sb().from("projetos").insert(p).select().single());
      },
      async excluirProjeto(id) {
        ok(await sb().from("projetos").delete().eq("id", id));
      },
      async salvarDemanda(d) {
        var p = normalizaDemanda(d);
        if (d.id) return ok(await sb().from("demandas").update(p).eq("id", d.id).select().single());
        return ok(await sb().from("demandas").insert(p).select().single());
      },
      async atualizarDemandaParcial(id, patch) {
        return ok(await sb().from("demandas").update(patch).eq("id", id).select().single());
      },
      async excluirDemanda(id) {
        ok(await sb().from("demandas").delete().eq("id", id));
      },
      async salvarNegocio(d) {
        var p = normalizaNegocio(d);
        if (d.id) return ok(await sb().from("negocios").update(p).eq("id", d.id).select().single());
        return ok(await sb().from("negocios").insert(p).select().single());
      },
      async excluirNegocio(id) {
        ok(await sb().from("negocios").delete().eq("id", id));
      },
      async salvarCobranca(d) {
        var p = normalizaCobranca(d);
        if (d.id) return ok(await sb().from("cobrancas").update(p).eq("id", d.id).select().single());
        return ok(await sb().from("cobrancas").insert(p).select().single());
      },
      async atualizarCobrancaParcial(id, patch) {
        return ok(await sb().from("cobrancas").update(patch).eq("id", id).select().single());
      },
      async excluirCobranca(id) {
        ok(await sb().from("cobrancas").delete().eq("id", id));
      },
      async salvarCusto(d) {
        var p = normalizaCusto(d);
        if (d.id) return ok(await sb().from("custos_fixos").update(p).eq("id", d.id).select().single());
        return ok(await sb().from("custos_fixos").insert(p).select().single());
      },
      async excluirCusto(id) {
        ok(await sb().from("custos_fixos").delete().eq("id", id));
      },
      async salvarConfig(d) {
        var p = normalizaConfig(d);
        return ok(await sb().from("config_negocio").upsert(p, { onConflict: "id" }).select().single());
      }
    };
  }

  /* ============================================================ Local */
  function criaLocal() {
    function vazio() {
      return {
        v: 1,
        semeado: false,
        projetos: [],
        demandas: [],
        negocios: [],
        cobrancas: [],
        custos: [],
        config: configPadrao()
      };
    }
    function carrega() {
      try {
        var d = JSON.parse(localStorage.getItem(LK));
        if (d && d.v === 1) {
          d.projetos = Array.isArray(d.projetos) ? d.projetos : [];
          d.demandas = Array.isArray(d.demandas) ? d.demandas : [];
          d.negocios = Array.isArray(d.negocios) ? d.negocios : [];
          d.cobrancas = Array.isArray(d.cobrancas) ? d.cobrancas : [];
          d.custos = Array.isArray(d.custos) ? d.custos : [];
          d.config = Object.assign(configPadrao(), d.config || {});
          if (d.config.studio_url === "http://127.0.0.1:4330") d.config.studio_url = "/studio/";
          return d;
        }
      } catch (e) { /* começa vazio */ }
      return vazio();
    }
    function grava(d) {
      try { localStorage.setItem(LK, JSON.stringify(d)); }
      catch (e) { throw erro("Armazenamento local cheio."); }
    }
    async function exigeAdmin() {
      var s = await API.sessao();
      if (!s || !s.admin) throw erro(MSG_PERMISSAO);
      return s;
    }

    // Demonstração neutra: só projetos da própria Cuida, nenhum dado de cliente. Usada quando a semente real não existe.
    function seedDemoNeutro(d) {
      var t = agora(), hoje = hojeIso();
      function dia(n) { var x = new Date(); x.setDate(x.getDate() + n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
      function proj(nome, tipo, fase, horas, valor, modelo, dentro, marco, prazo) {
        return { id: uuid(), slug: slug(nome), cliente_id: null, nome: nome, tipo: tipo, status: "ativo", fase: fase, escopo_dentro: dentro, escopo_fora: "", proximo_marco: marco, prazo: prazo, horas_semana: horas, valor_contrato: valor, modelo_cobranca: modelo, vault_pasta: null, studio_slug: null, atualizado_em: t, demo: true };
      }
      var ps = [
        proj("Embalo · Portal do Cliente", "produto_proprio", "execucao", 6, 0, "produto", "Portal da cliente, cockpit da Mozi e modo local.", "login novo e portal no ar", dia(10)),
        proj("Mozi · Marca & Kits", "produto_proprio", "execucao", 4, 0, "produto", "Kits da Academy, loja e página de venda.", "loja dos kits publicada", dia(14)),
        proj("Podcast Piloto · Studio", "conteudo", "descoberta", 3, 0, "fechado", "Piloto de cortes no Cuida Studio com aprovação no portal.", "primeiro lote de cortes", dia(7)),
        proj("Consultoria Criando em Paz", "consultoria", "proposta", 2, 3600, "fechado", "Diagnóstico e sistema de consistência em 4 encontros.", "fechar escopo", dia(5))
      ];
      function dem(titulo, projeto, status, prioridade, peso, semana, prazo, situacao) {
        return { id: uuid(), slug: slug(titulo), titulo: titulo, projeto: projeto, status: status, prioridade: prioridade, situacao: situacao, origem: "demonstração", aberto_em: hoje, prazo: prazo, na_semana: semana, peso: peso, corpo_md: "# " + titulo + "\n\nDemanda de demonstração do modo local.", arquivo: null, atualizado_em: t, demo: true };
      }
      var ds = [
        dem("Revisar tela de login do Embalo", "Embalo", "em_andamento", "alta", "M", true, dia(2), "falta o teste no celular"),
        dem("Decidir preço do kit de entrada", "Mozi · Marca & Kits", "aguardando_mozi", "alta", "P", true, dia(1), "duas opções na mesa"),
        dem("Separar 5 cortes do piloto", "Podcast Piloto", "nova", "media", "G", true, dia(5), "material bruto já subiu"),
        dem("Mandar proposta da consultoria", "Criando em Paz", "nova", "media", "P", false, dia(4), "escopo em rascunho")
      ];
      var ns = [
        { id: uuid(), cliente_id: null, nome: "Consultoria Criando em Paz", contato: "contato de teste", embalagem: "criando_em_paz", etapa: "proposta", valor_setup: 3600, valor_mensal: 0, status_contrato: "rascunho", proximo_passo: "mandar proposta", followup_em: dia(3), notas: "", atualizado_em: t, demo: true },
        { id: uuid(), cliente_id: null, nome: "Sistema sob medida · teste", contato: "contato de teste", embalagem: "sistema", etapa: "conversa", valor_setup: 0, valor_mensal: 0, status_contrato: "sem_contrato", proximo_passo: "marcar diagnóstico", followup_em: dia(6), notas: "", atualizado_em: t, demo: true }
      ];
      var cs = [
        { id: uuid(), cliente_id: null, projeto_id: ps[3].id, cliente_nome: "cliente de teste", descricao: "Consultoria · 1ª parcela", tipo: "setup", forma: "pix", valor: 1800, vencimento: dia(8), status: "a_vencer", notas: "", demo: true },
        { id: uuid(), cliente_id: null, projeto_id: null, cliente_nome: "cliente de teste", descricao: "Kit vendido na loja", tipo: "kit", forma: "pix", valor: 19.9, vencimento: dia(-3), status: "pago", notas: "", demo: true }
      ];
      var fs = [
        { id: uuid(), nome: "Claude", categoria: "ia", valor_mensal: 110, recorrente: true, mes_ref: null, ativo: true, demo: true },
        { id: uuid(), nome: "Vercel + domínio", categoria: "infra", valor_mensal: 25, recorrente: true, mes_ref: null, ativo: true, demo: true }
      ];
      d.projetos = d.projetos.concat(ps); d.demandas = d.demandas.concat(ds); d.negocios = d.negocios.concat(ns);
      d.cobrancas = d.cobrancas.concat(cs); d.custos = d.custos.concat(fs);
      d.semeado = true; d.demo = true;
      grava(d);
      return ps.length + ds.length + ns.length + cs.length + fs.length;
    }

    async function importarSementeInterno(forcar) {
      var d = carrega();
      if (!forcar && d.semeado && (d.projetos.length || d.demandas.length)) return 0;
      var resp = null;
      try { resp = await fetch("semente-business.json", { cache: "no-store" }); } catch (e) { resp = null; }
      // em produção a semente real não sobe (.vercelignore tira clientes/*.json): entra a demonstração neutra
      if (!resp || !resp.ok) return d.projetos.length || d.demandas.length ? 0 : seedDemoNeutro(d);
      var s = await resp.json(), novos = 0;

      // se clientes-local estiver vazio, tenta importar semente-local.json para ligar cliente_id
      var clis = await API.listarClientes();
      if (!clis.length && API.importarSemente) {
        try { await API.importarSemente(); clis = await API.listarClientes(); } catch (e) { /* opcional */ }
      }
      var cliPorSlug = {};
      clis.forEach(function (c) { cliPorSlug[c.slug] = c.id; });

      function junta(lista, chaveFn, prep) {
        (s[lista] || []).forEach(function (raw) {
          var item = prep ? prep(Object.assign({}, raw)) : Object.assign({}, raw);
          if (!d[lista].some(function (y) { return chaveFn(y) === chaveFn(item); })) {
            d[lista].push(item);
            novos++;
          }
        });
      }

      junta("projetos", function (x) { return x.slug; }, function (x) {
        if (!x.id) x.id = uuid();
        if (!x.cliente_id && x.cliente_slug && cliPorSlug[x.cliente_slug]) x.cliente_id = cliPorSlug[x.cliente_slug];
        delete x.cliente_slug;
        return x;
      });

      var projPorSlug = {};
      d.projetos.forEach(function (p) { projPorSlug[p.slug] = p.id; });

      junta("demandas", function (x) { return x.slug; }, function (x) {
        if (!x.id) x.id = uuid();
        if (!x.cliente_id && x.cliente_slug && cliPorSlug[x.cliente_slug]) x.cliente_id = cliPorSlug[x.cliente_slug];
        if (!x.projeto_id && x.projeto_slug && projPorSlug[x.projeto_slug]) x.projeto_id = projPorSlug[x.projeto_slug];
        delete x.cliente_slug;
        delete x.projeto_slug;
        return x;
      });

      junta("negocios", function (x) { return x.id || slug(x.nome); }, function (x) {
        if (!x.id) x.id = uuid();
        if (!x.cliente_id && x.cliente_slug && cliPorSlug[x.cliente_slug]) x.cliente_id = cliPorSlug[x.cliente_slug];
        delete x.cliente_slug;
        return x;
      });

      junta("cobrancas", function (x) { return x.id || (slug(x.descricao) + "|" + x.vencimento); }, function (x) {
        if (!x.id) x.id = uuid();
        if (!x.cliente_id && x.cliente_slug && cliPorSlug[x.cliente_slug]) x.cliente_id = cliPorSlug[x.cliente_slug];
        if (!x.projeto_id && x.projeto_slug && projPorSlug[x.projeto_slug]) x.projeto_id = projPorSlug[x.projeto_slug];
        delete x.cliente_slug;
        delete x.projeto_slug;
        return x;
      });

      junta("custos", function (x) { return x.id || slug(x.nome); }, function (x) {
        if (!x.id) x.id = uuid();
        return x;
      });

      if (s.config && (!d.semeado || forcar)) {
        d.config = Object.assign(configPadrao(), s.config);
      }
      d.semeado = true;
      grava(d);
      return novos;
    }

    return {
      modo: "local",
      async carregarTudo() {
        await exigeAdmin();
        try { await importarSementeInterno(false); } catch (e) { /* semente opcional */ }
        var d = carrega();
        var clientes = await API.listarClientes();
        return {
          clientes: clientes,
          projetos: d.projetos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); }),
          demandas: d.demandas.slice().sort(function (a, b) { return String(b.atualizado_em || "").localeCompare(String(a.atualizado_em || "")); }),
          negocios: d.negocios.slice().sort(function (a, b) { return String(b.atualizado_em || "").localeCompare(String(a.atualizado_em || "")); }),
          cobrancas: d.cobrancas.slice().sort(function (a, b) { return String(a.vencimento || "").localeCompare(String(b.vencimento || "")); }),
          custos: d.custos.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); }),
          config: Object.assign(configPadrao(), d.config || {})
        };
      },
      async importarSementeBusiness() {
        await exigeAdmin();
        return await importarSementeInterno(true);
      },
      async limparBusinessLocal() {
        await exigeAdmin();
        localStorage.removeItem(LK);
      },
      async salvarProjeto(x) {
        var s = await exigeAdmin(), d = carrega(), p = normalizaProjeto(x), t = agora();
        if (x.id) {
          var idx = d.projetos.findIndex(function (z) { return z.id === x.id; });
          if (idx < 0) throw erro("Projeto não encontrado.");
          if (d.projetos.some(function (z) { return z.slug === p.slug && z.id !== x.id; })) throw erro("Já existe um projeto com esse slug.");
          d.projetos[idx] = Object.assign({}, d.projetos[idx], p, { atualizado_em: t, atualizado_por: s.email });
          grava(d); return d.projetos[idx];
        }
        if (d.projetos.some(function (z) { return z.slug === p.slug; })) p.slug = p.slug + "-" + uuid().slice(0, 4);
        var novo = Object.assign({ id: uuid(), criado_em: t, atualizado_em: t, atualizado_por: s.email }, p);
        d.projetos.push(novo); grava(d); return novo;
      },
      async excluirProjeto(id) {
        await exigeAdmin(); var d = carrega();
        d.projetos = d.projetos.filter(function (z) { return z.id !== id; }); grava(d);
      },
      async salvarDemanda(x) {
        var s = await exigeAdmin(), d = carrega(), p = normalizaDemanda(x), t = agora();
        if (x.id) {
          var idx = d.demandas.findIndex(function (z) { return z.id === x.id; });
          if (idx < 0) throw erro("Demanda não encontrada.");
          d.demandas[idx] = Object.assign({}, d.demandas[idx], p, { atualizado_em: t, atualizado_por: s.email });
          grava(d); return d.demandas[idx];
        }
        if (d.demandas.some(function (z) { return z.slug === p.slug; })) p.slug = p.slug + "-" + uuid().slice(0, 4);
        var novo = Object.assign({ id: uuid(), criado_em: t, atualizado_em: t, atualizado_por: s.email }, p);
        d.demandas.push(novo); grava(d); return novo;
      },
      async atualizarDemandaParcial(id, patch) {
        var s = await exigeAdmin(), d = carrega();
        var idx = d.demandas.findIndex(function (z) { return z.id === id; });
        if (idx < 0) throw erro("Demanda não encontrada.");
        d.demandas[idx] = Object.assign({}, d.demandas[idx], patch, { atualizado_em: agora(), atualizado_por: s.email });
        grava(d); return d.demandas[idx];
      },
      async excluirDemanda(id) {
        await exigeAdmin(); var d = carrega();
        d.demandas = d.demandas.filter(function (z) { return z.id !== id; }); grava(d);
      },
      async salvarNegocio(x) {
        var s = await exigeAdmin(), d = carrega(), p = normalizaNegocio(x), t = agora();
        if (x.id) {
          var idx = d.negocios.findIndex(function (z) { return z.id === x.id; });
          if (idx < 0) throw erro("Negócio não encontrado.");
          d.negocios[idx] = Object.assign({}, d.negocios[idx], p, { atualizado_em: t, atualizado_por: s.email });
          grava(d); return d.negocios[idx];
        }
        var novo = Object.assign({ id: uuid(), criado_em: t, atualizado_em: t, atualizado_por: s.email }, p);
        d.negocios.push(novo); grava(d); return novo;
      },
      async excluirNegocio(id) {
        await exigeAdmin(); var d = carrega();
        d.negocios = d.negocios.filter(function (z) { return z.id !== id; }); grava(d);
      },
      async salvarCobranca(x) {
        var s = await exigeAdmin(), d = carrega(), p = normalizaCobranca(x), t = agora();
        if (x.id) {
          var idx = d.cobrancas.findIndex(function (z) { return z.id === x.id; });
          if (idx < 0) throw erro("Cobrança não encontrada.");
          d.cobrancas[idx] = Object.assign({}, d.cobrancas[idx], p, { atualizado_em: t, atualizado_por: s.email });
          grava(d); return d.cobrancas[idx];
        }
        var novo = Object.assign({ id: uuid(), criado_em: t, atualizado_em: t, atualizado_por: s.email }, p);
        d.cobrancas.push(novo); grava(d); return novo;
      },
      async atualizarCobrancaParcial(id, patch) {
        var s = await exigeAdmin(), d = carrega();
        var idx = d.cobrancas.findIndex(function (z) { return z.id === id; });
        if (idx < 0) throw erro("Cobrança não encontrada.");
        d.cobrancas[idx] = Object.assign({}, d.cobrancas[idx], patch, { atualizado_em: agora(), atualizado_por: s.email });
        grava(d); return d.cobrancas[idx];
      },
      async excluirCobranca(id) {
        await exigeAdmin(); var d = carrega();
        d.cobrancas = d.cobrancas.filter(function (z) { return z.id !== id; }); grava(d);
      },
      async salvarCusto(x) {
        var s = await exigeAdmin(), d = carrega(), p = normalizaCusto(x), t = agora();
        if (x.id) {
          var idx = d.custos.findIndex(function (z) { return z.id === x.id; });
          if (idx < 0) throw erro("Custo não encontrado.");
          d.custos[idx] = Object.assign({}, d.custos[idx], p, { atualizado_em: t, atualizado_por: s.email });
          grava(d); return d.custos[idx];
        }
        var novo = Object.assign({ id: uuid(), criado_em: t, atualizado_em: t, atualizado_por: s.email }, p);
        d.custos.push(novo); grava(d); return novo;
      },
      async excluirCusto(id) {
        await exigeAdmin(); var d = carrega();
        d.custos = d.custos.filter(function (z) { return z.id !== id; }); grava(d);
      },
      async salvarConfig(x) {
        var s = await exigeAdmin(), d = carrega(), p = normalizaConfig(x);
        d.config = Object.assign({}, p, { atualizado_em: agora(), atualizado_por: s.email });
        grava(d); return d.config;
      }
    };
  }

  /* ============================================================ Utilitários de negócio */
  function statusEfetivoCobranca(c) {
    if (c.status === "pago" || c.status === "cancelado") return c.status;
    if (c.vencimento && c.vencimento < hojeIso()) return "atrasado";
    return c.status || "a_vencer";
  }

  function calcularMetricas(estado, mesRef) {
    var mes = mesRef || hojeIso().slice(0, 7);
    var cfg = Object.assign(configPadrao(), estado.config || {});
    var hoje = hojeIso();

    // Esforço semanal (Opção A: horas fixas dos projetos ativos + peso P/M/G das demandas na semana)
    var horasProjetos = 0;
    (estado.projetos || []).forEach(function (p) {
      if (p.status === "ativo") horasProjetos += num(p.horas_semana, 0);
    });
    var horasDemandas = 0, demandasSemanaAbertas = 0;
    (estado.demandas || []).forEach(function (dm) {
      if (dm.na_semana && dm.status !== "feita" && dm.status !== "pausada") {
        horasDemandas += PESO_HORAS[dm.peso] || 3;
        demandasSemanaAbertas++;
      }
    });
    var horasTotal = Math.round((horasProjetos + horasDemandas) * 10) / 10;
    var teto = num(cfg.teto_horas_semana, 25);
    var pctCarga = teto > 0 ? Math.round((horasTotal / teto) * 100) : 0;

    // Caixa do mês + acumulado ciclo + Sítio
    var recebidoMes = 0, aReceberMes = 0, atrasadoTotal = 0, recebidoTotal = 0;
    (estado.cobrancas || []).forEach(function (cb) {
      var st = statusEfetivoCobranca(cb);
      var val = num(cb.valor, 0);
      if (st === "cancelado") return;
      if (st === "pago") {
        recebidoTotal += val;
        if (String(cb.pago_em || cb.vencimento || "").slice(0, 7) === mes) recebidoMes += val;
      } else {
        if (st === "atrasado") atrasadoTotal += val;
        if (String(cb.vencimento || "").slice(0, 7) === mes) aReceberMes += val;
      }
    });

    var custosMes = 0;
    (estado.custos || []).forEach(function (cu) {
      if (cu.ativo === false) return;
      if (cu.recorrente || cu.mes_ref === mes) custosMes += num(cu.valor_mensal, 0);
    });

    var pctSitio = num(cfg.pct_sitio, 15);
    var reservaSitioMes = Math.round(recebidoMes * (pctSitio / 100) * 100) / 100;
    var reservaSitioTotal = Math.round((num(cfg.sitio_acumulado_inicial, 0) + recebidoTotal * (pctSitio / 100)) * 100) / 100;
    var saldoMes = Math.round((recebidoMes - custosMes) * 100) / 100;

    // Bloco "Aguardando você" (máx. 3 cartões de maior prioridade real)
    var pendencias = [];
    var atrasadas = (estado.cobrancas || []).filter(function (cb) { return statusEfetivoCobranca(cb) === "atrasado"; });
    var vencendo = (estado.cobrancas || []).filter(function (cb) {
      if (statusEfetivoCobranca(cb) !== "a_vencer") return false;
      var diff = (new Date(cb.vencimento + "T12:00:00") - new Date(hoje + "T12:00:00")) / 86400000;
      return diff >= 0 && diff <= 5;
    });
    if (atrasadas.length) {
      var c0 = atrasadas[0];
      pendencias.push({
        tipo: "cobranca",
        urgencia: "acento",
        badge: atrasadas.length + (atrasadas.length > 1 ? " cobranças em atraso" : " cobrança em atraso"),
        titulo: (c0.cliente_nome || "Cliente") + " · " + c0.descricao,
        detalhe: "Venceu em " + c0.vencimento + " · R$ " + num(c0.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) + ". Gerar recado no tom Cuida.",
        acao: "mandar recado de cobrança →",
        href: "#/bm/comercial/cobrancas"
      });
    } else if (vencendo.length) {
      var v0 = vencendo[0];
      pendencias.push({
        tipo: "cobranca",
        urgencia: "aviso",
        badge: vencendo.length + " vencendo em breve",
        titulo: (v0.cliente_nome || "Cliente") + " · " + v0.descricao,
        detalhe: "Vencimento em " + v0.vencimento + " · R$ " + num(v0.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 }) + ".",
        acao: "ver cobrança →",
        href: "#/bm/comercial/cobrancas"
      });
    }

    var followups = (estado.negocios || []).filter(function (n) {
      return ["conversa", "diagnostico", "proposta", "contrato"].indexOf(n.etapa) >= 0 && (!n.followup_em || n.followup_em <= hoje);
    });
    if (followups.length) {
      var f0 = followups[0];
      pendencias.push({
        tipo: "comercial",
        urgencia: "aviso",
        badge: followups.length + (followups.length > 1 ? " follow-ups" : " follow-up"),
        titulo: f0.nome + " (" + f0.etapa + ")",
        detalhe: f0.proximo_passo || "Sem próximo passo registrado — definir retorno ou fechar.",
        acao: "abrir pipeline →",
        href: "#/bm/comercial"
      });
    }

    var aguardando = (estado.demandas || []).filter(function (dm) { return dm.status === "aguardando_mozi"; });
    if (aguardando.length) {
      var a0 = aguardando[0];
      pendencias.push({
        tipo: "demanda",
        urgencia: "padrao",
        badge: aguardando.length + " aguardando você",
        titulo: a0.titulo,
        detalhe: a0.situacao || (a0.projeto ? "Projeto: " + a0.projeto : "Decisão pendente da Mozi."),
        acao: "destravar demandas →",
        href: "#/bm/demandas"
      });
    }

    if (horasTotal > teto) {
      pendencias.unshift({
        tipo: "carga",
        urgencia: "acento",
        badge: "semana acima do teto",
        titulo: "Carga comprometida em " + horasTotal + "h (teto " + teto + "h)",
        detalhe: horasProjetos + "h de projetos ativos + " + horasDemandas + "h de demandas na semana. Tirar algo antes de começar.",
        acao: "enxugar semana →",
        href: "#/bm/demandas"
      });
    }

    return {
      mes: mes,
      horasProjetos: horasProjetos,
      horasDemandas: horasDemandas,
      horasTotal: horasTotal,
      teto: teto,
      pctCarga: pctCarga,
      demandasSemanaAbertas: demandasSemanaAbertas,
      recebidoMes: recebidoMes,
      aReceberMes: aReceberMes,
      atrasadoTotal: atrasadoTotal,
      recebidoTotal: recebidoTotal,
      custosMes: custosMes,
      saldoMes: saldoMes,
      reservaSitioMes: reservaSitioMes,
      reservaSitioTotal: reservaSitioTotal,
      pctSitio: pctSitio,
      metaCiclo: num(cfg.meta_ciclo, 150000),
      metaSitio: num(cfg.meta_sitio, 70000),
      pendencias: pendencias.slice(0, 3),
      totalPendencias: atrasadas.length + followups.length + aguardando.length
    };
  }

  /* ============================================================ Workspace do Embalo (dia a dia, só neste navegador) */
  var WS_KEY = "cuida-embalo-ws-v1";
  function wsPadrao() {
    return {
      v: 1, moodByDay: {}, selectedDay: hojeIso(), pomodoro: { seconds: 1500, streakDays: 0 }, pomoMinimizado: false,
      bigThreeIds: [], quickTasks: [], agendaItems: [],
      bigThreeDia: null, diaFechado: null, puxarMais: null, voltaEm: {}, passos: {}, pomoPorTarefa: {},
      semana: { mode: "organizada", q1: "", q2: "", q3: "", photos: [] },
      projectExtras: {}, routines: { manha: [], noite: [], semanal: [] }, habitRows: [], rotinaDias: {},
      visionPhotos: [], lifeAreas: [
        { id: "negocios", nome: "Negócios & Cuida", pct: 0, ideias: "", metas: [] },
        { id: "criatividade", nome: "Criatividade & Marca", pct: 0, ideias: "", metas: [] },
        { id: "saude", nome: "Saúde & Energia", pct: 0, ideias: "", metas: [] }
      ],
      wb: { tool: "liso", color: "#0A0A0A", size: 4, noiseDensity: 30, bgMode: "pontilhado", boards: [], activeBoardId: null },
      brainByClient: {}, scripts: [], carouselSlides: [], notes: [], nome: "", proposito: {}, atualizado_em: null
    };
  }
  function carregarWorkspace() {
    var base = wsPadrao(), salvo = null;
    try { salvo = JSON.parse(localStorage.getItem(WS_KEY) || "null"); } catch (e) { salvo = null; }
    if (!salvo || typeof salvo !== "object") return base;
    Object.keys(base).forEach(function (k) {
      if (salvo[k] === undefined || salvo[k] === null) return;
      var b = base[k];
      base[k] = b && typeof b === "object" && !Array.isArray(b) && typeof salvo[k] === "object" && !Array.isArray(salvo[k]) ? Object.assign(b, salvo[k]) : salvo[k];
    });
    return base;
  }
  // patch raso: cada chave do patch substitui a do workspace. Devolve o workspace inteiro gravado.
  function salvarWorkspace(patch) {
    var ws = carregarWorkspace();
    Object.keys(patch || {}).forEach(function (k) { if (k !== "v") ws[k] = patch[k]; });
    ws.atualizado_em = agora();
    try { localStorage.setItem(WS_KEY, JSON.stringify(ws)); }
    catch (e) { throw erro("Armazenamento local cheio. Tira algumas fotos do mural ou quadros do whiteboard."); }
    wsAgendaPush();
    return ws;
  }

  /* ---- espelho remoto do workspace (só no modo supabase; local fica idêntico) ----
     cuida.workspace: uma linha por admin. Último a gravar vence, comparando atualizado_em.
     Tabela ausente (42P01 / PGRST205 / PGRST202 / "does not exist") → para de tentar, segue só local. */
  var wsRemoto = { status: "local", puxou: false, puxando: null, timer: null, uid: null };
  function wsRemotoAtivo() { return API.modo === "supabase" && !!API._sb && wsRemoto.status !== "sem-tabela"; }
  function wsSetStatus(st) {
    wsRemoto.status = st;
    if (typeof bm !== "undefined" && bm) bm.workspaceRemoto = st;
    try { window.dispatchEvent(new CustomEvent("cuida-workspace-remoto", { detail: { status: st } })); } catch (e) {}
  }
  function wsErroTabela(err) {
    var c = String((err && err.code) || ""), m = String((err && err.message) || "");
    return c === "42P01" || c === "PGRST205" || c === "PGRST202" || c === "PGRST106" || /does not exist|could not find the table|schema cache/i.test(m);
  }
  async function wsUid(c) {
    if (wsRemoto.uid) return wsRemoto.uid;
    var r = await c.auth.getSession();
    var u = r && r.data && r.data.session && r.data.session.user;
    wsRemoto.uid = u ? u.id : null;
    return wsRemoto.uid;
  }
  function wsTrata(err) {
    if (wsErroTabela(err)) { wsSetStatus("sem-tabela"); return; }
    wsSetStatus("erro");
  }
  // puxa uma vez por carga; se o remoto for mais novo, substitui o local e avisa a tela
  function wsPuxar() {
    if (!wsRemotoAtivo() || wsRemoto.puxou) return Promise.resolve(null);
    if (wsRemoto.puxando) return wsRemoto.puxando;
    wsRemoto.puxando = (async function () {
      try {
        var c = API._sb();
        var uid = await wsUid(c);
        if (!uid) { wsSetStatus("local"); return null; }
        var r = await c.from("workspace").select("dados, atualizado_em").eq("owner", uid).maybeSingle();
        if (r.error) { wsTrata(r.error); return null; }
        wsRemoto.puxou = true;
        wsSetStatus("ok");
        var local = null;
        try { local = JSON.parse(localStorage.getItem(WS_KEY) || "null"); } catch (e) { local = null; }
        var tLocal = Date.parse((local && local.atualizado_em) || "") || 0;
        var tRemoto = r.data ? Date.parse(r.data.atualizado_em || "") || 0 : 0;
        if (r.data && r.data.dados && tRemoto > tLocal) {
          var dados = r.data.dados; dados.atualizado_em = r.data.atualizado_em;
          try { localStorage.setItem(WS_KEY, JSON.stringify(dados)); } catch (e) {}
          try { window.dispatchEvent(new CustomEvent("cuida-workspace-atualizado", { detail: { origem: "remoto" } })); } catch (e) {}
          return dados;
        }
        if (local && tLocal > tRemoto) wsAgendaPush(); // local mais novo: sobe
        return null;
      } catch (e) { wsTrata(e); return null; }
      finally { wsRemoto.puxando = null; }
    })();
    return wsRemoto.puxando;
  }
  function wsAgendaPush() {
    if (!wsRemotoAtivo()) return;
    if (wsRemoto.timer) clearTimeout(wsRemoto.timer);
    wsRemoto.timer = setTimeout(wsEmpurrar, 1500);
  }
  async function wsEmpurrar() {
    wsRemoto.timer = null;
    if (!wsRemotoAtivo()) return;
    if (!wsRemoto.puxou) { await wsPuxar(); if (!wsRemoto.puxou) return; } // nunca sobe antes de comparar com o remoto
    try {
      var c = API._sb();
      var uid = await wsUid(c);
      if (!uid) return;
      var ws = carregarWorkspace();
      var r = await c.from("workspace").upsert({ owner: uid, dados: ws, atualizado_em: ws.atualizado_em || agora() }, { onConflict: "owner" });
      if (r.error) { wsTrata(r.error); return; }
      wsSetStatus("ok");
    } catch (e) { wsTrata(e); }
  }
  // limpa ids que apontam pra projeto ou demanda que não existe mais
  function sincronizarWorkspace(estado) {
    wsPuxar();
    var ws = carregarWorkspace(), mudou = false;
    var demIds = {}, projIds = {};
    ((estado && estado.demandas) || []).forEach(function (x) { demIds[x.id] = 1; });
    ((estado && estado.projetos) || []).forEach(function (x) { projIds[x.id] = 1; });
    var big = ws.bigThreeIds.filter(function (id) { return demIds[id] || ws.quickTasks.some(function (q) { return q.id === id; }); });
    if (big.length !== ws.bigThreeIds.length) { ws.bigThreeIds = big; mudou = true; }
    Object.keys(ws.projectExtras).forEach(function (id) { if (!projIds[id]) { delete ws.projectExtras[id]; mudou = true; } });
    // grava na primeira vez também, pra chave existir desde a abertura do BM
    var existe = false;
    try { existe = localStorage.getItem(WS_KEY) !== null; } catch (e) { existe = true; }
    if (!existe && !mudou && wsRemotoAtivo()) {
      // navegador novo no modo supabase: cria a chave sem carimbo, pra não atropelar o que já está no servidor
      try { localStorage.setItem(WS_KEY, JSON.stringify(ws)); } catch (e) {}
      return ws;
    }
    return mudou || !existe ? salvarWorkspace({ bigThreeIds: ws.bigThreeIds, projectExtras: ws.projectExtras }) : ws;
  }

  function gerarRecadoCobranca(cb, clienteNome) {
    var nome = (clienteNome || cb.cliente_nome || "").split(" ")[0] || "oi";
    var valorFmt = "R$ " + num(cb.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
    var venc = cb.vencimento ? cb.vencimento.split("-").reverse().join("/") : "";
    var st = statusEfetivoCobranca(cb);
    if (st === "atrasado") {
      return "Oi, " + nome + "! Tudo bem?\n\nPassando pra alinhar a parcela de " + cb.descricao + " (" + valorFmt + "), que venceu em " + venc + ".\n\nSe já tiver feito o pagamento, me manda o comprovante por aqui pra eu dar baixa. Se precisar ajustar a data ou de um novo Pix/boleto, me fala que a gente resolve.";
    }
    return "Oi, " + nome + "! Tudo bem?\n\nLembrete rápido: a parcela de " + cb.descricao + " (" + valorFmt + ") vence em " + venc + " via " + (cb.forma || "Pix").toUpperCase() + ".\n\nQualquer coisa ou se precisar dos dados de pagamento de novo, só chamar aqui.";
  }

  function gerarRecadoFollowup(neg) {
    var nome = (neg.contato || neg.nome || "").split(" ")[0] || "oi";
    if (neg.etapa === "proposta") {
      return "Oi, " + nome + "! Tudo bem?\n\nPassando pra saber se conseguiu olhar a proposta de " + neg.nome + " e se ficou alguma dúvida sobre escopo, prazo ou formato.\n\nSe fizer sentido ajustarmos alguma parte pra caber melhor no momento, me fala por aqui.";
    }
    if (neg.etapa === "contrato") {
      return "Oi, " + nome + "! Tudo bem?\n\nSó confirmando se deu tudo certo com o contrato de " + neg.nome + " pra gente já travar a data de início.";
    }
    return "Oi, " + nome + "! Tudo bem?\n\nRetomando nossa conversa sobre " + neg.nome + ". " + (neg.proximo_passo ? "O próximo passo combinado era: " + neg.proximo_passo + ". " : "") + "Faz sentido falarmos essa semana?";
  }

  function gerarMarkdownFinanceiro(estado, mesRef) {
    var m = calcularMetricas(estado, mesRef);
    var brl = function (v) { return "R$ " + num(v).toLocaleString("pt-BR", { minimumFractionDigits: 2 }); };
    var projetosAtivos = (estado.projetos || []).filter(function (p) { return p.status === "ativo" && num(p.valor_contrato) > 0; });
    var custosAtivos = (estado.custos || []).filter(function (c) { return c.ativo !== false; });
    var linhas = [
      "---",
      "area: Financeiro",
      "tipo: visao-geral",
      "atualizado_em: " + hojeIso(),
      "origem: Cuida Business Manager",
      "---",
      "",
      "# Financeiro — Visão Geral",
      "",
      "> Saúde financeira, metas, receitas e despesas da Cuida Company. Atualizado a partir do Cuida Business Manager.",
      "",
      "---",
      "",
      "## Estado atual (" + m.mes + ")",
      "",
      "- **Recebido no mês:** " + brl(m.recebidoMes),
      "- **A receber no mês:** " + brl(m.aReceberMes),
      "- **Em atraso (total):** " + brl(m.atrasadoTotal),
      "- **Custos operacionais do mês:** " + brl(m.custosMes),
      "- **Saldo operacional do mês:** " + brl(m.saldoMes),
      "- **Capacidade semanal comprometida:** " + m.horasTotal + "h / " + m.teto + "h (" + m.pctCarga + "%)",
      "",
      "## Metas financeiras & Regra de alocação",
      "",
      "- **Meta do ciclo:** " + brl(m.recebidoTotal) + " / " + brl(m.metaCiclo) + " (" + (m.metaCiclo ? Math.round((m.recebidoTotal / m.metaCiclo) * 100) : 0) + "%)",
      "- **Reserva Entrada do Sítio:** " + brl(m.reservaSitioTotal) + " / " + brl(m.metaSitio) + " (" + (m.metaSitio ? Math.round((m.reservaSitioTotal / m.metaSitio) * 100) : 0) + "%)",
      "- **Regra de alocação ativa:** " + m.pctSitio + "% de cada recebimento vai direto para a reserva do Sítio (neste mês: " + brl(m.reservaSitioMes) + ").",
      "",
      "## Receitas ativas (Projetos & Contratos)",
      "",
      "| Fonte | Tipo | Modelo | Valor |",
      "|---|---|---|---|"
    ];
    if (!projetosAtivos.length) {
      linhas.push("| — | — | — | — |");
    } else {
      projetosAtivos.forEach(function (p) {
        linhas.push("| " + p.nome + " | " + p.tipo + " | " + p.modelo_cobranca + " | " + brl(p.valor_contrato) + " |");
      });
    }
    linhas.push("", "## Despesas fixas / operacionais", "");
    if (!custosAtivos.length) {
      linhas.push("- Nenhum custo operacional cadastrado.");
    } else {
      custosAtivos.forEach(function (c) {
        linhas.push("- **" + c.nome + "** (" + c.categoria + "): " + brl(c.valor_mensal) + (c.recorrente ? "/mês" : " (" + (c.mes_ref || "avulso") + ")"));
      });
    }
    linhas.push("", "## Referências", "", "- Cuida Business Manager (`/clientes/#/bm/caixa`)", "- Planilha pessoal diária: LIBERDADE 3.0 (separada do caixa PJ)");
    return linhas.join("\n") + "\n";
  }

  var bm = API.modo === "supabase" ? criaSupabase() : API.modo === "local" ? criaLocal() : { modo: "desligado" };
  bm.PESO_HORAS = PESO_HORAS;
  bm.hojeIso = hojeIso;
  bm.statusEfetivoCobranca = statusEfetivoCobranca;
  bm.calcularMetricas = calcularMetricas;
  bm.gerarRecadoCobranca = gerarRecadoCobranca;
  bm.gerarRecadoFollowup = gerarRecadoFollowup;
  bm.gerarMarkdownFinanceiro = gerarMarkdownFinanceiro;
  bm.carregarWorkspace = carregarWorkspace;
  bm.salvarWorkspace = salvarWorkspace;
  bm.sincronizarWorkspace = sincronizarWorkspace;
  bm.puxarWorkspaceRemoto = wsPuxar;
  bm.workspaceRemoto = wsRemoto.status; // 'ok' | 'sem-tabela' | 'local' | 'erro'
  window.CUIDA_BM_API = bm;
  window.BM = bm; // atalho para console e para os módulos da entrega 3
})();

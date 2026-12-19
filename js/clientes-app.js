// cuida: área de clientes. Telas: login, início (lista, só admin ou várias contas), painel do cliente (apps/sistemas, questionários, docs), questionário, app embutido, doc.
// Fala só com window.CUIDA_API (Supabase ou local). Não decide permissão: quem decide é a RLS do banco; aqui a tela só esconde o que não serve.
// Sem analytics e sem console.log de resposta.
(function () {
  "use strict";
  var U = window.CUIDA_UTIL, el = U.el, API = window.CUIDA_API, QDEFS = window.CUIDA_QUESTIONARIOS || {}, MD = window.CUIDA_MD, ICONES = window.CUIDA_ICONES;
  var raiz = document.getElementById("clientes-app");
  if (!raiz) return;

  var ENTRADA = "/embalo/", CASA = "/embalo/casa/";
  var perfil = null, saida = null, rodada = 0, linkComErro = false, recado = "";
  var HORA = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
  var DATA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  var DATAHORA = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  var STATUS = { nao_iniciado: "não começou", em_andamento: "em andamento", enviado: "enviado" };
  var STATUS_SISTEMA = { ativo: "ativo", em_implantacao: "em implantação", manutencao: "em manutenção", pausado: "pausado" };
  var MODOS_SISTEMA = { nova_aba: "Nova aba", mesma_aba: "Mesma aba", embutido: "Embutido aqui" };
  var PRESETS_SISTEMA = {
    embalo: { nome: "Embalo · Sistema Cuida", descricao: "Semana, projetos, conteúdo e caixa num lugar só.", url: "/embalo/", icone: "painel", modo_abertura: "nova_aba", status: "ativo" },
    ether: { nome: "Ether", descricao: "Painel de organização diária e tarefas. Pra quem já usa; quem começa agora vai de Embalo.", url: "/embalo/casa/", icone: "painel", modo_abertura: "mesma_aba", status: "ativo" },
    orbitas: { nome: "Órbitas", descricao: "Leitura e acompanhamento de mapa astral.", url: "https://orbitas.app.br", icone: "estrela", modo_abertura: "nova_aba", status: "ativo" },
    laroia: { nome: "LARÔ.IA", descricao: "Agentes de IA para arquitetura, engenharia e interiores.", url: "https://cuidacompany.com.br/plataformas/#laroia", icone: "agentes", modo_abertura: "nova_aba", status: "ativo" }
  };
  // Dois tipos de arquivo no Storage: doc do cliente (HTML) e doc interno (md e pdf, só a Cuida vê).
  var TIPOS = { html: "doc", md: "doc interno", pdf: "doc interno (PDF)" };
  function ehDocCliente(a) { return a.tipo === "html"; }
  function urlCurta(u) { return String(u || "").replace(/^https?:\/\//i, "").replace(/\/$/, ""); }

  /* ---------- peças pequenas ---------- */
  // contexto: texto só para leitor de tela, para botões repetidos em lista ("Excluir" vira "Excluir: Diagnóstico da KIRA")
  function botao(texto, extra, fn, contexto) {
    var b = el("button", { type: "button", class: "cta " + (extra || ""), text: texto });
    if (contexto) b.appendChild(el("span", { class: "sr", text: ": " + contexto }));
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function chip(s) { return el("span", { class: "status", "data-status": s, text: STATUS[s] || s }); }
  function chipSistema(s) { return el("span", { class: "status", "data-status": s, text: STATUS_SISTEMA[s] || s }); }
  // Mensagem viva: dois parágrafos sempre no DOM (status e alerta). Trocar o role de um parágrafo já pronto não é anunciado por leitor de tela; escrever texto num que já existe é.
  var contaMsg = 0;
  function msg(classe) {
    var n = ++contaMsg;
    var st = el("p", { class: "cl__msg", role: "status" }), al = el("p", { class: "cl__msg is-erro", role: "alert", id: "erro-" + n });
    var w = el("div", { class: "cl__msgs " + (classe || "") }, [st, al]);
    w.st = st; w.al = al;
    return w;
  }
  // Escreve numa mensagem. Se for erro e vier a entrada do campo, liga os dois (aria-invalid + aria-describedby) e limpa quando a pessoa volta a digitar.
  function fala(w, texto, ruim, entrada) {
    w.st.textContent = ruim ? "" : (texto || "");
    w.al.textContent = ruim ? (texto || "") : "";
    if (ruim && w.al.scrollIntoView) w.al.scrollIntoView({ block: "nearest" });
    if (entrada) {
      var base = (entrada.getAttribute("data-ajuda") || "").split(" ").filter(Boolean);
      if (ruim) {
        entrada.setAttribute("aria-invalid", "true"); entrada.setAttribute("aria-describedby", base.concat(w.al.id).join(" "));
        entrada.addEventListener("input", function limpa() { entrada.removeAttribute("aria-invalid"); entrada.setAttribute("aria-describedby", base.join(" ")); entrada.removeEventListener("input", limpa); });
      } else { entrada.removeAttribute("aria-invalid"); }
    }
  }
  function avisa(texto) { recado = texto; }
  function quando(iso) { return iso ? DATAHORA.format(new Date(iso)) : ""; }
  function email() { return el("a", { href: "mailto:", "data-mail": true, "data-mostra": true, text: "e-mail da Cuida" }); }
  function nomeArquivo(a) { return (String(a.titulo).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "arquivo") + "." + a.tipo; }
  function campo(id, rotulo, o) {
    o = o || {};
    var entrada = o.area ? el("textarea", { id: id, rows: o.linhas || 4 }) : el("input", { id: id, type: o.tipo || "text" });
    if (o.required) entrada.required = true;
    if (o.dica) entrada.placeholder = o.dica;
    if (o.autocomplete) entrada.setAttribute("autocomplete", o.autocomplete);
    if (o.accept) entrada.setAttribute("accept", o.accept);
    if (o.ajuda) { entrada.setAttribute("aria-describedby", id + "-ajuda"); entrada.setAttribute("data-ajuda", id + "-ajuda"); }
    return { caixa: el("div", { class: "campo" }, [el("label", { class: "campo__rotulo", for: id, text: rotulo }), o.ajuda ? el("p", { class: "campo__ajuda mono", id: id + "-ajuda", text: o.ajuda }) : null, entrada]), entrada: entrada };
  }
  function toqueGrosso() { return !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches); }

  // contrato encerrado: só visualização, dados travados na data do distrato (o banco também barra a escrita)
  function somenteLeitura() { return !!perfil && !perfil.admin && perfil.acesso === "leitura"; }
  function faixaEncerrado() {
    var d = perfil.encerrado_em ? String(perfil.encerrado_em).slice(0, 10).split("-").reverse().join("/") : "";
    return el("p", { class: "cl__nota cl__encerrado", role: "status", text: (d ? "Contrato encerrado em " + d + ". " : "Contrato encerrado. ") + "Você só pode visualizar os dados." });
  }
  // pessoa sem conta de cliente não tem o que fazer aqui: vai para o Ether (a "casa"). No modo local não redireciona.
  function desvia() {
    if (perfil && perfil.tipo === "pessoa" && API.modo === "supabase") { location.replace(CASA); return true; }
    return false;
  }

  function mostra(titulo, filhos, o) {
    o = o || {};
    if (window.CUIDA_BM && window.CUIDA_BM.desmontar) window.CUIDA_BM.desmontar();
    document.title = titulo + " · Área de clientes · Cuida";
    pintaTopo(o.voltar);
    var blocos = [], quadro = null;
    if (somenteLeitura() && !o.login) blocos.push(faixaEncerrado());
    if (recado) { quadro = msg("cl__recado"); blocos.push(quadro); }
    var corpo = blocos.concat(filhos);
    if (API.modo === "local") { if (o.login) corpo.push(avisoLocal()); else corpo.splice(blocos.length, 0, avisoLocal()); }
    corpo = corpo.filter(Boolean);
    if (o.login) corpo = [el("div", { class: "emb-login-wrap" }, [el("div", { class: "emb-card emb-login" }, corpo)])];
    raiz.classList.toggle("is-login", !!o.login);
    raiz.replaceChildren.apply(raiz, corpo);
    raiz.removeAttribute("aria-busy");
    if (window.CUIDA_APLICA_EMAIL) window.CUIDA_APLICA_EMAIL(raiz);
    var h = raiz.querySelector("h1");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
    // o texto entra depois do quadro já estar na página: assim o leitor de tela anuncia
    if (quadro) { var t = recado; recado = ""; setTimeout(function () { fala(quadro, t); }, 80); }
  }

  // Barra de cima do app (fora do #clientes-app, antes do <main>): marca, modo, voltar ao Embalo, conta e sair.
  // O Business Manager tem barra própria: lá ela some.
  var SIMBOLO = "../assets/img/logo/cuida-simbolo-vermelho.png";
  var topo = null;
  function pintaTopo(voltar) {
    if (!topo) {
      topo = el("header", { class: "emb-portal-top" });
      var main = document.getElementById("conteudo");
      if (main && main.parentNode) main.parentNode.insertBefore(topo, main); else document.body.insertBefore(topo, document.body.firstChild);
    }
    topo.hidden = false;
    var marca = el("a", { class: "emb-brand", href: perfil && perfil.admin ? "#/bm/inicio" : "#/" }, [
      el("img", { src: SIMBOLO, alt: "", width: "28", height: "28" }),
      el("span", { class: "emb-brand__txt" }, [el("span", { class: "emb-brand__nome", text: "EMBALO" }), el("span", { class: "emb-brand__sub", text: "Cuida Company" })])
    ]);
    var esq = el("div", { class: "emb-portal-top__esq" }, [marca, el("span", { class: "emb-badge-neutro", text: API.modo === "local" ? "LOCAL" : "SUPABASE" })]);
    var dir = [];
    if (perfil && perfil.admin && /^#\/(c|q|s|a|clientes-lista)(\/|$)/.test(location.hash)) dir.push(el("a", { class: "emb-btn emb-btn--ghost emb-btn--sm", href: "#/bm/inicio", text: "← voltar ao Embalo" }));
    else if (voltar) dir.push(el("a", { class: "emb-btn emb-btn--ghost emb-btn--sm", href: voltar.href, text: "← " + voltar.texto }));
    if (perfil) {
      dir.push(el("a", { class: "emb-btn emb-btn--ghost emb-btn--sm", href: CASA, text: "Casa" }));
      dir.push(el("span", { class: "emb-conta", title: perfil.email }, [el("span", { class: "sr", text: "entrou como " }), perfil.email]));
      var bs = el("button", { type: "button", class: "emb-btn emb-btn--sm", text: "Sair" });
      bs.addEventListener("click", sair);
      dir.push(bs);
    }
    topo.replaceChildren(esq, el("div", { class: "emb-portal-top__acoes" }, dir));
  }
  function escondeTopo() { if (topo) topo.hidden = true; }

  async function sair() {
    // grava o que ainda está na fila (questionário) antes de derrubar a sessão
    if (saida) { var s = saida; saida = null; try { await s(); } catch (e) { /* sem o que fazer */ } }
    try { await API.sair(); } catch (e) { /* sem o que fazer */ }
    // no Supabase a saída leva à entrada única; no modo local a própria troca de sessão redesenha a tela
    if (API.modo === "supabase") location.replace(ENTRADA);
  }

  function avisoLocal() {
    var m = msg();
    var caixa = el("div", { class: "cl__aviso", role: "note" }, [
      el("p", {}, [el("strong", { text: "Modo local: dados só neste navegador. " }), "O que você escreve e sobe aqui não vai pra nenhum servidor e some se você limpar o navegador. É só pra testar."]),
      m
    ]);
    if (perfil && perfil.admin) {
      var acoes = el("div", { class: "cl__aviso-acoes" }, [
        botao("Importar semente local", "cta--sem-seta cta--pequeno", async function () {
          try { var n = await API.importarSemente(); avisa(n ? "Importei " + n + " registros." : "Nada novo pra importar."); rota(); } catch (e) { fala(m, e.message, true); }
        }),
        botao("Apagar dados locais", "cta--sem-seta cta--pequeno", async function () {
          if (window.confirm("Apagar todos os dados do modo local neste navegador?")) { await API.limparTudo(); }
        })
      ]);
      caixa.insertBefore(acoes, m);
    }
    return caixa;
  }

  /* ---------- login ---------- */
  var EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var ESPERA_REENVIO = 60; // o Supabase só aceita outro envio para o mesmo e-mail depois de ~60 s

  function viewLogin() {
    var local = API.modo === "local";
    var e = campo("login-email", "Seu e-mail", { tipo: "email", required: true, autocomplete: "email", ajuda: "Usa o e-mail que você passou pra Cuida." });
    e.entrada.setAttribute("inputmode", "email"); e.entrada.setAttribute("autocapitalize", "off"); e.entrada.setAttribute("spellcheck", "false");
    var m = msg();
    var envia = el("button", { type: "submit", class: "cta cta--cheio", text: local ? "Entrar (modo local)" : "Receber link e código" });
    var form = el("form", { class: "cl__form", novalidate: true }, [e.caixa, envia, m]);
    var apoio = el("div", { class: "cl__apoio" });
    var titulo = el("h1", { class: "emb-h1 cl__titulo", text: "entra na sua conta." });
    var lead = el("p", { class: "sec__apoio", text: local ? "Modo de teste: escolhe um e-mail e entra. Nenhum link é enviado." : "Seus apps, questionários e docs da Cuida ficam aqui. Pra entrar não precisa de senha: a gente manda um link e um código pro seu e-mail." });
    var leadInicial = lead.textContent;

    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var v = e.entrada.value.trim();
      if (!v) { fala(m, "Escreve o seu e-mail.", true, e.entrada); e.entrada.focus(); return; }
      if (!EMAIL_OK.test(v)) { fala(m, "Esse e-mail não parece completo. Confere o @ e o final (.com).", true, e.entrada); e.entrada.focus(); return; }
      envia.disabled = true; fala(m, local ? "Entrando…" : "Mandando…");
      try {
        await API.entrar(v);
        if (!local) { fala(m, ""); passoCodigo(v); }
      } catch (x) { fala(m, x.message, true, e.entrada); envia.disabled = false; }
    });

    // segunda tela: o e-mail foi, a pessoa abre o link ou digita o código
    function passoCodigo(v) {
      var c = campo("login-codigo", "Código do e-mail", { required: true, autocomplete: "one-time-code", dica: "123456", ajuda: "Vem no mesmo e-mail do link. Se o link abrir em outro navegador ele não entra: usa o código." });
      c.entrada.setAttribute("inputmode", "numeric"); c.entrada.setAttribute("pattern", "[0-9 ]{6,12}");
      var m2 = msg(), ok = el("button", { type: "submit", class: "cta cta--cheio", text: "Entrar" });
      var f2 = el("form", { class: "cl__form", novalidate: true }, [c.caixa, ok, m2]);
      f2.addEventListener("submit", async function (ev) {
        ev.preventDefault();
        if (!c.entrada.value.trim()) { fala(m2, "Digita o código que veio no e-mail.", true, c.entrada); c.entrada.focus(); return; }
        ok.disabled = true; fala(m2, "Conferindo…");
        try { await API.confirmarCodigo(v, c.entrada.value); } catch (x) { fala(m2, x.message, true, c.entrada); ok.disabled = false; c.entrada.focus(); }
      });
      var mReenvio = msg();
      var reenvia = botao("Mandar de novo", "cta--sem-seta cta--pequeno", async function () {
        reenvia.disabled = true; fala(mReenvio, "Mandando de novo…");
        try { await API.entrar(v); fala(mReenvio, "Mandamos de novo. Pode levar um minuto."); esfria(reenvia); }
        catch (x) { fala(mReenvio, x.message, true); reenvia.disabled = false; }
      });
      var outro = botao("Usar outro e-mail", "cta--sem-seta cta--pequeno", function () {
        titulo.textContent = "entra na sua conta."; lead.textContent = leadInicial; document.title = "Entrar · Área de clientes · Cuida";
        form.hidden = false; if (pe) pe.hidden = false; apoio.replaceChildren(); envia.disabled = false; e.entrada.focus();
      });
      titulo.textContent = "olha seu e-mail.";
      lead.replaceChildren("Mandamos um link e um código para ", el("strong", { text: v }), ". Abre o link, ou digita o código aqui embaixo.");
      lead.id = "login-lead"; c.entrada.setAttribute("aria-describedby", "login-lead login-codigo-ajuda"); c.entrada.setAttribute("data-ajuda", "login-lead login-codigo-ajuda");
      document.title = "Confere seu e-mail · Área de clientes · Cuida";
      form.hidden = true; if (pe) pe.hidden = true;
      apoio.replaceChildren(
        f2,
        el("div", { class: "cl__acoes-linha" }, [reenvia, outro]), mReenvio,
        el("p", { class: "cl__ajuda" }, ["Não chegou? Olha o spam e a aba de promoções. Se continuar sem chegar, fala com ", email(), "."])
      );
      if (window.CUIDA_APLICA_EMAIL) window.CUIDA_APLICA_EMAIL(apoio);
      esfria(reenvia);
      c.entrada.focus();
    }

    // trava o botão de reenviar por ESPERA_REENVIO segundos, com contagem no próprio botão
    function esfria(b) {
      var s = ESPERA_REENVIO, base = "Mandar de novo";
      b.disabled = true; b.textContent = base + " (" + s + "s)";
      var t = setInterval(function () {
        s--;
        if (!b.isConnected || s <= 0) { clearInterval(t); b.disabled = false; b.textContent = base; } else b.textContent = base + " (" + s + "s)";
      }, 1000);
    }

    var cabeca = el("div", { class: "emb-login__marca" }, [
      el("img", { src: SIMBOLO, alt: "", width: "44", height: "44", class: "emb-login__simbolo" }),
      el("img", { src: "../assets/img/logo/cuida-assinatura-a-mao-preto.png", alt: "cuida company", height: "26", class: "emb-login__assinatura emb-login__assinatura--clara" }),
      el("img", { src: "../assets/img/logo/cuida-assinatura-a-mao-branco.png", alt: "", height: "26", class: "emb-login__assinatura emb-login__assinatura--escura" })
    ]);
    var filhos = [cabeca, titulo, lead], pe = null;
    if (linkComErro) filhos.push(el("p", { class: "cl__msg is-erro", role: "alert", text: "Esse link não vale mais: venceu ou já foi aberto (alguns e-mails abrem o link antes de você). Pede outro abaixo, ou usa o código que veio junto." }));
    filhos.push(form, apoio);
    if (local) {
      var tes = API.emailsDeTeste(), chaves = Object.keys(tes);
      // admin primeiro: é o sistema completo
      chaves.sort(function (a, b) { return (tes[a] === "admin" ? 0 : 1) - (tes[b] === "admin" ? 0 : 1); });
      if (chaves.length) filhos.push(el("div", { class: "emb-login__teste" }, [el("p", { class: "emb-mono-label", text: "contas de teste" }), el("ul", { class: "emb-pills" }, chaves.map(function (k) {
        var adm = tes[k] === "admin";
        var b = el("button", { type: "button", class: "emb-pill" + (adm ? " is-ativo" : "") }, [k, el("span", { class: "emb-login__papel", text: adm ? " · sistema completo (admin)" : " · cliente" })]);
        b.addEventListener("click", function () { e.entrada.value = k; form.requestSubmit(); });
        return el("li", {}, [b]);
      }))]));
    } else {
      pe = el("div", {}, [
        el("p", { class: "cl__ajuda" }, ["Só entra quem a Cuida cadastrou. Se o seu e-mail não funcionar, fala com ", email(), "."]),
        el("div", { class: "emb-login__ou", "aria-hidden": "true" }, [el("span", { text: "ou" })]),
        el("a", { class: "emb-btn emb-btn--ghost emb-btn--sm emb-login__local", href: "?local=1&auto=1#/bm/inicio", text: "abrir o Embalo em modo local (demonstração) →" })
      ]);
      filhos.push(pe);
    }
    mostra("Entrar", filhos, { login: true });
    if (!toqueGrosso()) e.entrada.focus({ preventScroll: true });
  }

  function viewDesligado() {
    mostra("Em breve", [
      el("h1", { class: "titulo-grande cl__titulo", text: "ainda não abriu." }),
      el("p", { class: "sec__apoio", text: "A área de clientes não está no ar. Se você é cliente da Cuida, fala com a gente e a gente avisa quando abrir." }),
      el("p", {}, [email()])
    ]);
  }

  function viewErro(e, voltar) {
    mostra("Não abriu", [
      el("h1", { class: "titulo-grande cl__titulo", text: "não deu pra abrir." }),
      el("p", { class: "cl__msg is-erro", role: "alert", text: (e && e.message) || "Não deu certo. Tenta de novo." }),
      el("div", { class: "cl__acoes-linha" }, [botao("Tentar de novo", "", function () { rota(); }), el("a", { class: "cta cta--sem-seta", href: "#/", text: "Ir pro início" })]),
      el("p", { class: "cl__ajuda" }, ["Se continuar, fala com ", email(), "."])
    ], { voltar: voltar });
  }

  /* ---------- início ---------- */
  async function viewInicio(r) {
    var lista = await API.listarClientes();
    if (r !== rodada) return;
    if (!perfil.admin && lista.length === 1) return viewPainel(r, lista[0].id, true);
    if (!perfil.admin && !lista.length) {
      return mostra("Sem conta", [
        el("h1", { class: "titulo-grande cl__titulo", text: "esse e-mail não tem conta." }),
        el("p", { class: "sec__apoio" }, ["Você entrou com ", el("strong", { text: perfil.email }), ", mas ele não está ligado a nenhuma conta. Pode ser que a Cuida tenha cadastrado outro e-mail seu. Escreve pra ", email(), " dizendo qual, ou entra de novo com outro."]),
        el("div", { class: "cl__acoes-linha" }, [botao("Entrar com outro e-mail", "", sair)])
      ]);
    }
    // lista em linhas compactas: nome, contato e o botão na mesma linha. Com 6 contas ou mais entra a busca.
    var linhas = lista.map(function (c) {
      var det = [c.contato, c.instagram].filter(Boolean).join(" · ");
      var li = el("li", { class: "linha" }, [
        el("h3", { class: "linha__nome", "data-grafia": "fixa", text: c.nome }),
        el("p", { class: "mono linha__det", text: det }),
        el("a", { class: "cta cta--pequeno", href: "#/c/" + c.id }, ["Abrir conta", el("span", { class: "sr", text: " de " + c.nome })])
      ]);
      return { li: li, busca: sem(c.nome + " " + det) };
    });
    var novo = perfil.admin ? formNovoCliente() : null;
    var filhos = [el("div", { class: "cl__cab" }, [el("h1", { class: "titulo-grande cl__titulo", text: perfil.admin ? "clientes" : "suas contas" }), novo ? novo.abre : null])];
    if (novo) filhos.push(novo.form);
    if (!lista.length) {
      filhos.push(el("p", { class: "sec__apoio", text: perfil.admin ? "Nenhum cliente ainda. Usa o botão “Novo cliente” pra criar o primeiro." : "Nenhuma conta por aqui." }));
    } else {
      var ul = el("ul", { class: "linhas" }, linhas.map(function (x) { return x.li; }));
      if (lista.length >= 6) {
        var b = campo("busca-cliente", "Buscar cliente", { tipo: "search", autocomplete: "off", dica: "nome, contato ou @" });
        var conta = el("p", { class: "mono cl__conta", role: "status", text: lista.length + " clientes" });
        var fb = el("form", { class: "cl__busca", role: "search", novalidate: true }, [b.caixa, conta]);
        fb.addEventListener("submit", function (ev) { ev.preventDefault(); });
        b.entrada.addEventListener("input", function () {
          var q = sem(b.entrada.value).split(/\s+/).filter(Boolean), n = 0;
          linhas.forEach(function (x) {
            var bate = q.every(function (t) { return x.busca.indexOf(t) >= 0; });
            x.li.hidden = !bate; if (bate) n++;
          });
          conta.textContent = !q.length ? lista.length + " clientes" : n ? n + " de " + lista.length + " clientes" : "Nenhum cliente com “" + b.entrada.value.trim() + "”.";
        });
        filhos.push(fb);
      }
      filhos.push(ul);
    }
    mostra("Clientes", filhos);
  }

  // minúsculas e sem acento, pra busca
  function sem(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }

  function formNovoCliente() {
    var n = campo("nc-nome", "Nome do cliente", { required: true, autocomplete: "off", dica: "KIRA, registro de marca" });
    var c = campo("nc-contato", "Pessoa de contato", { autocomplete: "off", dica: "Maria Clara Teles" });
    var i = campo("nc-insta", "Instagram", { autocomplete: "off", dica: "@kira.registrodemarca" });
    var e = campo("nc-email", "E-mail de quem vai entrar", { tipo: "email", required: true, autocomplete: "off", ajuda: "Quem entrar com esse e-mail vê esta conta, e só ela. Dá pra somar outros e-mails depois." });
    var m = msg(), ok = el("button", { type: "submit", class: "cta cta--cheio", text: "Criar cliente" });
    var form = el("form", { class: "cl__form", hidden: true, novalidate: true }, [n.caixa, c.caixa, i.caixa, e.caixa, ok, m]);
    var abre = botao("Novo cliente", "", function () {
      form.hidden = !form.hidden; abre.setAttribute("aria-expanded", String(!form.hidden)); if (!form.hidden) n.entrada.focus();
    });
    abre.setAttribute("aria-expanded", "false"); abre.setAttribute("aria-controls", "form-novo");
    form.id = "form-novo";
    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      if (!n.entrada.value.trim()) { fala(m, "Falta o nome do cliente.", true, n.entrada); n.entrada.focus(); return; }
      if (!e.entrada.value.trim()) { fala(m, "Falta o e-mail de quem vai entrar.", true, e.entrada); e.entrada.focus(); return; }
      ok.disabled = true; fala(m, "Criando…");
      try { var novo = await API.criarCliente({ nome: n.entrada.value, contato: c.entrada.value, instagram: i.entrada.value, email: e.entrada.value }); avisa("Cliente criado. Agora dá pra vincular um app, adicionar questionário ou subir um doc."); location.hash = "#/c/" + novo.id; }
      catch (x) { fala(m, x.message, true); ok.disabled = false; }
    });
    return { abre: abre, form: form };
  }

  /* ---------- painel do cliente ---------- */
  async function baixa(a, b, m) {
    var rot = b.firstChild.textContent; b.firstChild.textContent = "baixando…"; b.disabled = true;
    try {
      var res = await API.abrirApp(a), url = URL.createObjectURL(res.blob), l = el("a", { href: url, download: nomeArquivo(a) });
      document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    } catch (x) { if (m) fala(m, x.message, true); }
    b.disabled = false; b.firstChild.textContent = rot;
  }

  // Cada área da conta é uma "seção": rótulo + conteúdo. Apps (sistemas) no topo; questionários e docs coexistem abaixo.
  function secao(id, rotulo, filhos) {
    return el("section", { class: "cl__sec", "aria-labelledby": "h-" + id }, [el("h2", { class: "mono sec__rotulo", id: "h-" + id, text: rotulo })].concat(filhos));
  }

  function linkSistema(s, texto, classe) {
    if (s.modo_abertura === "embutido") {
      return el("a", { class: "cta " + classe, href: "#/s/" + s.id }, [texto, el("span", { class: "sr", text: ": " + s.nome })]);
    }
    var attrs = { class: "cta " + classe, href: s.url };
    if (s.modo_abertura === "nova_aba") { attrs.target = "_blank"; attrs.rel = "noopener noreferrer"; }
    var extraSr = s.modo_abertura === "nova_aba" ? ": " + s.nome + " (abre em nova aba)" : ": " + s.nome;
    return el("a", attrs, [texto, el("span", { class: "sr", text: extraSr })]);
  }

  function formSistema(cliId, inicial, aoCancelar) {
    var ed = !!inicial;
    var pfx = ed ? "ed-sis-" + inicial.id.slice(0, 8) + "-" : "add-sis-";
    var m = msg();

    var n = campo(pfx + "nome", "Nome do app", { required: true, autocomplete: "off", dica: "Painel de conteúdo, Ether, Órbitas…" });
    var u = campo(pfx + "url", "Endereço (URL ou rota)", { tipo: "url", required: true, autocomplete: "off", dica: "https://… ou /plataformas/", ajuda: "Começa com https:// ou uma rota interna (/caminho)." });
    var d = campo(pfx + "desc", "Descrição (opcional)", { autocomplete: "off", ajuda: "Uma linha: o que esse app resolve." });

    var selStatus = el("select", { id: pfx + "status" }, Object.keys(STATUS_SISTEMA).map(function (k) {
      return el("option", { value: k, text: STATUS_SISTEMA[k] });
    }));
    var caixaStatus = el("div", { class: "campo" }, [el("label", { class: "campo__rotulo", for: pfx + "status", text: "Status" }), selStatus]);

    var selModo = el("select", { id: pfx + "modo" }, Object.keys(MODOS_SISTEMA).map(function (k) {
      return el("option", { value: k, text: MODOS_SISTEMA[k] });
    }));
    var caixaModo = el("div", { class: "campo" }, [el("label", { class: "campo__rotulo", for: pfx + "modo", text: "Como abre" }), selModo]);

    var ord = campo(pfx + "ordem", "Ordem", { tipo: "number", autocomplete: "off", ajuda: "Menor número aparece primeiro." });
    ord.entrada.value = inicial ? String(inicial.ordem || 0) : "0";

    var iconeAtual = (inicial && inicial.icone) || "painel";
    var chavesIc = ICONES ? ICONES.chaves : ["painel"];
    var botoesIc = [];
    function marcaIcone(k) {
      iconeAtual = k;
      botoesIc.forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-icone") === k)); });
    }
    var gradeIc = el("div", { class: "cl__icones", role: "group", "aria-label": "Ícone do app" }, chavesIc.map(function (k) {
      var bt = el("button", { type: "button", class: "cl__icone-bt", "data-icone": k, "aria-pressed": String(k === iconeAtual) }, [
        ICONES ? ICONES.cria(k, 16) : null,
        el("span", { text: ICONES ? ICONES.rotulo(k) : k })
      ]);
      bt.addEventListener("click", function () { marcaIcone(k); });
      botoesIc.push(bt);
      return bt;
    }));
    var caixaIc = el("div", { class: "campo" }, [el("span", { class: "campo__rotulo", text: "Ícone" }), gradeIc]);

    if (inicial) {
      n.entrada.value = inicial.nome || "";
      u.entrada.value = inicial.url || "";
      d.entrada.value = inicial.descricao || "";
      selStatus.value = inicial.status || "ativo";
      selModo.value = inicial.modo_abertura || "nova_aba";
    }

    var caixaPreset = null;
    if (!ed) {
      var selPre = el("select", { id: pfx + "preset" }, [el("option", { value: "", text: "Sob medida (preencher à mão)" })].concat(
        Object.keys(PRESETS_SISTEMA).map(function (k) { return el("option", { value: k, text: PRESETS_SISTEMA[k].nome }); })
      ));
      selPre.addEventListener("change", function () {
        var p = PRESETS_SISTEMA[selPre.value];
        if (!p) return;
        n.entrada.value = p.nome;
        u.entrada.value = p.url;
        d.entrada.value = p.descricao;
        selStatus.value = p.status;
        selModo.value = p.modo_abertura;
        marcaIcone(p.icone);
      });
      caixaPreset = el("div", { class: "campo" }, [el("label", { class: "campo__rotulo", for: pfx + "preset", text: "Modelo pronto (opcional)" }), selPre]);
    }

    var ok = el("button", { type: "submit", class: "cta cta--cheio", text: ed ? "Salvar alterações" : "Adicionar app" });
    var acoesForm = [ok];
    if (aoCancelar) acoesForm.push(botao("Cancelar", "cta--sem-seta cta--pequeno", aoCancelar));

    var campos = [];
    if (!ed) campos.push(el("h3", { class: "campo__rotulo", text: "Vincular app (sistema)" }));
    if (caixaPreset) campos.push(caixaPreset);
    campos.push(n.caixa, u.caixa, d.caixa, el("div", { class: "cl__linha-dupla" }, [caixaStatus, caixaModo]), caixaIc, ord.caixa, el("div", { class: "cl__form-acoes" }, acoesForm), m);

    var form = el("form", { class: "cl__form" + (ed ? " sistema__editor" : ""), novalidate: true }, campos);
    form.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      if (!n.entrada.value.trim()) { fala(m, "Falta o nome do app.", true, n.entrada); n.entrada.focus(); return; }
      if (!u.entrada.value.trim()) { fala(m, "Falta o endereço do app.", true, u.entrada); u.entrada.focus(); return; }
      ok.disabled = true; fala(m, ed ? "Salvando…" : "Adicionando…");
      var payload = {
        nome: n.entrada.value,
        url: u.entrada.value,
        descricao: d.entrada.value,
        status: selStatus.value,
        modo_abertura: selModo.value,
        icone: iconeAtual,
        ordem: ord.entrada.value
      };
      try {
        if (ed) { await API.atualizarSistema(inicial.id, payload); avisa("App atualizado: " + n.entrada.value.trim() + "."); }
        else { await API.criarSistema(cliId, payload); avisa("App vinculado: " + n.entrada.value.trim() + "."); }
        rota();
      } catch (x) {
        fala(m, x.message, true, /endereço|https/i.test(x.message) ? u.entrada : n.entrada);
        ok.disabled = false;
      }
    });
    return form;
  }

  // Conteúdo & entregas do Studio dessa conta. O Studio é opcional: sem a API dele, admin ganha só o atalho.
  async function secaoConteudo(cli) {
    // só admin consulta: o boot do Studio tenta o worker local (127.0.0.1:4335) e cliente não deve disparar isso
    if (!perfil.admin) return null;
    var S = window.CUIDA_STUDIO_API, itens = [];
    if (S && typeof S.boot === "function") {
      try {
        var st = await S.boot(), chaves = [cli.id, cli.slug, sem(cli.nome).replace(/[^a-z0-9]+/g, "-")];
        itens = (st.projetos || []).filter(function (x) { return chaves.indexOf(x.cliente_id) >= 0; });
      } catch (e) { itens = []; }
    }
    var corpo = itens.length ? el("ul", { class: "cartoes" }, itens.slice(0, 6).map(function (x) {
      return el("li", { class: "cartao" }, [el("div", { class: "cartao__corpo" }, [
        el("h3", { class: "cartao__titulo", text: x.titulo || x.nome || "entrega" }),
        el("p", { class: "mono", text: [String(x.modo || "").replace(/_/g, " "), x.status, (x.pecas || []).length ? x.pecas.length + " peças" : ""].filter(Boolean).join(" · ") })
      ])]);
    })) : el("p", { class: "cl__vazio", text: "Nenhuma entrega de conteúdo ligada a esta conta ainda." });
    var filhos = [corpo];
    if (perfil.admin) filhos.push(el("div", { class: "cl__acoes-linha" }, [el("a", { class: "emb-btn emb-btn--sm", href: "#/bm/conteudo", text: "abrir no Conteúdo · Studio" })]));
    return secao("ct", "conteúdo & entregas (studio)", filhos);
  }

  async function viewPainel(r, id, semLista) {
    var dados = await Promise.all([API.obterCliente(id), API.listarSistemas(id), API.listarQuestionarios(id), API.listarApps(id)]);
    if (r !== rodada) return;
    var cli = dados[0], sistemas = dados[1], qs = dados[2], todosArqs = dados[3];
    if (!cli) throw new Error("Essa conta não existe ou você não tem acesso a ela.");
    var admin = perfil.admin, m = msg();
    // docs do cliente (HTML) coexistem com questionários; docs internos (md, pdf) só a Cuida vê.
    var docsCliente = todosArqs.filter(ehDocCliente), docsInternos = admin ? todosArqs.filter(function (a) { return !ehDocCliente(a); }) : [];
    var pendentes = qs.filter(function (q) { return q.status !== "enviado"; }).length;

    var listaS = sistemas.length ? el("ul", { class: "sistemas" }, sistemas.map(function (s) {
      var ativo = s.status === "ativo";
      var acoes = [];
      if (ativo) {
        acoes.push(linkSistema(s, "Abrir app", "cta--cheio"));
      } else if (admin) {
        acoes.push(linkSistema(s, "Abrir (preview)", "cta--sem-seta"));
      } else {
        var bBloq = el("button", { type: "button", class: "cta cta--sem-seta", disabled: true, "aria-disabled": "true", text: STATUS_SISTEMA[s.status] || s.status });
        acoes.push(bBloq);
      }

      var editorSlot = el("div", {});
      if (admin) {
        var bEd = botao("Editar", "cta--sem-seta cta--pequeno", function () {
          if (editorSlot.firstChild) { editorSlot.replaceChildren(); bEd.setAttribute("aria-expanded", "false"); return; }
          var fEd = formSistema(cli.id, s, function () { editorSlot.replaceChildren(); bEd.setAttribute("aria-expanded", "false"); bEd.focus(); });
          editorSlot.replaceChildren(fEd);
          bEd.setAttribute("aria-expanded", "true");
          var primeiro = fEd.querySelector("input"); if (primeiro) primeiro.focus();
        }, s.nome);
        bEd.setAttribute("aria-expanded", "false");
        acoes.push(bEd);
        acoes.push(botao("Excluir", "cta--sem-seta cta--pequeno", async function () {
          if (!window.confirm("Remover o app “" + s.nome + "” desta conta? O sistema em si não é apagado, só o acesso aqui.")) return;
          try { await API.excluirSistema(s.id); avisa("App removido da conta."); rota(); } catch (x) { fala(m, x.message, true); }
        }, s.nome));
      }

      var metaUrl = urlCurta(s.url) + (admin && s.modo_abertura === "embutido" ? " · embutido" : "");
      return el("li", { class: "cartao cartao--sistema", "data-bloqueado": String(!ativo) }, [
        el("div", { class: "cartao__corpo" }, [
          el("div", { class: "sistema__topo" }, [
            el("span", { class: "sistema__icone" }, [ICONES ? ICONES.cria(s.icone, 22) : null]),
            chipSistema(s.status)
          ]),
          el("h3", { class: "cartao__titulo", "data-grafia": "fixa", text: s.nome }),
          s.descricao ? el("p", { class: "cartao__desc", text: s.descricao }) : null,
          el("p", { class: "mono sistema__url", text: metaUrl })
        ]),
        el("div", { class: "cartao__acoes" }, acoes),
        admin ? editorSlot : null
      ]);
    })) : el("p", { class: "cl__vazio", text: admin ? "Nenhum app nesta conta. Vincula um lá embaixo." : "Ainda não tem nenhum app liberado aqui. Quando a Cuida ativar o seu, ele aparece nesta tela." });

    var listaQ = qs.length ? el("ul", { class: "cartoes" }, qs.map(function (q) {
      var rot = admin ? "Abrir" : (q.status === "enviado" || somenteLeitura()) ? "Ver respostas" : q.status === "em_andamento" ? "Continuar" : "Responder";
      var acoes = [el("a", { class: "cta", href: "#/q/" + q.id }, [rot, el("span", { class: "sr", text: ": " + q.titulo })])];
      if (admin) acoes.push(botao("Excluir", "cta--sem-seta cta--pequeno", async function () {
        if (!window.confirm("Excluir “" + q.titulo + "” e todas as respostas? Não tem como desfazer.")) return;
        try { await API.excluirQuestionario(q.id); avisa("Questionário excluído."); rota(); } catch (x) { fala(m, x.message, true); }
      }, q.titulo));
      var quandoTxt = q.status === "enviado" ? " · em " + quando(q.enviado_em || q.atualizado_em) : q.atualizado_em && q.status !== "nao_iniciado" ? " · atualizado " + quando(q.atualizado_em) : "";
      return el("li", { class: "cartao" }, [
        el("div", { class: "cartao__corpo" }, [el("h3", { class: "cartao__titulo", text: q.titulo }), el("p", { class: "mono" }, [chip(q.status), quandoTxt])]),
        el("div", { class: "cartao__acoes" }, acoes)
      ]);
    })) : el("p", { class: "cl__vazio", text: admin ? "Nenhum questionário nesta conta. Adiciona um lá embaixo." : "Nada pra responder por enquanto." });

    function listaDocs(itens, vazio, excluido) {
      return itens.length ? el("ul", { class: "cartoes" }, itens.map(function (a) {
        var bx = botao("Baixar", "cta--sem-seta", null, a.titulo);
        bx.addEventListener("click", function () { baixa(a, bx, m); });
        var acoes = [el("a", { class: "cta", href: "#/a/" + a.id }, ["Abrir", el("span", { class: "sr", text: ": " + a.titulo })]), bx];
        if (admin) acoes.push(botao("Excluir", "cta--sem-seta cta--pequeno", async function () {
          if (!window.confirm("Excluir “" + a.titulo + "” desta conta? O arquivo some e não tem como desfazer.")) return;
          try { await API.excluirApp(a); avisa(excluido); rota(); } catch (x) { fala(m, x.message, true); }
        }, a.titulo));
        return el("li", { class: "cartao" }, [
          el("div", { class: "cartao__corpo" }, [
            el("h3", { class: "cartao__titulo", text: a.titulo }),
            el("p", { class: "mono", text: (TIPOS[a.tipo] || a.tipo) + " · " + DATA.format(new Date(a.criado_em)) }),
            a.descricao ? el("p", { class: "cartao__desc", text: a.descricao }) : null
          ]),
          el("div", { class: "cartao__acoes" }, acoes)
        ]);
      })) : el("p", { class: "cl__vazio", text: vazio });
    }
    var listaD = listaDocs(docsCliente, admin ? "Nenhum doc nesta conta. Sobe um lá embaixo (arquivo .html)." : "Ainda não tem nenhum doc por aqui.", "Doc excluído.");
    var listaDI = admin ? listaDocs(docsInternos, "Nenhum doc interno nesta conta. Sobe um lá embaixo (arquivo .md ou .pdf).", "Doc interno excluído.") : null;

    var secoes = [secao("s", "apps", [listaS])];
    if (admin || qs.length) secoes.push(secao("q", "questionários", [listaQ]));
    if (admin || docsCliente.length) secoes.push(secao("d", "docs", [listaD]));
    if (admin) secoes.push(secao("di", "docs internos · só a Cuida vê", [listaDI]));
    if (!admin) secoes.push(secao("p", "pedidos", [el("p", { class: "cl__vazio" }, ["Quer um ajuste num app, ou uma coisa nova? Escreve pra ", email(), "."])]));

    var conteudoSec = await secaoConteudo(cli);
    if (r !== rodada) return;
    if (conteudoSec) secoes.splice(1, 0, conteudoSec);
    var filhos = [
      el("div", { class: "emb-page-head" }, [
        el("div", {}, [
          el("p", { class: "emb-mono-label", text: admin ? "portal do cliente" : "sua conta" }),
          el("h1", { class: "emb-h1 cl__titulo", "data-grafia": "fixa", text: cli.nome }),
          el("p", { class: "mono cl__meta", text: [cli.contato, cli.instagram].filter(Boolean).join(" · ") })
        ]),
        admin ? el("a", { class: "emb-btn emb-btn--sm", href: "#/bm/projetos", text: "ver no Embalo" }) : null
      ]),
      pendentes ? el("p", { class: "sec__apoio", text: pendentes === 1 ? "1 questionário esperando resposta." : pendentes + " questionários esperando resposta." }) : null,
      m
    ].concat(secoes);
    if (admin) filhos.push(await painelAdmin(cli, qs, m));
    mostra(cli.nome, filhos, { voltar: (semLista || admin) ? null : { href: "#/", texto: "suas contas" } });
  }

  async function painelAdmin(cli, qs, m) {
    // vincular app (sistema)
    var fs = formSistema(cli.id, null, null);

    // adicionar questionário do catálogo
    var usados = qs.map(function (q) { return q.codigo; });
    var livres = Object.keys(QDEFS).filter(function (k) { return usados.indexOf(k) < 0; });
    var sel = el("select", { id: "add-q" }, livres.map(function (k) { return el("option", { value: k, text: QDEFS[k].titulo + " (" + k + ")" }); }));
    var addQ = livres.length ? el("div", { class: "campo" }, [el("label", { class: "campo__rotulo", for: "add-q", text: "Questionário do catálogo" }), sel]) : el("p", { text: "Todos os questionários do catálogo já estão nesta conta." });
    var bq = livres.length ? botao("Adicionar à conta", "", async function () {
      try { await API.criarQuestionario(cli.id, QDEFS[sel.value]); avisa("Questionário adicionado."); rota(); } catch (x) { fala(m, x.message, true); }
    }) : null;

    // subir arquivo: .html vira doc do cliente, .md e .pdf viram doc interno (só a Cuida)
    var t = campo("up-titulo", "Título", { required: true, autocomplete: "off" });
    var d = campo("up-desc", "Descrição (opcional)", { autocomplete: "off", ajuda: "Uma linha: o que é e pra que serve." });
    var f = campo("up-arq", "Arquivo", { tipo: "file", required: true, accept: ".md,.markdown,.html,.htm,.pdf", ajuda: "Até 20 MB. .html vira doc e o cliente vê. .md e .pdf viram doc interno e ficam só com a Cuida." });
    f.entrada.addEventListener("change", function () {
      var a = f.entrada.files[0]; if (a && !t.entrada.value) t.entrada.value = a.name.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ");
    });
    var mu = msg(), ok = el("button", { type: "submit", class: "cta cta--cheio", text: "Subir pra conta" });
    var fu = el("form", { class: "cl__form", novalidate: true }, [el("h3", { class: "campo__rotulo", text: "Subir doc" }), t.caixa, d.caixa, f.caixa, ok, mu]);
    fu.addEventListener("submit", async function (ev) {
      ev.preventDefault();
      var arq = f.entrada.files[0];
      if (!arq) { fala(mu, "Falta escolher o arquivo.", true, f.entrada); f.entrada.focus(); return; }
      if (!t.entrada.value.trim()) { fala(mu, "Falta o título.", true, t.entrada); t.entrada.focus(); return; }
      try { API.checaArquivo(arq); } catch (x) { fala(mu, x.message, true, f.entrada); return; }
      ok.disabled = true; fala(mu, "Subindo…");
      try { var titulo = t.entrada.value.trim(); await API.subirApp(cli.id, { titulo: titulo, descricao: d.entrada.value, arquivo: arq }); avisa((/\.html?$/i.test(arq.name) ? "Doc subido: " : "Doc interno subido: ") + titulo + "."); rota(); }
      catch (x) { fala(mu, x.message, true); ok.disabled = false; }
    });

    // quem entra na conta
    var membros = await API.listarMembros(cli.id), mm = msg();
    var lm = el("ul", { class: "cl__membros" }, membros.map(function (x) {
      return el("li", {}, [el("span", { text: x.email }), membros.length > 1 ? botao("Remover", "cta--sem-seta cta--pequeno", async function () {
        if (!window.confirm("Tirar " + x.email + " desta conta? Essa pessoa deixa de ver o que está aqui.")) return;
        try { await API.removerMembro(cli.id, x.email); avisa("E-mail removido da conta."); rota(); } catch (e) { fala(mm, e.message, true); }
      }, x.email) : null]);
    }));
    var ne = campo("add-membro", "Adicionar e-mail à conta", { tipo: "email", autocomplete: "off", ajuda: "Quem entrar com esse e-mail passa a ver esta conta." });
    var fm = el("form", { class: "cl__form", novalidate: true }, [ne.caixa, el("button", { type: "submit", class: "cta", text: "Adicionar e-mail" }), mm]);
    fm.addEventListener("submit", async function (ev) {
      ev.preventDefault(); if (!ne.entrada.value.trim()) { fala(mm, "Escreve o e-mail.", true, ne.entrada); ne.entrada.focus(); return; }
      try { await API.adicionarMembro(cli.id, ne.entrada.value); avisa("E-mail adicionado à conta."); rota(); } catch (x) { fala(mm, x.message, true, ne.entrada); }
    });

    return el("section", { class: "cl__sec cl__admin", "aria-labelledby": "h-adm" }, [
      el("h2", { class: "mono sec__rotulo", id: "h-adm", text: "só a Cuida vê esta parte" }),
      el("div", { class: "cl__admin-grade" }, [
        fs,
        el("div", { class: "cl__form" }, [el("h3", { class: "campo__rotulo", text: "Adicionar questionário" }), addQ, bq]),
        fu,
        el("div", { class: "cl__form" }, [el("h3", { class: "campo__rotulo", text: "Quem entra nesta conta" }), lm, fm])
      ])
    ]);
  }

  /* ---------- questionário ---------- */
  async function viewQuestionario(r, id) {
    var dado = await API.obterQuestionario(id);
    if (r !== rodada) return;
    if (!dado) throw new Error("Não achei esse questionário, ou ele não é da sua conta.");
    var q = dado.q, def = QDEFS[q.codigo];
    if (!def) throw new Error("As perguntas desse questionário não estão no site (código " + q.codigo + "). Avisa a Cuida.");
    var cli = await API.obterCliente(q.cliente_id);
    if (r !== rodada) return;
    var admin = perfil.admin, status = q.status, leitura = somenteLeitura(), travado = !admin && (status === "enviado" || leitura);
    var pend = {}, timer = 0, voando = null, falhou = false;
    // o texto de estado é só visual (muda a cada tecla); o leitor de tela recebe só o que importa, pela "voz"
    var estadoP = el("p", { class: "cl__salvo mono" }), voz = msg("sr"), anunciarSalvo = false;
    var chipBox = el("span", { class: "cl__chip" }, [chip(status)]);

    function estado(t, ruim) { if (estadoP.textContent !== t) estadoP.textContent = t; estadoP.classList.toggle("is-erro", !!ruim); }
    function atualizaChip() { chipBox.replaceChildren(chip(status)); }
    function agenda(c, v) { pend[c] = v; falhou = false; estado("digitando…"); clearTimeout(timer); timer = setTimeout(descarrega, 800); }
    function descarrega() {
      clearTimeout(timer);
      if (voando) return voando;
      var campos = Object.keys(pend); if (!campos.length) return Promise.resolve();
      voando = (async function () {
        estado("salvando…");
        try {
          var t = null;
          for (var k = 0; k < campos.length; k++) {
            var c = campos[k], v = pend[c];
            t = await API.salvarResposta(q.id, c, v);
            if (pend[c] === v) delete pend[c];
            if (status === "nao_iniciado" && v.trim()) { status = "em_andamento"; atualizaChip(); }
          }
          estado("Salvo às " + HORA.format(new Date(t)));
          if (anunciarSalvo) { anunciarSalvo = false; fala(voz, "Salvo."); }
        } catch (x) {
          // sem permissão não adianta insistir; o resto (rede, servidor) tenta de novo sozinho
          var permanente = /permissão/.test(x.message), primeira = !falhou;
          falhou = true;
          estado("Não salvou. " + (permanente ? x.message : "Confere a conexão. Tento de novo sozinho."), true);
          if (primeira) fala(voz, "Não salvou. " + (permanente ? x.message : "Vou tentar de novo sozinho."), true);
          if (!permanente) timer = setTimeout(descarrega, 5000);
        } finally { voando = null; }
        if (Object.keys(pend).length && !falhou) return descarrega();
      })();
      return voando;
    }
    function antesDeSair(ev) { if (Object.keys(pend).length) { ev.preventDefault(); ev.returnValue = ""; } }
    function aoEsconder() { if (document.visibilityState === "hidden") descarrega(); }
    window.addEventListener("beforeunload", antesDeSair);
    document.addEventListener("visibilitychange", aoEsconder);
    window.addEventListener("pagehide", descarrega);
    saida = async function () {
      clearTimeout(timer); await descarrega();
      window.removeEventListener("beforeunload", antesDeSair); document.removeEventListener("visibilitychange", aoEsconder); window.removeEventListener("pagehide", descarrega);
    };

    var ultima = Object.keys(dado.respostas).map(function (k) { return dado.respostas[k].atualizado_em; }).sort().pop();
    estado(leitura ? "Só visualização: contrato encerrado." : travado ? "Enviado" + (q.enviado_em ? " em " + quando(q.enviado_em) : "") + ". Pra mudar alguma coisa, reabre." : ultima ? "Última gravação em " + quando(ultima) : "Salva sozinho enquanto você escreve.");

    var secoes = def.secoes.map(function (s, si) {
      var campos = s.campos.map(function (c) {
        var area = c.tipo !== "linha", id = "c-" + c.id;
        var f = campo(id, c.rotulo, { area: area, linhas: 4, dica: c.dica, autocomplete: "off" });
        f.entrada.name = c.id; f.entrada.maxLength = 20000;
        var atual = dado.respostas[c.id]; if (atual) f.entrada.value = atual.valor;
        if (travado) f.entrada.readOnly = true;
        f.entrada.addEventListener("input", function () { agenda(c.id, f.entrada.value); });
        f.entrada.addEventListener("blur", function () { anunciarSalvo = true; descarrega(); });
        return f.caixa;
      });
      return el("fieldset", { class: "cl__grupo" }, [el("legend", { class: "mono sec__rotulo", text: String(si + 1).padStart(2, "0") + " · " + s.titulo })].concat(campos));
    });

    var mAcao = msg();
    var principal;
    if (status === "enviado") {
      principal = botao(admin ? "Reabrir" : "Reabrir pra editar", "", async function () {
        try { await API.definirStatus(q.id, "em_andamento"); avisa(admin ? "Questionário reaberto." : "Reaberto. Edita o que quiser e envia de novo quando terminar."); rota(); } catch (x) { fala(mAcao, x.message, true); }
      });
    } else {
      principal = botao(admin ? "Marcar como enviado" : "Enviar pra Cuida", "cta--cheio", async function () {
        principal.disabled = true;
        try {
          await descarrega(); if (Object.keys(pend).length) throw new Error("Tem resposta que ainda não salvou. Espera um instante e tenta de novo.");
          await API.definirStatus(q.id, "enviado");
          avisa(admin ? "Marcado como enviado." : "Enviado. A Cuida já pode ver suas respostas. Se lembrar de mais alguma coisa, dá pra reabrir e editar.");
          rota();
        }
        catch (x) { fala(mAcao, x.message, true); principal.disabled = false; }
      });
    }

    if (leitura) principal.disabled = true;
    var filhos = [
      el("h1", { class: "titulo-grande cl__titulo", text: def.titulo }),
      el("p", { class: "mono cl__meta" }, [cli ? el("span", { "data-grafia": "fixa", text: cli.nome }) : "", " · ", chipBox]),
      def.intro ? el("p", { class: "sec__apoio", text: def.intro }) : null,
      admin ? el("p", { class: "cl__nota", role: "note", text: "Você está na visão da Cuida. O que você escrever aqui fica gravado na conta do cliente, com o seu e-mail como autor." }) : null,
      el("p", { class: "cl__lgpd" }, ["Só você e a Cuida veem estas respostas. Elas servem pra montar o seu diagnóstico e decidir o que entra primeiro, e mais nada. Pra ver, corrigir ou apagar, pede por ", email(), "."]),
      el("form", { class: "cl__form cl__questionario", novalidate: true, "aria-label": def.titulo }, secoes),
      el("div", { class: "cl__acoes" }, [estadoP, el("div", { class: "cl__acoes-bt" }, [principal]), mAcao, voz])
    ];
    mostra(def.titulo, filhos, { voltar: { href: "#/c/" + q.cliente_id, texto: cli ? cli.nome : "conta" } });
    // enter dentro de input de uma linha não envia nada
    raiz.querySelector(".cl__questionario").addEventListener("submit", function (ev) { ev.preventDefault(); });
  }

  /* ---------- app (sistema embutido) ---------- */
  async function viewSistema(r, id) {
    var s = await API.obterSistema(id);
    if (r !== rodada) return;
    if (!s) throw new Error("Não achei esse app, ou ele não é da sua conta.");
    var cli = await API.obterCliente(s.cliente_id);
    if (r !== rodada) return;
    var m = msg(), bloqueado = !perfil.admin && s.status !== "ativo";

    if (bloqueado) {
      return mostra(s.nome, [
        el("h1", { class: "titulo-grande cl__titulo", "data-grafia": "fixa", text: s.nome }),
        el("p", { class: "mono cl__meta" }, [chipSistema(s.status), " · ", urlCurta(s.url)]),
        s.descricao ? el("p", { class: "sec__apoio", text: s.descricao }) : null,
        el("p", { class: "cl__nota", role: "note" }, ["Esse app está ", el("strong", { text: STATUS_SISTEMA[s.status] || s.status }), " no momento. Se precisar de ajuda, fala com ", email(), "."])
      ], { voltar: { href: "#/c/" + s.cliente_id, texto: cli ? cli.nome : "conta" } });
    }

    var q = el("iframe", { class: "visor__quadro", src: s.url, title: s.nome, referrerpolicy: "no-referrer", allowfullscreen: true });
    var acoes = [el("a", { class: "cta", href: s.url, target: "_blank", rel: "noopener noreferrer", text: "Abrir em nova aba" })];
    if (document.fullscreenEnabled) {
      acoes.push(botao("Tela cheia", "cta--sem-seta", function () {
        q.requestFullscreen().catch(function () { fala(m, "Esse navegador não abriu em tela cheia.", true); });
      }));
    }
    mostra(s.nome, [
      el("h1", { class: "titulo-grande cl__titulo", "data-grafia": "fixa", text: s.nome }),
      el("p", { class: "mono cl__meta" }, [chipSistema(s.status), " · ", urlCurta(s.url)]),
      s.descricao ? el("p", { class: "sec__apoio", text: s.descricao }) : null,
      el("div", { class: "cl__acoes-linha" }, acoes),
      m,
      el("p", { class: "cl__nota", role: "note", text: "Se o app não aparecer aqui dentro, usa o botão acima pra abrir em nova aba." }),
      q
    ], { voltar: { href: "#/c/" + s.cliente_id, texto: cli ? cli.nome : "conta" } });
  }

  /* ---------- doc (arquivo no Storage) ---------- */
  async function viewApp(r, id) {
    var a = await API.obterApp(id);
    if (r !== rodada) return;
    if (!a || (!perfil.admin && !ehDocCliente(a))) throw new Error("Não achei esse doc, ou ele não é da sua conta.");
    var res = await API.abrirApp(a);
    if (r !== rodada) return;
    var cli = await API.obterCliente(a.cliente_id), url = URL.createObjectURL(res.blob), m = msg(), corpo;
    saida = async function () { URL.revokeObjectURL(url); };

    var bx = botao("Baixar", "cta--sem-seta", null);
    bx.addEventListener("click", function () { baixa(a, bx, m); });
    var acoes = [bx];

    if (a.tipo === "md") {
      corpo = el("article", { class: "visor__md", "aria-label": a.titulo }, [MD.render(res.texto)]);
    } else if (a.tipo === "html") {
      // sandbox SEM allow-same-origin: a página roda com origem opaca, sem acesso ao localStorage, cookies ou sessão desta conta
      var q = el("iframe", { class: "visor__quadro", src: url, sandbox: "allow-scripts", title: a.titulo, referrerpolicy: "no-referrer", allowfullscreen: true });
      corpo = el("div", {}, [el("p", { class: "cl__nota", role: "note", text: "Esta página abre isolada: não vê a sua conta e não guarda nada neste navegador. Se as setas ou o Esc não responderem, clica na página antes." }), q]);
      if (document.fullscreenEnabled) acoes.push(botao("Tela cheia", "cta--sem-seta", function () { q.requestFullscreen().catch(function () { fala(m, "Esse navegador não abriu em tela cheia.", true); }); }));
    } else {
      corpo = el("div", {}, [el("iframe", { class: "visor__quadro", src: url, title: a.titulo }), el("p", { class: "mono" }, [el("a", { href: url, target: "_blank", rel: "noopener", text: "Abrir o PDF em outra aba" })])]);
    }

    mostra(a.titulo, [
      el("h1", { class: "titulo-grande cl__titulo", text: a.titulo }),
      el("p", { class: "mono cl__meta", text: (TIPOS[a.tipo] || a.tipo) + " · " + DATA.format(new Date(a.criado_em)) }),
      a.descricao ? el("p", { class: "sec__apoio", text: a.descricao }) : null,
      el("div", { class: "cl__acoes-linha" }, acoes), m, corpo
    ], { voltar: { href: "#/c/" + a.cliente_id, texto: cli ? cli.nome : "conta" } });
  }

  /* ---------- rota ---------- */
  async function rota() {
    var r = ++rodada;
    raiz.setAttribute("aria-busy", "true");
    if (saida) { var s = saida; saida = null; try { await s(); } catch (e) { /* sem o que fazer */ } }
    if (r !== rodada) return;
    var p = location.hash.replace(/^#\/?/, "").split("/");
    try {
      if (!perfil) return viewLogin();
      if (p[0] === "bm") {
        if (!perfil.admin) { location.hash = "#/"; return; }
        if (window.CUIDA_BM) escondeTopo();
        if (window.CUIDA_BM) return await window.CUIDA_BM.render(raiz, { perfil: perfil, secao: p[1] || "mesa", sub: p[2] || "", sair: sair, avisa: avisa, recadoInicial: recado, limparRecado: function () { recado = ""; } });
      }
      if (p[0] === "c" && p[1]) return await viewPainel(r, p[1], false);
      if (p[0] === "s" && p[1]) return await viewSistema(r, p[1]);
      if (p[0] === "q" && p[1]) return await viewQuestionario(r, p[1]);
      if (p[0] === "a" && p[1]) return await viewApp(r, p[1]);
      if (perfil.admin && window.CUIDA_BM && p[0] !== "clientes-lista") {
        escondeTopo();
        return await window.CUIDA_BM.render(raiz, { perfil: perfil, secao: "mesa", sub: "", sair: sair, avisa: avisa, recadoInicial: recado, limparRecado: function () { recado = ""; } });
      }
      return await viewInicio(r);
    } catch (e) { if (r === rodada) viewErro(e); }
  }

  async function iniciar() {
    if (API.modo === "desligado") return viewDesligado();
    // o Supabase devolve erro de link vencido no fragmento (#error=...) ou na query
    var alvo = location.hash + "&" + location.search;
    if (/error_code=|error=access_denied|error_description=/.test(alvo)) {
      linkComErro = true; history.replaceState(null, "", location.pathname);
    }
    API.aoMudarSessao(async function () { try { perfil = await API.sessao(); } catch (e) { perfil = null; } linkComErro = false; if (desvia()) return; if (!perfil) location.hash = ""; rota(); });
    try { perfil = await API.sessao(); } catch (e) { perfil = null; }
    if (desvia()) return;
    // ?auto=1 (só no modo local): entra direto como a primeira admin de teste e tira o auto da URL,
    // assim recarregar ou sair volta ao comportamento normal.
    var q = new URLSearchParams(location.search);
    if (q.get("auto") === "1") {
      q.delete("auto");
      var resto = q.toString();
      history.replaceState(null, "", location.pathname + (resto ? "?" + resto : "") + location.hash);
      var adm = ((window.CUIDA_CLIENTES || {}).ADMINS_LOCAIS || [])[0];
      if (API.modo === "local" && !perfil && adm) {
        try { await API.entrar(adm); perfil = await API.sessao(); } catch (e) { perfil = null; }
      }
    }
    window.addEventListener("hashchange", rota);
    rota();
  }
  iniciar();
})();

// cuida: entrada única do Embalo (/embalo/). Login com Google ou código por e-mail (Supabase, mesmo projeto e mesma sessão de /clientes/ e do Ether).
// Depois de logada a pessoa é roteada pelo PERFIL que vem do banco (cuida.meu_perfil), nunca pelo cartão que ela escolheu:
//   admin -> /clientes/#/bm/inicio · empresa -> /clientes/ · pessoa -> /embalo/casa/
// O cartão escolhido só serve para avisar quem marcou "cliente" mas não está cadastrado.
(function () {
  "use strict";

  // ---- textos dos perfis: único lugar para trocar rótulo e tooltip ----
  var PERFIS = {
    pessoa: {
      rotulo: "Uso pessoal",
      dica: "Para organizar sua vida e seu trabalho: tarefas, foco, hábitos e metas. Beta grátis até 30/01/2027."
    },
    cliente: {
      rotulo: "Sou cliente da Cuida",
      dica: "Sua empresa contratou a Cuida. Acesso incluído enquanto o contrato estiver ativo: portal, projetos e entregas."
    }
  };
  var AVISO_PESSOA = "Esse e-mail ainda não está cadastrado como cliente. Você entra com o uso pessoal.";

  var ENTRADA = "/embalo/", CASA = "/embalo/casa/", PORTAL = "/clientes/", BM = "/clientes/#/bm/inicio";
  var CHAVE_ESCOLHA = "embalo-perfil-escolhido"; // só lembra o cartão marcado entre o clique e a volta do Google/link; não decide acesso
  var ESPERA_REENVIO = 60;
  var EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var C = window.CUIDA_CLIENTES || {};

  function $(id) { return document.getElementById(id); }
  var secEntrada = $("ent-entrada"), carregando = $("ent-carregando"), carregandoTxt = $("ent-carregando-txt");
  var aviso = $("ent-aviso"), avisoTxt = $("ent-aviso-txt"), avisoAcoes = $("ent-aviso-acoes");
  var formEmail = $("ent-form-email"), inEmail = $("ent-email"), msgEmail = $("ent-email-msg"), btEnviar = $("ent-enviar");
  var blocoCodigo = $("ent-codigo-bloco"), formCodigo = $("ent-form-codigo"), inCodigo = $("ent-codigo"), msgCodigo = $("ent-codigo-msg"), btConfirmar = $("ent-confirmar");
  var btGoogle = $("ent-google"), msgGeral = $("ent-geral-msg"), btReenviar = $("ent-reenviar"), btOutro = $("ent-outro"), leadCodigo = $("ent-codigo-lead");
  var sb = null, emailEnviado = "", timerReenvio = 0, timerSegue = 0;

  /* ---------- rótulos e tooltips ---------- */
  Object.keys(PERFIS).forEach(function (k) {
    document.querySelectorAll('[data-rotulo="' + k + '"]').forEach(function (n) { n.textContent = PERFIS[k].rotulo; });
    document.querySelectorAll('[data-dica-nome="' + k + '"]').forEach(function (n) { n.textContent = "O que é " + PERFIS[k].rotulo + "?"; });
    var d = $("dica-" + k); if (d) d.textContent = PERFIS[k].dica;
  });
  function fechaDicas(menos) {
    document.querySelectorAll(".ent__dica-bt").forEach(function (b) {
      if (b === menos) return;
      b.setAttribute("aria-expanded", "false"); $("dica-" + b.getAttribute("data-dica")).hidden = true;
    });
  }
  document.querySelectorAll(".ent__dica-bt").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = $("dica-" + b.getAttribute("data-dica")), abre = d.hidden;
      fechaDicas(b); d.hidden = !abre; b.setAttribute("aria-expanded", String(abre));
    });
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape") return;
    var aberto = document.querySelector('.ent__dica-bt[aria-expanded="true"]');
    if (aberto) { fechaDicas(null); aberto.focus(); }
  });

  function escolhido() { var r = document.querySelector('input[name="perfil"]:checked'); return r ? r.value : "pessoa"; }
  function lembraEscolha() { try { localStorage.setItem(CHAVE_ESCOLHA, escolhido()); } catch (e) { /* sem armazenamento: segue sem lembrar */ } }
  function escolhaLembrada() { try { return localStorage.getItem(CHAVE_ESCOLHA) || ""; } catch (e) { return ""; } }
  (function () { var l = escolhaLembrada(); if (PERFIS[l]) $("perfil-" + l).checked = true; })();

  /* ---------- estados da tela ---------- */
  function tela(qual, texto) {
    carregando.hidden = qual !== "carregando"; secEntrada.hidden = qual !== "entrada"; aviso.hidden = qual !== "aviso";
    if (qual === "carregando") carregandoTxt.textContent = texto || "abrindo…";
  }
  function mostraAviso(texto, botoes) {
    avisoTxt.textContent = texto; avisoAcoes.replaceChildren();
    (botoes || []).forEach(function (b) { avisoAcoes.appendChild(b); });
    tela("aviso");
  }
  function botao(texto, classe, fn) {
    var b = document.createElement("button"); b.type = "button"; b.className = classe; b.textContent = texto; b.addEventListener("click", fn); return b;
  }
  function fala(no, texto, input) {
    no.textContent = texto || "";
    if (input) { if (texto) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); }
  }
  function travaTudo(sim) { [btGoogle, btEnviar, btConfirmar].forEach(function (b) { b.disabled = sim; }); }

  /* ---------- Supabase ---------- */
  function cliente() {
    if (sb) return sb;
    if (!window.supabase || !window.supabase.createClient) throw new Error("Faltou carregar uma parte da página. Recarrega e tenta de novo.");
    // mesma config de js/clientes-config.js / clientes-api.js: mesmo projeto, mesma chave de sessão (sb-<ref>-auth-token), PKCE
    sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "pkce" },
      db: { schema: C.SCHEMA || "cuida" }
    });
    return sb;
  }
  function configurado() {
    var ok = function (v) { return v && !/COLE-AQUI/.test(v); };
    return ok(C.SUPABASE_URL) && ok(C.SUPABASE_ANON_KEY);
  }
  function traduz(e) {
    var c = String((e && (e.code || e.status)) || ""), s = e && e.status, t = String((e && e.message) || "");
    if (s === 429 || c === "429" || /rate.?limit|after \d+ seconds/i.test(c + " " + t)) return "Muita tentativa seguida. Espera um minuto e tenta de novo.";
    if (s === 0 || /fetch|network|offline|timeout/i.test(t)) return "Sem conexão. Confere a internet e tenta de novo.";
    if (/otp|token|expired|invalid/i.test(t) && !/e-?mail/i.test(t)) return "Código errado ou vencido. Confere os números ou pede outro.";
    if (/e-?mail/i.test(t) && /invalid|valid/i.test(t)) return "Esse e-mail não parece completo. Confere o @ e o final (.com).";
    if (s >= 500) return "Não consegui mandar o e-mail agora. Tenta de novo daqui a pouco.";
    return "Não deu certo. Tenta de novo.";
  }

  async function lePerfil() {
    var r = await cliente().rpc("meu_perfil");
    if (!r.error && r.data && r.data.tipo) return r.data;
    // banco ainda sem supabase/perfil.sql: admin pelo eh_admin; quem enxerga alguma conta é empresa; o resto é pessoa
    var a = await cliente().rpc("eh_admin");
    if (!a.error && a.data === true) return { tipo: "admin", acesso: "total" };
    var l = await cliente().from("clientes").select("id").limit(1);
    if (l.error) throw (r.error || l.error);
    return { tipo: l.data && l.data.length ? "empresa" : "pessoa", acesso: "total" };
  }

  function vai(url) { location.replace(url); }

  async function segue() {
    tela("carregando", "entrando…");
    var perfil;
    try { perfil = await lePerfil(); }
    catch (e) {
      mostraAviso("Entrou, mas não consegui ver o seu perfil agora. Tenta de novo ou sai e entra outra vez.", [
        botao("Tentar de novo", "ent__botao", segue),
        botao("Sair", "ent__link", async function () { try { await cliente().auth.signOut(); } catch (x) { /* sem o que fazer */ } location.reload(); })
      ]);
      return;
    }
    var quis = escolhaLembrada();
    try { localStorage.removeItem(CHAVE_ESCOLHA); } catch (e) { /* ok */ }
    if (perfil.tipo === "admin") return vai(BM);
    if (perfil.tipo === "empresa") return vai(PORTAL);
    if (quis === "cliente") {
      // marcou "cliente", mas o e-mail não está cadastrado: entra como pessoa, com o motivo na tela
      mostraAviso(AVISO_PESSOA, [botao("Continuar", "ent__botao", function () { clearTimeout(timerSegue); vai(CASA); })]);
      timerSegue = setTimeout(function () { vai(CASA); }, 4000);
      var b = avisoAcoes.querySelector("button"); if (b) b.focus();
      return;
    }
    vai(CASA);
  }

  /* ---------- entrada com Google ---------- */
  btGoogle.addEventListener("click", async function () {
    fala(msgGeral, "");
    lembraEscolha(); travaTudo(true);
    try {
      var r = await cliente().auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + ENTRADA } });
      if (r.error) throw r.error;
      // o navegador sai para o Google; se ficar aqui, destrava depois de um tempo
      setTimeout(function () { travaTudo(false); }, 8000);
    } catch (e) { fala(msgGeral, traduz(e)); travaTudo(false); }
  });

  /* ---------- entrada por e-mail (link + código) ---------- */
  formEmail.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var v = inEmail.value.trim();
    if (!v) { fala(msgEmail, "Escreve o seu e-mail.", inEmail); inEmail.focus(); return; }
    if (!EMAIL_OK.test(v)) { fala(msgEmail, "Esse e-mail não parece completo. Confere o @ e o final (.com).", inEmail); inEmail.focus(); return; }
    fala(msgEmail, "", inEmail); lembraEscolha();
    btEnviar.disabled = true; btEnviar.textContent = "Mandando…";
    try { await mandaCodigo(v); passoCodigo(v); }
    catch (e) { fala(msgEmail, e.message, inEmail); }
    btEnviar.disabled = false; btEnviar.textContent = "Receber link e código";
  });

  async function mandaCodigo(v) {
    var r = await cliente().auth.signInWithOtp({ email: v, options: { emailRedirectTo: location.origin + ENTRADA, shouldCreateUser: true } });
    if (r.error) throw new Error(traduz(r.error));
    emailEnviado = v;
  }

  function passoCodigo(v) {
    formEmail.hidden = true; btGoogle.hidden = true; document.querySelector(".ent__ou").hidden = true; document.querySelector(".ent__perfis").hidden = true;
    leadCodigo.replaceChildren("Mandamos um link e um código para ", Object.assign(document.createElement("strong"), { textContent: v }), ". Abre o link, ou digita o código aqui embaixo.");
    blocoCodigo.hidden = false; fala(msgCodigo, "", inCodigo); inCodigo.value = ""; inCodigo.focus();
    esfria();
  }
  function voltaAoEmail() {
    clearInterval(timerReenvio); blocoCodigo.hidden = true;
    formEmail.hidden = false; btGoogle.hidden = false; document.querySelector(".ent__ou").hidden = false; document.querySelector(".ent__perfis").hidden = false;
    inEmail.focus();
  }
  btOutro.addEventListener("click", voltaAoEmail);

  function esfria() {
    var s = ESPERA_REENVIO, base = "Mandar de novo";
    clearInterval(timerReenvio);
    btReenviar.disabled = true; btReenviar.textContent = base + " (" + s + "s)";
    timerReenvio = setInterval(function () {
      s--;
      if (s <= 0) { clearInterval(timerReenvio); btReenviar.disabled = false; btReenviar.textContent = base; }
      else btReenviar.textContent = base + " (" + s + "s)";
    }, 1000);
  }
  btReenviar.addEventListener("click", async function () {
    btReenviar.disabled = true; fala(msgCodigo, "");
    try { await mandaCodigo(emailEnviado); fala(msgCodigo, ""); esfria(); }
    catch (e) { fala(msgCodigo, e.message); btReenviar.disabled = false; }
  });

  formCodigo.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var cod = inCodigo.value.replace(/\s+/g, "");
    if (!cod) { fala(msgCodigo, "Digita o código que veio no e-mail.", inCodigo); inCodigo.focus(); return; }
    fala(msgCodigo, "", inCodigo); btConfirmar.disabled = true; btConfirmar.textContent = "Conferindo…";
    try {
      var r = await cliente().auth.verifyOtp({ email: emailEnviado, token: cod, type: "email" });
      if (r.error) throw new Error(traduz(r.error));
      await segue();
    } catch (e) { fala(msgCodigo, e.message, inCodigo); inCodigo.focus(); }
    btConfirmar.disabled = false; btConfirmar.textContent = "Entrar";
  });

  /* ---------- início ---------- */
  async function iniciar() {
    var q = new URLSearchParams(location.search);
    // demonstração sem banco, como antes: /embalo/?local=1 abre o Embalo em modo local
    if (q.get("local") === "1") { vai("/clientes/?local=1&auto=1#/bm/inicio"); return; }
    if (!configurado()) {
      mostraAviso("O login ainda não está ligado neste endereço. Fala com a Cuida e a gente avisa quando abrir.");
      return;
    }
    // erro de volta do Google ou de link vencido (vem na query ou no fragmento)
    var alvo = location.search + "&" + location.hash, erroVolta = /error_code=|error=access_denied|error_description=|[?&]error=/.test(alvo);
    if (erroVolta) history.replaceState(null, "", location.pathname);
    tela("carregando", "abrindo…");
    var sessao = null;
    try {
      var r = await cliente().auth.getSession(); // espera a troca do ?code= da volta do Google ou do link
      sessao = r.data && r.data.session;
      if (r.error && !sessao) throw r.error;
    } catch (e) {
      mostraAviso(traduz(e), [botao("Tentar de novo", "ent__botao", function () { location.reload(); })]);
      return;
    }
    if (sessao && sessao.user) return segue();
    tela("entrada");
    if (erroVolta) fala(msgGeral, "Esse link ou essa entrada não valeu: venceu, já foi aberto ou foi cancelado. Entra de novo, ou usa o código que veio no e-mail.");
    if (!/(Android|iPhone|iPad)/i.test(navigator.userAgent)) inEmail.focus({ preventScroll: true });
  }
  iniciar();
})();

// cuida: lógica do quiz (/quiz/). Conteúdo e regras de texto em js/quiz-dados.js.
// Nada sai do navegador: as respostas ficam na memória e, no fim, num resumo em sessionStorage
// que a página /contato/ usa pra pré-preencher a mensagem, se a pessoa quiser falar com a gente.
(function () {
  var D = window.CUIDA_QUIZ;
  var raiz = document.getElementById("quiz");
  if (!D || !raiz) return;

  var passo = 0;
  var resp = {};

  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (attrs[k] === true) n.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) n.appendChild(typeof f === "string" ? document.createTextNode(f) : f); });
    return n;
  }
  function pergunta(id) { return D.perguntas.filter(function (p) { return p.id === id; })[0]; }
  function opcao(id, valor) { return pergunta(id).opcoes.filter(function (o) { return o.valor === valor; })[0]; }
  var intro = document.querySelector(".quiz-intro");
  function limpa(resultado) { while (raiz.firstChild) raiz.removeChild(raiz.firstChild); if (intro) intro.hidden = !!resultado; }
  function foca(n) { n.setAttribute("tabindex", "-1"); n.focus({ preventScroll: false }); }

  // ---------- regra: qual caminho indicar ----------
  function indica(r) {
    var teto = opcao("investimento", r.investimento).teto;
    // projeto na cabeça conta como nível 1; quem está migrando ou começando do zero também começa pelo /dna, não pelo perfil
    var projeto = r.nivel === "projeto" || r.ramo === "migrando" || r.ramo === "novo";
    var nivel = projeto ? 1 : Number(r.nivel);
    var ideal;
    if (r.ramo === "astro" && ["gestao", "repetido", "naosei"].indexOf(r.foco) > -1) ideal = "orbitas";
    else if (r.ramo === "arq" && ["gestao", "repetido", "naosei"].indexOf(r.foco) > -1) ideal = "laroia";
    else if (r.foco === "repetido") ideal = "medida";
    else if (r.foco === "gestao") ideal = (nivel >= 3 && ["assessoria", "liberal", "zap"].indexOf(r.ramo) > -1) ? "medida" : "ether";
    else if (r.foco === "video") ideal = (r.ramo === "assessoria" || (nivel >= 3 && Number(r.tempo) >= 2 && teto >= 497)) ? "pro" : "basic";
    else if (r.foco === "marca") ideal = nivel === 1 ? "ajeita" : "core";
    else if (r.foco === "perfil") ideal = "ajeita";
    else if (r.foco === "migrar") ideal = nivel <= 2 ? "ajeita" : "core"; // o perfil é a vitrine de quem está começando no digital
    else ideal = (nivel <= 2 && r.ramo !== "zap") ? "ajeita" : "medida"; // naosei

    if (projeto && ideal === "ajeita" && ["marca", "naosei", "migrar"].indexOf(r.foco) > -1) ideal = "core"; // projeto novo começa pelo /dna do Kit Core, não pelo perfil
    var c = D.caminhos[ideal];
    // sob medida começa numa conversa, sem custo; só fica de fora de quem pode até R$ 50
    var cabe = ideal === "medida" ? teto > 50 : c.preco <= teto;
    var primario = ideal, depois = D.depois[ideal] && D.depois[ideal].caminho, depoisFrase = D.depois[ideal] && D.depois[ideal].frase, avisos = [];
    if (!cabe) {
      primario = (nivel <= 2 && !projeto) ? "ajeita" : "core";
      depois = ideal;
      depoisFrase = "Quando couber: " + c.nome + ". " + c.porque;
      avisos.push(D.aviso.preco.replace("{ideal}", c.nome).replace("{preco}", isFinite(c.preco) ? "(" + c.precoTxt + ")" : "(que tem orçamento próprio)"));
    }
    if (primario === depois) { depois = null; depoisFrase = null; }
    var p = D.caminhos[primario];
    if (p.kit && r.claude !== "pago") avisos.push(D.aviso.claude.replace("{claude}", opcao("claude", r.claude).frase));
    if (Number(r.tempo) < p.minTempo) avisos.push(D.aviso.tempo);
    return { id: primario, depois: depois, depoisFrase: depoisFrase, avisos: avisos };
  }

  function resumo(r, ind) {
    var n = D.niveis[r.nivel];
    return [
      "Resultado do quiz da Cuida",
      "Nível: " + n.n + " · " + n.nome + (r.nivel === "projeto" ? " (projeto na cabeça)" : ""),
      "Ramo: " + opcao("ramo", r.ramo).rotulo,
      "Em mente: " + opcao("foco", r.foco).rotulo,
      "Tempo por semana: " + opcao("tempo", Number(r.tempo)).rotulo,
      "Investimento: " + opcao("investimento", r.investimento).rotulo,
      "Claude ou Codex: " + opcao("claude", r.claude).rotulo,
      "Caminho indicado: " + D.caminhos[ind.id].nome
    ].join("\n");
  }

  // ---------- telas ----------
  function progresso() {
    var barra = el("div", { class: "quiz__barra", "aria-hidden": "true" });
    D.perguntas.forEach(function (_, i) { barra.appendChild(el("span", { class: i <= passo ? "is-feito" : "" })); });
    return [el("p", { class: "mono quiz__contagem", texto: "pergunta " + (passo + 1) + " de " + D.perguntas.length }), barra];
  }

  function mostraPergunta() {
    var q = D.perguntas[passo];
    limpa();
    var legenda = el("legend", { class: "campo__rotulo quiz__titulo", texto: q.titulo });
    var lista = el("div", { class: "opcoes" });
    q.opcoes.forEach(function (o, i) {
      var input = el("input", { type: "radio", name: "q-" + q.id, value: String(o.valor), id: "q-" + q.id + "-" + i, required: false });
      if (resp[q.id] !== undefined && String(resp[q.id]) === String(o.valor)) input.checked = true;
      lista.appendChild(el("label", { class: "opcao", for: input.id }, [input, el("span", { texto: o.rotulo })]));
    });
    var erro = el("p", { class: "campo__erro", role: "alert", hidden: true, texto: "Escolhe uma opção pra continuar." });
    var campo = el("fieldset", { class: "campo" }, [legenda, el("p", { class: "campo__ajuda", texto: q.ajuda }), lista, erro]);
    var acoes = el("div", { class: "quiz__acoes" });
    if (passo > 0) {
      var voltar = el("button", { type: "button", class: "cta cta--discreto cta--sem-seta", texto: "Voltar" });
      voltar.addEventListener("click", function () { passo -= 1; mostraPergunta(); });
      acoes.appendChild(voltar);
    }
    acoes.appendChild(el("button", { type: "submit", class: "cta cta--cheio", texto: passo === D.perguntas.length - 1 ? "Ver meu resultado" : "Próxima" }));
    var form = el("form", { class: "quiz__form", novalidate: true }, progresso().concat([campo, acoes]));
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var marcado = form.querySelector("input:checked");
      if (!marcado) { erro.hidden = false; campo.classList.add("tem-erro"); lista.querySelector("input").focus(); return; }
      var v = marcado.value;
      resp[q.id] = ((q.id === "nivel" && v !== "projeto") || q.id === "tempo") ? Number(v) : v;
      if (passo < D.perguntas.length - 1) { passo += 1; mostraPergunta(); } else { mostraResultado(); }
    });
    form.addEventListener("change", function () { erro.hidden = true; campo.classList.remove("tem-erro"); });
    raiz.appendChild(form);
    foca(legenda);
  }

  function bloco(rotulo, texto) {
    return el("article", { class: "res__bloco" }, [el("p", { class: "mono", texto: rotulo }), el("p", { class: "res__texto", texto: texto })]);
  }

  function mostraResultado() {
    var ind = indica(resp);
    var c = D.caminhos[ind.id];
    var nivel = D.niveis[resp.nivel];
    try { sessionStorage.setItem("cuida-quiz", JSON.stringify({ resumo: resumo(resp, ind), caminho: c.nome })); } catch (e) { /* sem storage, segue sem pré-preencher */ }
    limpa(true);

    var titulo = el("h2", { class: "titulo-grande", id: "res-titulo", texto: "Nível " + nivel.n + ". " + nivel.nome + "." });
    var topo = el("div", { class: "res__topo" }, [
      el("p", { class: "mono sec__rotulo", texto: "seu resultado" }),
      titulo,
      el("p", { class: "sec__apoio", texto: nivel.texto })
    ]);
    var foco = opcao("foco", resp.foco), tempo = opcao("tempo", resp.tempo), inv = opcao("investimento", resp.investimento);
    var grade = el("div", { class: "res__grade" }, [
      bloco("o que você tem em mente", "Você quer " + foco.frase + "."),
      bloco("quanto dá pra dedicar", "Tempo: " + tempo.frase + ". Investimento: " + inv.frase + ". " + D.ritmo[resp.tempo])
    ]);

    var nome = el("h3", { class: "titulo-grande res__nome", texto: c.nome });
    if (!c.kit) nome.setAttribute("data-grafia", "fixa");
    var ficha = el("dl", { class: "res__ficha" }, [
      el("div", {}, [el("dt", { class: "mono", texto: "quanto custa" }), el("dd", { texto: c.precoTxt })]),
      el("div", {}, [el("dt", { class: "mono", texto: "o que pede de você" }), el("dd", { texto: c.pede })])
    ]);
    var botoes = el("p", { class: "prod__botoes" }, [
      el("a", Object.assign({ class: "cta cta--branco", href: c.cta.href, texto: c.cta.rotulo }, c.cta.externo ? { rel: "noopener" } : {})),
      el("a", { class: "cta", href: c.ver.href, texto: c.ver.rotulo })
    ]);
    var caminho = el("section", { class: "convite res__caminho", "data-tom": "vermelho", "aria-labelledby": "res-caminho" }, [
      el("p", { class: "mono", id: "res-caminho", texto: "caminho indicado" }),
      nome,
      el("p", { class: "sec__apoio", texto: c.porque }),
      ficha
    ]);
    if (ind.avisos.length) {
      var av = el("ul", { class: "res__avisos" });
      ind.avisos.forEach(function (a) { av.appendChild(el("li", { texto: a })); });
      caminho.appendChild(av);
    }
    caminho.appendChild(botoes);
    if (ind.depois) {
      var d = D.caminhos[ind.depois];
      caminho.appendChild(el("p", { class: "res__depois" }, [el("strong", { texto: "Depois: " }), ind.depoisFrase + " ", el("a", { href: d.ver.href, texto: "Ver " + d.nome })]));
    }

    var rodape = el("div", { class: "res__fim" });
    var zap = el("a", { class: "cta cta--cheio", href: "https://wa.me/", "data-whats": "", rel: "noopener", texto: "Mandar meu resultado no WhatsApp" });
    var falar = el("a", { class: "cta", href: "../contato/?de=quiz", texto: "Escrever pelo formulário" });
    var refaz = el("button", { type: "button", class: "cta cta--discreto cta--sem-seta", texto: "Refazer o quiz" });
    refaz.addEventListener("click", function () { resp = {}; passo = 0; mostraPergunta(); });
    rodape.appendChild(el("p", { class: "prod__botoes" }, [zap, falar, refaz]));
    rodape.appendChild(el("p", { class: "mono", texto: "Suas respostas ficam só neste navegador. Elas só viram mensagem se você mandar pelo contato." }));

    var secao = el("div", { class: "res" }, [topo, grade, caminho, rodape]);
    raiz.appendChild(secao);
    if (window.CUIDA_APLICA_EMAIL) window.CUIDA_APLICA_EMAIL(document); // liga os botões de WhatsApp (resultado e rodapé) ao resumo
    foca(titulo);
  }

  mostraPergunta();
  // a primeira tela não rouba o foco da página: só as seguintes
  var ativo = document.activeElement; if (ativo && ativo !== document.body) ativo.blur();
  window.scrollTo(0, 0);
})();

// cuida: Propósito no Embalo Pro — a espiral da alavancagem, igual à do app pessoal (Ether, tela Eu).
// Sete camadas lidas de baixo pra cima, mais o eixo (atenção) e o encontro (ikigai). Cada camada abre em
// três momentos: o papel dela, uma pergunta por vez e a releitura antes de subir.
// Dados de lib/espiral.ts e lib/diagnostico.ts do Ether. Respostas no workspace local (ws.proposito).
(function () {
  "use strict";
  var EMB = window.CUIDA_EMBALO;
  if (!EMB || !EMB.registrar) return;
  var U = EMB.util, ws = U.ws, grava = U.grava, botao = U.botao, cabeca = U.cabeca;
  var D = {"camadas": [{"id": "base", "nome": "Base biológica", "feitaDe": "corpo · energia · movimento · sono · nutrição · respiração · recuperação", "chamada": "sua energia é o limite do resto", "naSuaVida": "tudo que está acima roda com a energia que sai daqui. pensar, decidir e sustentar um plano gasta corpo.", "quandoFalta": "o plano é bom, mas não tem quem execute. o cansaço parece falta de disciplina.", "fonte": null, "passos": [{"tipo": "pergunta", "chave": "base.energia", "pergunta": "O que sustenta sua energia de verdade? O que mais a derruba?"}, {"tipo": "pergunta", "chave": "base.rotina", "pergunta": "Sua rotina de sono, movimento e alimentação está funcionando — ou pedindo ajuste?"}, {"tipo": "pergunta", "chave": "base.alerta", "pergunta": "Seu sistema nervoso vive mais em alerta ou em presença?"}, {"tipo": "pergunta", "chave": "base.proteger", "pergunta": "O que você precisa proteger agora para funcionar bem?"}, {"tipo": "bloco", "bloco": "corpo", "pergunta": "o que seu corpo guarda?"}]}, {"id": "comportamento", "nome": "Arquitetura comportamental", "feitaDe": "hábitos · estrutura do dia · uso do tempo · execução · disciplina", "chamada": "como você organiza a prática diária", "naSuaVida": "é o que acontece quando a vontade acaba. o que está montado no seu dia anda sem você precisar decidir de novo.", "quandoFalta": "cada dia começa do zero e tudo depende de ânimo.", "fonte": "habitos", "passos": [{"tipo": "pergunta", "chave": "comportamento.dia", "pergunta": "Como seria um dia que realmente te sustenta?"}, {"tipo": "pergunta", "chave": "comportamento.tempo", "pergunta": "Seu tempo está indo para onde você quer que vá?"}, {"tipo": "pergunta", "chave": "comportamento.trava", "pergunta": "Onde você trava mais: começar, manter ou concluir?"}, {"tipo": "pergunta", "chave": "comportamento.habitos", "pergunta": "Quais hábitos são base — não negociação?"}]}, {"id": "mente", "nome": "Modelo mental", "feitaDe": "padrões · filtros de percepção · como você interpreta a realidade", "chamada": "como você lê o que te acontece", "naSuaVida": "o mesmo fato vira porta ou parede dependendo do filtro. é daqui que sai o que você acha possível pra você.", "quandoFalta": "a mesma situação se repete com outro nome, e parece azar.", "fonte": null, "passos": [{"tipo": "pergunta", "chave": "mente.visao", "pergunta": "Como você enxerga o mundo — e essa visão te expande ou te limita?"}, {"tipo": "pergunta", "chave": "mente.verdade", "pergunta": "O que você considera verdade sobre pessoas, sucesso e como as coisas funcionam?"}, {"tipo": "pergunta", "chave": "mente.logica", "pergunta": "Que lógica guia suas decisões na prática?"}, {"tipo": "pergunta", "chave": "mente.padroes", "pergunta": "Que padrões você enxerga com facilidade — e repete em você mesmo sem perceber?"}, {"tipo": "bloco", "bloco": "mindset", "pergunta": "que frase de falta você repete?"}, {"tipo": "bloco", "bloco": "crencas", "pergunta": "de onde essa leitura veio?"}, {"tipo": "bloco", "bloco": "cla", "pergunta": "o que se repete na sua família?"}, {"tipo": "bloco", "bloco": "ferida", "pergunta": "o que mais te faltou?"}, {"tipo": "bloco", "bloco": "blindagens", "pergunta": "como você se protege quando aperta?"}]}, {"id": "ideias", "nome": "Ideias", "feitaDe": "conceitos · narrativas · criatividade · combinação de ideias", "chamada": "onde aparecem possibilidades novas", "naSuaVida": "com corpo, rotina e leitura no lugar, sobra espaço pra enxergar caminho que antes não aparecia.", "quandoFalta": "você repete o que já viu os outros fazendo.", "fonte": "ideias", "passos": [{"tipo": "pergunta", "chave": "ideias.temas", "pergunta": "Que temas você não consegue parar de explorar?"}, {"tipo": "pergunta", "chave": "ideias.ferteis", "pergunta": "Quais ideias são férteis de verdade versus só interessantes?"}, {"tipo": "pergunta", "chave": "ideias.combinacao", "pergunta": "Que combinação só você faz desse jeito — e por que isso tem potência?"}, {"tipo": "pergunta", "chave": "ideias.vira", "pergunta": "Qual ideia pode virar linguagem, produto ou posicionamento?"}]}, {"id": "intencao", "nome": "Intenção", "feitaDe": "prioridades estratégicas", "chamada": "a possibilidade vira direção", "naSuaVida": "ideia solta é opção. intenção é a escolha do que vai receber seu tempo e o que vai esperar.", "quandoFalta": "tudo é prioridade, muita coisa começa e pouca termina.", "fonte": "metas", "passos": [{"tipo": "pergunta", "chave": "intencao.energia", "pergunta": "Para onde sua energia precisa ir agora?"}, {"tipo": "pergunta", "chave": "intencao.prioridades", "pergunta": "Quais são as 3 prioridades que realmente importam neste ciclo?"}, {"tipo": "pergunta", "chave": "intencao.desejo", "pergunta": "O que você está perseguindo por desejo real — e o que é distração bonita ou comparação?"}, {"tipo": "pergunta", "chave": "intencao.parar", "pergunta": "O que você não pode mais alimentar?"}, {"tipo": "bloco", "bloco": "planos", "pergunta": "o que você quer da vida, na prática?"}]}, {"id": "sistema", "nome": "Sistema", "feitaDe": "comunidades · mercados · plataformas · organizações", "chamada": "o que anda sem depender de você", "naSuaVida": "é onde o seu trabalho ganha alcance. um sistema é forte quando continua funcionando sem a sua mão em tudo.", "quandoFalta": "se você para, tudo para.", "fonte": "projetos", "passos": [{"tipo": "pergunta", "chave": "sistema.sumir", "pergunta": "Se você sumisse por 30 dias, o que sobreviveria?"}, {"tipo": "pergunta", "chave": "sistema.processo", "pergunta": "O que hoje depende demais de você — e pode virar processo ou método?"}, {"tipo": "pergunta", "chave": "sistema.continuar", "pergunta": "O que você quer que continue existindo mesmo sem sua presença direta?"}, {"tipo": "pergunta", "chave": "sistema.formato", "pergunta": "Que formato faz sentido: marca, estúdio, comunidade, produto, mídia?"}]}, {"id": "missao", "nome": "Missão e propósito", "feitaDe": "valores · papel · contribuição", "chamada": "a camada de longo prazo", "naSuaVida": "é o critério das outras escolhas. serve pra saber o que recusar quando aparece muita oportunidade.", "quandoFalta": "você avança rápido num caminho que não é o seu.", "fonte": null, "passos": [{"tipo": "pergunta", "chave": "missao.veio", "pergunta": "O que você sente que veio construir ou provocar no mundo?"}, {"tipo": "pergunta", "chave": "missao.transformacao", "pergunta": "Que transformação você não consegue deixar de perseguir, mesmo quando tudo muda de forma?"}, {"tipo": "pergunta", "chave": "missao.papel", "pergunta": "Que papel você ocupa naturalmente, mesmo sem nomear?"}, {"tipo": "pergunta", "chave": "missao.redistribuir", "pergunta": "O que você quer redistribuir — acesso, linguagem, visão, recurso, dignidade?"}, {"tipo": "pergunta", "chave": "missao.inegociavel", "pergunta": "O que é inegociável — o que você nunca sacrificaria para crescer?"}, {"tipo": "bloco", "bloco": "proposito", "pergunta": "junta tudo numa declaração"}]}], "atencao": {"id": "atencao", "nome": "Atenção", "feitaDe": "o eixo que atravessa as sete camadas", "chamada": "pra onde ela vai, sua energia vai junto", "naSuaVida": "ela escolhe qual camada cresce. o que recebe presença se desenvolve, o resto espera.", "quandoFalta": "o dia inteiro é gasto no que não constrói nada seu.", "fonte": null, "passos": [{"tipo": "pergunta", "chave": "atencao.agora", "pergunta": "Para onde sua atenção está indo de verdade agora?"}, {"tipo": "pergunta", "chave": "atencao.captura", "pergunta": "O que está capturando sua atenção sem construir nada?"}, {"tipo": "pergunta", "chave": "atencao.presenca", "pergunta": "O que merece mais presença sua neste ciclo?"}]}, "ikigai": {"id": "ikigai", "nome": "Ikigai", "feitaDe": "o que você ama · o que faz bem · o que o mundo precisa · o que pode ser pago", "chamada": "o encontro no alto da espiral", "naSuaVida": "mostra onde o seu propósito também se sustenta na prática, inclusive em dinheiro.", "quandoFalta": "o que tem sentido não paga as contas, ou o que paga não tem sentido.", "fonte": null, "passos": [{"tipo": "pergunta", "chave": "ikigai.amo", "pergunta": "O que você ama fazer — o que faria para sempre sem hesitar?"}, {"tipo": "pergunta", "chave": "ikigai.bem", "pergunta": "O que você faz bem naturalmente? O que as pessoas ao redor dizem que você tem?"}, {"tipo": "pergunta", "chave": "ikigai.ajuda", "pergunta": "De que forma você naturalmente ajuda os outros?"}, {"tipo": "pergunta", "chave": "ikigai.mundo", "pergunta": "O que o mundo precisa que você possa oferecer?"}, {"tipo": "pergunta", "chave": "ikigai.pago", "pergunta": "O que pode ser pago? Como você pode se remunerar fazendo o que ama?"}]}};
  var CAMADAS = D.camadas, PONTOS = CAMADAS.concat([D.atencao, D.ikigai]);

  var BLIND = [["repressao","Repressão","ignorar o que sente, empurrar pra debaixo do tapete"],["projecao","Projeção","culpar o outro, se ver como vítima"],["perfeccionismo","Perfeccionismo","buscar validação pela performance"],["hiperadequacao","Hiperadequação","agradar, não causar conflito"],["bonzinho","Síndrome do Bonzinho","sacrificar o que precisa pelos outros"],["poder","Poder","dominar, intimidar, controlar gente"],["controle","Controle","controlar tudo, principalmente o ambiente"],["agressao","Agressão","reagir com violência, verbal ou física"],["crianca","Eterna Criança","recusar crescer e assumir responsabilidade"],["fuga","Fuga","sumir da situação desconfortável"],["vicio","Vício","compulsão — comida, trabalho, tela"],["narcisismo","Narcisismo","autocentramento, desvalorizar o outro"],["disfarce","Disfarce","esconder quem realmente é"]];
  var FERIDAS = [["conexao","Conexão","isolamento ou carência afetiva"],["autonomia","Autonomia","rebeldia ou submissão"],["prazer","Prazer","anedonia ou busca compulsiva"],["autoestima","Autoestima","perfeccionismo ou invisibilidade"]];
  // campos simples de cada bloco: [chave, rótulo, placeholder]
  var CAMPOS = {
    proposito: [["quer","O que você quer","sem filtro — o que você quer mesmo"],["fazendo","O que você faz","o que realmente ocupa seus dias hoje"],["declaracao","Declaração","uma frase, no presente"]],
    mindset: [["area","Onde falta",""],["escassez","Frase de escassez",""],["abundancia","Frase de abundância",""],["precisaAcreditar","Evidência",""]],
    cla: [["padrao","O padrão",""],["lugar","Seu lugar nele",""],["rosto","O rosto",""],["reescrita","A reescrita",""]],
    corpo: [["sente","A sensação",""],["voz","A voz",""],["idade","A idade",""]]
  };
  var TITULO_BLOCO = { proposito: "propósito", planos: "planos de vida", mindset: "mindset", blindagens: "blindagens", ferida: "ferida primária", crencas: "mapa de crenças", cla: "padrão herdado", corpo: "registro corporal" };

  function est() {
    var p = ws(this_k).proposito || {};
    return { r: p.r || {}, d: p.d || {} };
  }
  var this_k = null;
  function salva(s) { grava(this_k, { proposito: { r: s.r, d: s.d } }); }
  function txt(v) { return String(v || "").trim(); }
  function blocoOk(d, id) {
    var b = d[id];
    if (id === "planos" || id === "crencas") return (b || []).some(function (x) { return txt(x.objetivo || x.frase); });
    if (id === "blindagens") return !!(b && b.ids && b.ids.length);
    if (id === "ferida") return !!txt(b);
    if (!b) return false;
    if (id === "proposito") return !!(txt(b.declaracao) || txt(b.quer));
    if (id === "mindset") return !!(txt(b.abundancia) || txt(b.escassez));
    return CAMPOS[id].some(function (c) { return txt(b[c[0]]); });
  }
  function passoOk(p, s) { return p.tipo === "pergunta" ? !!txt(s.r[p.chave]) : blocoOk(s.d, p.bloco); }
  function feitos(c, s) { return c.passos.filter(function (p) { return passoOk(p, s); }).length; }

  /* ------------------------------------------------ espiral (SVG igual ao do Ether) */
  var LINHA = 80, TOPO = 34, LARG = 108, EIXO = LARG / 2, N = 7, ALT = TOPO + LINHA * N + 30;
  function volta(andar) {
    var pts = [];
    for (var i = 0; i <= 96; i++) {
      var t = andar + i / 96, raio = 10 + (t / N) * 41, ang = t * Math.PI * 4, base = TOPO + LINHA * (N - t);
      pts.push((i ? "L" : "M") + (EIXO + raio * Math.sin(ang)).toFixed(1) + " " + (base + raio * 0.44 * Math.cos(ang)).toFixed(1));
    }
    return pts.join(" ");
  }
  var NS = "http://www.w3.org/2000/svg";
  function path(d, cls, w, frac) {
    var p = document.createElementNS(NS, "path");
    p.setAttribute("d", d); p.setAttribute("class", cls); p.setAttribute("stroke-width", w);
    if (frac != null) { p.setAttribute("pathLength", "1"); p.style.strokeDasharray = "1"; p.style.strokeDashoffset = String(1 - frac); }
    return p;
  }
  function espiral(k, s, atualId) {
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", LARG); svg.setAttribute("height", ALT); svg.setAttribute("viewBox", "0 0 " + LARG + " " + ALT);
    svg.setAttribute("aria-hidden", "true"); svg.setAttribute("class", "emb-p-svg");
    svg.appendChild(path("M" + EIXO + " " + (ALT - 4) + " V6 M" + (EIXO - 6) + " 15 L" + EIXO + " 5 L" + (EIXO + 6) + " 15", "emb-p-eixo", 2));
    var lis = CAMADAS.map(function (c, andar) {
      var f = feitos(c, s), prog = f / c.passos.length, aqui = c.id === atualId;
      svg.appendChild(path(volta(andar), "emb-p-volta", 3));
      if (prog > 0) svg.appendChild(path(volta(andar), aqui ? "emb-p-volta--aqui" : "emb-p-volta--feita", 4, prog));
      var bt = k.el("button", { type: "button", class: "emb-p-degrau" + (aqui ? " is-aqui" : ""), "aria-current": aqui ? "step" : null }, [
        k.el("span", { class: "emb-p-num" + (prog === 1 ? " is-cheio" : aqui ? " is-aqui" : ""), text: String(andar + 1) }),
        k.el("span", { class: "emb-p-degrau__txt" }, [
          k.el("strong", { text: c.nome }),
          k.el("span", { text: f === 0 ? c.chamada : f + " de " + c.passos.length + " respondidas" })
        ])
      ]);
      bt.addEventListener("click", function () { abrir(k, c.id); });
      return k.el("li", { class: "emb-p-li", style: "height:" + LINHA + "px;padding-left:" + (LARG + 4) + "px" }, [bt]);
    });
    return k.el("div", { class: "emb-p-espiral" }, [svg, k.el("ol", { class: "emb-p-ol", style: "padding-top:" + (TOPO - 8) + "px" }, lis.reverse()), k.el("div", { style: "height:" + (ALT - (TOPO - 8) - LINHA * N) + "px" })]);
  }
  function extra(k, s, c) {
    var f = feitos(c, s);
    var bt = k.el("button", { type: "button", class: "emb-p-extra" }, [
      k.el("span", { class: "emb-p-extra__txt" }, [k.el("strong", { text: c.nome }), k.el("span", { text: f ? f + " de " + c.passos.length + " respondidas" : c.chamada })]),
      k.el("span", { "aria-hidden": "true", text: "›" })
    ]);
    bt.addEventListener("click", function () { abrir(k, c.id); });
    return bt;
  }

  /* ------------------------------------------------ tela */
  function view(k) {
    this_k = k;
    var s = est();
    var idx = -1;
    CAMADAS.some(function (c, i) { if (feitos(c, s) < c.passos.length) { idx = i; return true; } return false; });
    var atual = idx === -1 ? null : CAMADAS[idx];
    var comecou = CAMADAS.some(function (c) { return feitos(c, s) > 0; });
    var cta = botao(k, atual === null ? "Começar uma nova volta pela base" : comecou ? "Continuar na camada " + (idx + 1) + ": " + atual.nome : "Começar pela base", "bm-btn--primario emb-p-cta", function () { abrir(k, (atual || CAMADAS[0]).id); });
    return [
      cabeca(k, "ritmo & vida · sete camadas, lidas de baixo pra cima", "Propósito"),
      k.el("section", { class: "emb-p-card" }, [
        k.el("div", { class: "emb-p-card__topo" }, [
          k.el("h2", { class: "emb-p-card__tit", text: "A espiral da alavancagem" }),
          k.el("p", { class: "emb-p-card__sub", text: "cada camada sustenta a de cima. toca numa pra entender o papel dela e responder." }),
          cta
        ]),
        extra(k, s, D.ikigai), espiral(k, s, atual && atual.id), extra(k, s, D.atencao)
      ])
    ];
  }

  /* ------------------------------------------------ camada: papel → perguntas → releitura */
  function abrir(k, id, telaIni) {
    this_k = k;
    var andar = -1; CAMADAS.forEach(function (c, i) { if (c.id === id) andar = i; });
    var c = PONTOS.filter(function (x) { return x.id === id; })[0];
    var acima = id === "atencao" ? CAMADAS[0] : andar >= 0 ? CAMADAS[andar + 1] : null;
    var lugar = andar >= 0 ? "camada " + (andar + 1) + " de " + N : id === "atencao" ? "o eixo" : "o encontro";
    var total = c.passos.length, tela = telaIni || 0;

    function pinta() {
      var s = est(), f = feitos(c, s), passo = tela >= 1 && tela <= total ? c.passos[tela - 1] : null, fecho = tela === total + 1;
      var corpo = [k.el("span", { class: "bm-mono bm-muted", text: lugar + (passo ? " · pergunta " + tela + " de " + total : "") })];
      if (tela > 0) corpo.push(k.el("div", { class: "emb-p-barra", "aria-label": f + " de " + total + " respondidas" }, c.passos.map(function (p, i) {
        return k.el("span", { class: passoOk(p, s) ? "is-ok" : i === tela - 1 ? "is-aqui" : "" });
      })));
      if (tela === 0) {
        corpo.push(k.el("p", { class: "bm-muted emb-p-feita", text: c.feitaDe }));
        corpo.push(k.el("div", {}, [k.el("span", { class: "emb-p-kicker", text: "o papel dela na sua vida" }), k.el("p", { class: "emb-p-grande", text: c.naSuaVida })]));
        corpo.push(k.el("div", { class: "emb-p-caixa" }, [k.el("span", { class: "emb-p-kicker", text: "quando falta" }), k.el("p", { text: c.quandoFalta })]));
      } else if (passo) {
        corpo.push(k.el("p", { class: "emb-p-pergunta", text: passo.pergunta }));
        corpo = corpo.concat(passo.tipo === "pergunta" ? [campoTexto(k, "sua resposta", s.r[passo.chave], "escreve do jeito que vier", 5, function (v) { var x = est(); x.r[passo.chave] = v; salva(x); })] : formBloco(k, passo.bloco, pinta));
      } else if (fecho) {
        corpo.push(k.el("p", { class: "emb-p-grande", text: f === 0 ? "nada escrito aqui ainda." : "o que você escreveu. relê antes de subir." }));
        c.passos.forEach(function (p, i) {
          var ok = passoOk(p, s);
          var b = k.el("button", { type: "button", class: "emb-p-reler" }, [
            k.el("span", { class: "emb-p-check" + (ok ? " is-ok" : ""), "aria-hidden": "true", text: ok ? "✓" : "" }),
            k.el("span", {}, [k.el("small", { text: p.pergunta }), k.el("span", { text: !ok ? "em aberto" : p.tipo === "pergunta" ? s.r[p.chave] : TITULO_BLOCO[p.bloco] + " preenchido" })])
          ]);
          b.addEventListener("click", function () { tela = i + 1; pinta(); });
          corpo.push(b);
        });
        if (id === "missao" && f > 0) corpo.push(k.el("p", { class: "bm-muted", text: "cada volta muda quem você é, e é essa pessoa que começa a próxima, de novo pela base." }));
      }
      var rot = tela === 0 ? (f === 0 ? "Começar a refletir" : f === total ? "Rever minhas respostas" : "Continuar de onde parei")
        : fecho ? (acima ? "Subir pra camada " + (andar >= 0 ? andar + 2 : 1) : id === "missao" ? "Fechar o ciclo" : "Fechar")
        : passoOk(passo, s) ? "Continuar" : "Pular por agora";
      var rodape = [];
      if (tela > 0) rodape.push(botao(k, "Voltar", "bm-btn--ghost", function () { tela--; pinta(); }));
      rodape.push(botao(k, rot, "bm-btn--primario emb-p-avancar", function () {
        var s2 = est();
        if (tela === 0) { var pri = -1; c.passos.some(function (p, i) { if (!passoOk(p, s2)) { pri = i; return true; } return false; }); tela = pri === -1 ? 1 : pri + 1; pinta(); }
        else if (!fecho) { tela++; pinta(); }
        else if (acima) abrir(k, acima.id);
        else { k.fechaModal(); k.pintar(); }
      }));
      k.abreModal(c.nome, corpo, rodape);
      var m = document.querySelector(".bm-modal"); if (m) m.classList.add("emb-p-modal");
    }
    pinta();
  }
  // fechar o modal repinta a espiral com o progresso novo
  document.addEventListener("click", function (ev) {
    if (!this_k || !document.querySelector(".emb-p-modal")) return;
    setTimeout(function () { if (!document.querySelector(".emb-p-modal") && /#\/bm\/proposito/.test(location.hash)) this_k.pintar(); }, 0);
  }, true);
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && this_k && /#\/bm\/proposito/.test(location.hash)) setTimeout(function () { if (!document.querySelector(".bm-modal")) this_k.pintar(); }, 0); });

  function campoTexto(k, rot, val, ph, linhas, fn) {
    var ta = k.el(linhas > 1 ? "textarea" : "input", { class: linhas > 1 ? "bm-textarea" : "bm-input", rows: linhas > 1 ? String(linhas) : null, placeholder: ph || "", "aria-label": rot });
    ta.value = val || "";
    var tm; ta.addEventListener("input", function () { clearTimeout(tm); var v = ta.value; tm = setTimeout(function () { fn(v); }, 300); });
    ta.addEventListener("blur", function () { clearTimeout(tm); fn(ta.value); });
    return k.campo(rot, ta);
  }
  function formBloco(k, id, repinta) {
    var s = est(), d = s.d;
    function set(v) { var x = est(); x.d[id] = v; salva(x); }
    if (CAMPOS[id]) {
      var obj = Object.assign({}, d[id] || {});
      return CAMPOS[id].map(function (cp) { return campoTexto(k, cp[1], obj[cp[0]], cp[2], 2, function (v) { var o = Object.assign({}, est().d[id] || {}); o[cp[0]] = v; set(o); }); });
    }
    if (id === "blindagens") {
      var b = Object.assign({ ids: [], situacoes: "" }, d.blindagens || {});
      var chips = k.el("div", { class: "emb-p-chips" }, BLIND.map(function (x) {
        var on = b.ids.indexOf(x[0]) >= 0;
        var c = k.el("button", { type: "button", class: "emb-p-chip" + (on ? " is-on" : ""), "aria-pressed": String(on), title: x[2] }, [k.el("strong", { text: x[1] }), k.el("span", { text: x[2] })]);
        c.addEventListener("click", function () { var a = Object.assign({ ids: [] }, est().d.blindagens || {}); a.ids = on ? a.ids.filter(function (y) { return y !== x[0]; }) : a.ids.concat([x[0]]); set(a); repinta(); });
        return c;
      }));
      return [chips, campoTexto(k, "Quando aparecem", b.situacoes, "prazo apertado, conversa difícil, cobrança...", 2, function (v) { var a = Object.assign({ ids: [] }, est().d.blindagens || {}); a.situacoes = v; set(a); })];
    }
    if (id === "ferida") {
      return [k.el("div", { class: "emb-p-chips", role: "group", "aria-label": "necessidade mais negligenciada" }, FERIDAS.map(function (x) {
        var on = d.ferida === x[0];
        var c = k.el("button", { type: "button", class: "emb-p-chip" + (on ? " is-on" : ""), "aria-pressed": String(on) }, [k.el("strong", { text: x[1] }), k.el("span", { text: "a falta gera " + x[2] })]);
        c.addEventListener("click", function () { set(on ? "" : x[0]); repinta(); });
        return c;
      }))];
    }
    // listas: planos (objetivo, sentimento) e crencas (frase, interpretacao, sobreSi, sobreMundo)
    var cols = id === "planos" ? [["objetivo", "objetivo"], ["sentimento", "sentimento desse objetivo"]] : [["frase", "o que se ouvia"], ["interpretacao", "o que você entendeu na época"], ["sobreSi", "crença sobre você"], ["sobreMundo", "crença sobre os outros e o mundo"]];
    var lista = (d[id] || []).slice();
    var nos = lista.map(function (linha, i) {
      var x = k.el("button", { type: "button", class: "emb-t-x", "aria-label": "apagar", text: "×" });
      x.addEventListener("click", function () { var l = (est().d[id] || []).slice(); l.splice(i, 1); set(l); repinta(); });
      return k.el("div", { class: "emb-p-linha" }, cols.map(function (cp) {
        return campoTexto(k, cp[1], linha[cp[0]], "", 1, function (v) { var l = (est().d[id] || []).slice(); l[i] = Object.assign({}, l[i]); l[i][cp[0]] = v; set(l); });
      }).concat([x]));
    });
    var add = botao(k, id === "planos" ? "+ novo objetivo" : "+ nova frase", "bm-btn--ghost", function () { var l = (est().d[id] || []).slice(); var n = { id: U.uid() }; cols.forEach(function (cp) { n[cp[0]] = ""; }); l.push(n); set(l); repinta(); });
    return nos.concat([add]);
  }

  EMB.registrar("proposito", view);
})();

// cuida: Rotina no Embalo Pro — porta fiel da tela Rotina do app pessoal (Ether: screens/Rotina.tsx,
// components/RotinaMes.tsx, components/HabitosGrade.tsx, lib/rotina.ts). Mesma ordem, textos e estados;
// só a paleta é a da Cuida.
// Dados no workspace local: humor em ws.moodByDay (o mesmo do Início), hábitos em ws.habitRows
// ({ id, nome, dias:{yyyy-mm-dd:1}, area, criado, arquivado }) e o resto do dia em ws.rotinaDias[yyyy-mm-dd].
(function () {
  "use strict";
  var EMB = window.CUIDA_EMBALO;
  if (!EMB || !EMB.registrar) return;
  var U = EMB.util, ws = U.ws, grava = U.grava, hoje = U.hoje, soma = U.soma, iso = U.iso, deIso = U.deIso, uid = U.uid;

  // estado da tela (some ao trocar de rota, igual ao useState do Ether)
  var tela = { dia: null, visao: "dia", mes: null, abertos: {}, chaveAbertos: null, editando: false, comecando: null, novoHab: "", area: "Pessoal" };

  /* ------------------------------------------------ ícones (traço lucide) */
  var IC = {
    sunrise: '<path d="M12 2v8M4.93 10.93l1.41 1.41M2 18h2M20 18h2M19.07 10.93l-1.41 1.41M22 22H2M8 6l4-4 4 4M16 18a4 4 0 0 0-8 0"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    droplet: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
    minus: '<path d="M5 12h14"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    flower: '<circle cx="12" cy="12" r="3"/><path d="M12 16.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 1 1 4.5 4.5 4.5 4.5 0 1 1-4.5 4.5M12 7.5V9M7.5 12H9M16.5 12H15M12 16.5V15"/>',
    wind: '<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    dumbbell: '<path d="M14.4 14.4 9.6 9.6M18.66 21.51a2 2 0 1 1-2.83-2.83l-1.77 1.77a2 2 0 1 1-2.83-2.83l6.37-6.37a2 2 0 1 1 2.83 2.83l-1.77 1.77a2 2 0 1 1 2.83 2.83zM21.5 21.5l-1.4-1.4M3.9 3.9 2.5 2.5M6.4 12.77a2 2 0 1 1-2.83-2.83l1.77-1.77a2 2 0 1 1-2.83-2.83l2.83-2.83a2 2 0 1 1 2.83 2.83l1.77-1.77a2 2 0 1 1 2.83 2.83z"/>',
    footprints: '<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0ZM20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0ZM16 17h4M4 13h4"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    pen: '<path d="M12 20h9M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86z"/>',
    grad: '<path d="M21.42 10.92a1 1 0 0 0-.02-1.84L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.83l8.57 3.91a2 2 0 0 0 1.66 0zM22 10v6M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/>',
    palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
    hand: '<path d="M11 14h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16M7 20l1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9M2 15l6 6M19.5 8.5c.7-.7 1.5-1.6 1.5-2.7A2.73 2.73 0 0 0 16 4a2.78 2.78 0 0 0-5 1.8c0 1.2.8 2 1.5 2.8L16 12Z"/>',
    waves: '<path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/>',
    sparkles: '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0zM20 3v4M22 5h-4"/>',
    repeat: '<path d="m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3"/>'
  };
  function ic(k, nome, size, sw) { var s = k.svg(IC[nome], size || 18); if (sw) s.setAttribute("stroke-width", String(sw)); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); return s; }

  var ICONES = [
    [/medit/, "flower"], [/respir|breath/, "wind"], [/qi ?gong|yoga|alongar|alongamento|movimento/, "activity"],
    [/treino|academia|muscula|for[çc]a/, "dumbbell"], [/caminha|corr(er|ida)|passo/, "footprints"],
    [/leitura|\bler\b|livro/, "book"], [/escrev|escrita|di[áa]rio|journal/, "pen"], [/estud|curso|aula/, "grad"],
    [/trabalh|foco/, "briefcase"], [/hobby|desenh|pint|arte/, "palette"], [/ora[çc]|rezar|prece|gratid/, "hand"],
    [/praia|mar\b|nadar|nata[çc]/, "waves"], [/[áa]gua|hidrat/, "droplet"], [/dorm|sono/, "moon"],
    [/hermet|tarot|ritual|estrela/, "sparkles"]
  ];
  function iconeHabito(texto) {
    var t = String(texto || "").toLowerCase();
    for (var i = 0; i < ICONES.length; i++) if (ICONES[i][0].test(t)) return ICONES[i][1];
    return "repeat";
  }

  /* ------------------------------------------------ humor (lib/rotina.ts + components/Humor.tsx) */
  var HUMORES = [[5, "ótimo"], [4, "bem"], [3, "ok"], [2, "ruim"], [1, "péssimo"]];
  var BOCAS = { 5: "M7 13.5h10a5 5 0 0 1-10 0Z", 4: "M7.5 14c1.2 1.8 2.8 2.6 4.5 2.6s3.3-.8 4.5-2.6", 3: "M8 15h8", 2: "M8 16.4c1.1-1.4 2.5-2 4-2s2.9.6 4 2", 1: "M7.5 17.2c1.2-2.4 2.8-3.4 4.5-3.4s3.3 1 4.5 3.4" };
  function rotuloHumor(v) { var h = HUMORES.filter(function (x) { return x[0] === Math.round(v); })[0]; return h ? h[1] : ""; }
  function carinha(k, v, size) {
    var olhos = v === 1 ? '<path d="m7.4 8 2.6 2.6M10 8l-2.6 2.6M14 8l2.6 2.6M16.6 8 14 10.6"/>'
      : v === 5 ? '<path d="M7.3 9.6c.8-1.1 2-1.1 2.8 0M13.9 9.6c.8-1.1 2-1.1 2.8 0"/>'
      : '<path d="M8.7 9.3h.01M15.3 9.3h.01" stroke-width="2.4"/>';
    var s = k.svg('<circle cx="12" cy="12" r="10.2"/>' + olhos + '<path d="' + BOCAS[v] + '"/>', size || 28);
    s.setAttribute("stroke-width", "1.6"); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
    return s;
  }

  /* ------------------------------------------------ dados */
  var LISTAS = ["top3", "decisoes", "pensamentos", "evitando", "cabeca", "gratidao", "sentimento", "vitorias", "tempo"];
  function registroDe(w, data) {
    var r = Object.assign({}, (w.rotinaDias || {})[data] || {});
    LISTAS.forEach(function (c) { if (!Array.isArray(r[c])) r[c] = []; });
    r.data = data;
    var m = (w.moodByDay || {})[data];
    r.humor = m ? Number(m) : undefined;
    return r;
  }
  function temRegistro(r) {
    if (!r) return false;
    return Object.keys(r).some(function (c) {
      if (c === "data" || c === "atualizadoEm") return false;
      var v = r[c]; return Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && v !== "";
    });
  }
  function salvar(k, data, patch) {
    var w = ws(k);
    if ("humor" in patch) {
      var mb = Object.assign({}, w.moodByDay || {});
      if (patch.humor) mb[data] = patch.humor; else delete mb[data];
      grava(k, { moodByDay: mb });
      patch = Object.assign({}, patch); delete patch.humor;
      if (!Object.keys(patch).length) return;
      w = ws(k);
    }
    var todos = Object.assign({}, w.rotinaDias || {});
    var r = Object.assign({}, todos[data] || {}, patch, { atualizadoEm: new Date().toISOString() });
    Object.keys(r).forEach(function (c) { if (r[c] === undefined) delete r[c]; });
    todos[data] = r;
    grava(k, { rotinaDias: todos });
  }
  function habitos(w) { return (w.habitRows || []).filter(function (h) { return !h.arquivado; }); }
  function nasceu(h) {
    var ds = Object.keys(h.dias || {}).sort();
    var c = h.criado ? String(h.criado).slice(0, 10) : null;
    return [c, ds[0]].filter(Boolean).sort()[0] || hoje();
  }
  function feitoEm(h, d) { return !!(h.dias || {})[d]; }
  // no Embalo o hábito não tem agenda de dias: todo dia é dia previsto
  function resumoHabito(h, dias) {
    var n = nasceu(h), hj = hoje(), feitos = 0, previstos = 0;
    dias.forEach(function (d) {
      var f = feitoEm(h, d);
      if (d < n || d > hj) return;
      if (f) feitos++;
      if (f || d !== hj) previstos++;
    });
    return { feitos: feitos, previstos: previstos };
  }
  function diasMarcados(w) {
    var s = {};
    (w.habitRows || []).forEach(function (h) { Object.keys(h.dias || {}).forEach(function (d) { if (h.dias[d]) s[d] = 1; }); });
    (w.quickTasks || []).forEach(function (q) { if (q.feita && q.feitaEm) s[String(q.feitaEm).slice(0, 10)] = 1; });
    Object.keys(w.moodByDay || {}).forEach(function (d) { if (w.moodByDay[d]) s[d] = 1; });
    Object.keys(w.rotinaDias || {}).forEach(function (d) { if (temRegistro(w.rotinaDias[d])) s[d] = 1; });
    return s;
  }
  function toggleHabito(k, id, data) {
    grava(k, { habitRows: (ws(k).habitRows || []).map(function (h) {
      if (h.id !== id) return h;
      var d = Object.assign({}, h.dias || {}); if (d[data]) delete d[data]; else d[data] = 1;
      return Object.assign({}, h, { dias: d });
    }) });
  }
  function addHabito(k, nome, area) {
    grava(k, { habitRows: (ws(k).habitRows || []).concat([{ id: uid(), nome: nome.trim(), dias: {}, area: area, criado: new Date().toISOString() }]) });
  }
  function arquivarHabito(k, id) {
    grava(k, { habitRows: (ws(k).habitRows || []).map(function (h) { return h.id === id ? Object.assign({}, h, { arquivado: true }) : h; }) });
  }

  /* ------------------------------------------------ datas */
  var DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  function dataLonga(s) { var d = deIso(s || hoje()); return DIAS[d.getDay()] + ", " + d.getDate() + " de " + MESES[d.getMonth()]; }
  function semanaDe(s) { var d = deIso(s), seg = soma(s, -((d.getDay() + 6) % 7)); return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return soma(seg, i); }); }

  /* ------------------------------------------------ peças */
  function el(k, tag, cls, filhos, attrs) { return k.el(tag, Object.assign(cls ? { class: cls } : {}, attrs || {}), filhos || []); }
  function bt(k, cls, filhos, fn, attrs) {
    var b = k.el("button", Object.assign({ type: "button", class: cls }, attrs || {}), filhos || []);
    if (fn) b.addEventListener("click", fn);
    return b;
  }
  function bloco(k, cls, filhos) { return el(k, "section", "emb-ro-bloco" + (cls ? " " + cls : ""), filhos); }
  function rotulo(k, t) { return el(k, "p", "emb-ro-rotulo", [], { text: t }); }
  function campo(k, attrs, cls) { return k.el("input", Object.assign({ class: "emb-ro-campo" + (cls ? " " + cls : ""), autocomplete: "off" }, attrs)); }
  function botaoMais(k, rot, fn, desab) {
    var b = bt(k, "emb-ro-mais", [ic(k, "plus", 16)], fn, { "aria-label": rot });
    b.disabled = !!desab;
    return b;
  }

  function header(k, ehHoje, data) {
    return el(k, "header", "emb-ro-head", [
      el(k, "h1", "emb-ro-h1", [], { tabindex: "-1", text: "Rotina" }),
      el(k, "p", "emb-ro-sub", [], { text: ehHoje ? "hoje · " + dataLonga() : dataLonga(data) })
    ]);
  }

  function seletorVisao(k) {
    return el(k, "div", "emb-ro-visao", [["dia", "Dia"], ["mes", "Mês"]].map(function (v) {
      var on = tela.visao === v[0];
      return bt(k, "emb-ro-visao__bt" + (on ? " is-on" : ""), [], function () { tela.visao = v[0]; k.pintar(); }, { "aria-pressed": String(on), text: v[1] });
    }), { role: "group", "aria-label": "visão" });
  }

  function semanaStrip(k, sel, marcados, escolher) {
    var hj = hoje(), dias = semanaDe(sel), temProx = dias[6] < hj;
    var NOMES = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
    function andar(n) { var a = soma(sel, n * 7); escolher(a > hj ? hj : a); }
    var prox = bt(k, "emb-ro-seta emb-ro-seta--dir", [ic(k, "right", 18)], function () { andar(1); }, { "aria-label": "próxima semana" });
    prox.disabled = !temProx;
    return el(k, "div", "emb-ro-semana", [
      bt(k, "emb-ro-seta emb-ro-seta--esq", [ic(k, "left", 18)], function () { andar(-1); }, { "aria-label": "semana anterior" }),
      el(k, "div", "emb-ro-semana__dias", dias.map(function (d, i) {
        var ativo = d === sel;
        var b = bt(k, "emb-ro-dia", [
          el(k, "span", "emb-ro-dia__nome", [], { text: NOMES[i] }),
          el(k, "span", "emb-ro-dia__num" + (ativo ? " is-ativo" : d === hj ? " is-hoje" : ""), [], { text: String(deIso(d).getDate()) }),
          el(k, "span", "emb-ro-ponto" + (marcados[d] ? " is-on" : ""))
        ], function () { escolher(d); }, { "aria-label": dataLonga(d) + (marcados[d] ? ", com registro" : ""), "aria-pressed": String(ativo) });
        b.disabled = d > hj;
        return b;
      })),
      prox
    ]);
  }

  function humorPicker(k, valor, onChange) {
    return el(k, "div", "emb-ro-humor", HUMORES.map(function (h) {
      var ativo = h[0] === valor;
      return bt(k, "emb-ro-humor__bt" + (ativo ? " is-on" : ""), [
        el(k, "span", "emb-ro-humor__cara", [carinha(k, h[0], 30)]),
        el(k, "span", "emb-ro-humor__lbl", [], { text: h[1] })
      ], function () { onChange(ativo ? undefined : h[0]); }, { "aria-pressed": String(ativo) });
    }), { role: "group", "aria-label": "humor" });
  }

  function medida(k, icone, label, controle) {
    return el(k, "div", "emb-ro-medida", [ic(k, icone, 18, 1.9), el(k, "span", "emb-ro-medida__lbl", [], { text: label }), controle]);
  }
  function formataHoras(h) { var t = Math.round(h * 60), m = t % 60; return m ? Math.floor(t / 60) + "h " + m + "min" : (t / 60) + "h"; }
  function formataLitros(l) { return l.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " L"; }
  // − valor +. descer até zero apaga: dia sem registro é diferente de zero
  function contador(k, o) {
    var v = o.valor;
    var menos = bt(k, "emb-ro-cont__bt", [ic(k, "minus", 15)], function () { o.onChange(v !== undefined && v > o.passo ? +(v - o.passo).toFixed(2) : undefined); }, { "aria-label": "diminuir " + o.nome });
    menos.disabled = v === undefined;
    var mais = bt(k, "emb-ro-cont__bt", [ic(k, "plus", 15)], function () { o.onChange(v === undefined ? o.partida : Math.min(o.maximo, +(v + o.passo).toFixed(2))); }, { "aria-label": "aumentar " + o.nome });
    mais.disabled = (v || 0) >= o.maximo;
    return el(k, "div", "emb-ro-cont", [menos,
      el(k, "span", "emb-ro-cont__val", v === undefined ? [el(k, "span", "emb-ro-cont__vazio", [], { text: "—" })] : [], v === undefined ? { "aria-live": "polite" } : { "aria-live": "polite", text: o.formata(v) }),
      mais]);
  }

  function blocoAbre(k, id, titulo, contagem, abertoDeInicio, filhos) {
    if (!(id in tela.abertos)) tela.abertos[id] = abertoDeInicio;
    var aberto = tela.abertos[id];
    var head = bt(k, "emb-ro-bloco__toggle", [
      el(k, "h2", "emb-ro-tit", [], { text: titulo }),
      contagem > 0 ? el(k, "span", "emb-ro-conta", [], { text: String(contagem) }) : null,
      el(k, "span", "emb-ro-chev" + (aberto ? " is-aberto" : ""), [ic(k, "down", 17)])
    ].filter(Boolean), function () { tela.abertos[id] = !aberto; k.pintar(); }, { "aria-expanded": String(aberto) });
    return bloco(k, "emb-ro-bloco--abre", [head, aberto ? el(k, "div", "emb-ro-bloco__corpo", filhos()) : null].filter(Boolean));
  }

  // uma pergunta da Rotina: lista curta de respostas, cada uma removível
  function listaCurta(k, label, apoio, itens, onChange) {
    var inp = campo(k, { placeholder: "escreve aqui", "aria-label": label }, "emb-ro-campo--flex");
    var mais = botaoMais(k, "adicionar em " + label, adicionar, true);
    var feito = false;
    function adicionar() { var v = inp.value.trim(); if (!v || feito) return; feito = true; onChange(itens.concat([v])); }
    inp.addEventListener("input", function () { mais.disabled = !inp.value.trim(); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); adicionar(); } });
    // sair do campo também guarda: ninguém perde o que escreveu por não achar o botão
    inp.addEventListener("blur", adicionar);
    mais.addEventListener("mousedown", function (e) { e.preventDefault(); });
    return el(k, "section", "", [
      rotulo(k, label),
      apoio ? el(k, "p", "emb-ro-apoio", [], { text: apoio }) : null,
      itens.length ? el(k, "ul", "emb-ro-lista", itens.map(function (it, i) {
        return el(k, "li", "emb-ro-lista__it", [
          el(k, "p", "", [], { text: it }),
          bt(k, "emb-ro-x", [ic(k, "x", 15)], function () { onChange(itens.filter(function (_, j) { return j !== i; })); }, { "aria-label": "remover \"" + it + "\"" })
        ]);
      })) : null,
      el(k, "div", "emb-ro-linha", [inp, mais])
    ].filter(Boolean));
  }

  function checkQuadrado(k, feito) { return el(k, "span", "emb-ro-qd" + (feito ? " is-on" : ""), [ic(k, "check", 13, 3)]); }

  // até três tarefas de verdade — marcar aqui marca em Trabalho também
  function tresDoDia(k, r, ehHoje, onSalvar) {
    var w = ws(k), tarefas = (w.quickTasks || []);
    var escolhidas = r.top3.map(function (id) { return tarefas.filter(function (t) { return t.id === id; })[0]; }).filter(Boolean);
    var ids = escolhidas.map(function (t) { return t.id; });
    var abertas = tarefas.filter(function (t) { return !t.feita && ids.indexOf(t.id) < 0; });
    var cabe = escolhidas.length < 3;
    var filhos = [rotulo(k, "As 3 do dia")];
    if (escolhidas.length) {
      filhos.push(el(k, "div", "emb-ro-tres", escolhidas.map(function (t) {
        var marca = bt(k, "emb-ro-tarefa__chk", [el(k, "span", "emb-ro-rd" + (t.feita ? " is-on" : ""), [ic(k, "check", 13, 3)])], function () {
          var on = !t.feita;
          grava(k, { quickTasks: (ws(k).quickTasks || []).map(function (x) { return x.id === t.id ? Object.assign({}, x, { feita: on, feitaEm: on ? hoje() : null }) : x; }) });
          k.pintar();
        }, { "aria-label": (t.feita ? "desmarcar " : "concluir ") + t.titulo });
        return el(k, "div", "emb-ro-tarefa", [marca,
          el(k, "p", "emb-ro-tarefa__tit" + (t.feita ? " is-feita" : ""), [], { text: t.titulo }),
          bt(k, "emb-ro-x", [ic(k, "x", 15)], function () { onSalvar({ top3: ids.filter(function (id) { return id !== t.id; }) }); }, { "aria-label": "tirar \"" + t.titulo + "\" das 3 do dia" })
        ]);
      })));
    }
    if (!ehHoje && !escolhidas.length) filhos.push(el(k, "p", "emb-ro-vazio", [], { text: "nada escolhido nesse dia." }));
    if (ehHoje && cabe) {
      var inp = campo(k, { placeholder: "nova tarefa", "aria-label": "nova tarefa nas 3 do dia" }, "emb-ro-campo--flex");
      var mais = botaoMais(k, "adicionar nas 3 do dia", criar, true);
      function criar() {
        var t = inp.value.trim(); if (!t) return;
        var q = { id: uid(), titulo: t, feita: false, dia: r.data };
        grava(k, { quickTasks: (ws(k).quickTasks || []).concat([q]) });
        onSalvar({ top3: ids.concat([q.id]) });
      }
      inp.addEventListener("input", function () { mais.disabled = !inp.value.trim(); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") criar(); });
      var col = [el(k, "div", "emb-ro-linha", [inp, mais])];
      if (abertas.length) {
        var sel = k.el("select", { class: "emb-ro-campo emb-ro-select", "aria-label": "escolher tarefa existente" },
          [k.el("option", { value: "", text: "ou escolhe uma que já existe" })].concat(abertas.map(function (t) { return k.el("option", { value: t.id, text: t.titulo }); })));
        sel.addEventListener("change", function () { if (sel.value) onSalvar({ top3: ids.concat([sel.value]) }); });
        col.push(sel);
      }
      filhos.push(el(k, "div", "emb-ro-col", col));
    }
    return el(k, "section", "", filhos);
  }

  function decisoes(k, r, onSalvar) {
    var lista = r.decisoes, feito = false;
    var inp = campo(k, { placeholder: "uma decisão pra tomar", "aria-label": "nova decisão" }, "emb-ro-campo--top");
    function criar() { var t = inp.value.trim(); if (!t || feito) return; feito = true; onSalvar({ decisoes: lista.concat([{ id: uid(), texto: t, feito: false }]) }); }
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") criar(); });
    inp.addEventListener("blur", criar);
    return el(k, "section", "", [
      rotulo(k, "Decisões de hoje"),
      el(k, "ul", "emb-ro-decisoes", lista.map(function (d) {
        return el(k, "li", "emb-ro-decisao", [
          bt(k, "emb-ro-decisao__bt", [checkQuadrado(k, d.feito), el(k, "span", "emb-ro-decisao__txt" + (d.feito ? " is-feita" : ""), [], { text: d.texto })],
            function () { onSalvar({ decisoes: lista.map(function (x) { return x.id === d.id ? Object.assign({}, x, { feito: !x.feito }) : x; }) }); },
            { role: "checkbox", "aria-checked": String(!!d.feito) }),
          bt(k, "emb-ro-x", [ic(k, "x", 15)], function () { onSalvar({ decisoes: lista.filter(function (x) { return x.id !== d.id; }) }); }, { "aria-label": "remover \"" + d.texto + "\"" })
        ]);
      })),
      inp
    ]);
  }

  /* ------------------------------------------------ hábitos (HabitosGrade.tsx) */
  var SUGESTOES = [["meditação", "Saúde"], ["movimento", "Saúde"], ["caminhada", "Saúde"], ["leitura", "Pessoal"], ["escrever", "Pessoal"], ["estudos", "Pessoal"], ["orações", "Pessoal"], ["hobby", "Pessoal"]];
  var PILARES = ["Pessoal", "Trabalho", "Relacionamento", "Finanças", "Saúde"];
  function habitosGrade(k, data) {
    var w = ws(k), todos = habitos(w);
    // quem chega sem hábito nenhum fica montando até dizer "Pronto"
    if (tela.comecando === null) tela.comecando = todos.length === 0;
    var editando = tela.editando;
    var lista = todos; // sem agenda de dias no Embalo: todo hábito ativo vale pro dia
    var feitos = lista.filter(function (h) { return feitoEm(h, data); }).length;
    var sugestoes = SUGESTOES.filter(function (s) { return !todos.some(function (h) { return String(h.nome).toLowerCase() === s[0]; }); });
    var montando = editando || tela.comecando || todos.length === 0;

    var dir = [];
    if (!editando && lista.length) dir.push(el(k, "span", "emb-ro-conta-txt", [], { text: feitos + " de " + lista.length }));
    if (todos.length) dir.push(bt(k, "emb-ro-editar", [], function () { tela.editando = !montando; tela.comecando = false; k.pintar(); }, { text: montando ? "Pronto" : "Editar" }));

    var filhos = [el(k, "div", "emb-ro-hab__head", [el(k, "h2", "emb-ro-tit", [], { text: "Hábitos" }), el(k, "div", "emb-ro-hab__dir", dir)])];
    if (lista.length) {
      filhos.push(el(k, "ul", "emb-ro-hab__grade", lista.map(function (h) {
        var f = feitoEm(h, data);
        var circ = el(k, "span", "emb-ro-hab__circ" + (f && !editando ? " is-on" : ""), [ic(k, iconeHabito(h.nome), 22, 1.8),
          editando ? el(k, "span", "emb-ro-hab__arq", [ic(k, "x", 12, 3)]) : null].filter(Boolean));
        var attrs = { "aria-label": editando ? "arquivar " + h.nome : h.nome };
        if (!editando) attrs["aria-pressed"] = String(f);
        return el(k, "li", "", [bt(k, "emb-ro-hab__bt", [circ, el(k, "span", "emb-ro-hab__nome", [], { text: h.nome })], function () {
          if (editando) arquivarHabito(k, h.id); else toggleHabito(k, h.id, data);
          k.pintar();
        }, attrs)]);
      })));
    }
    if (todos.length && !lista.length) filhos.push(el(k, "p", "emb-ro-vazio emb-ro-mt", [], { text: "nenhum hábito previsto pra esse dia." }));
    if (editando) filhos.push(el(k, "p", "emb-ro-nota emb-ro-mt", [], { text: "tocar arquiva o hábito. o histórico dele continua guardado." }));
    if (montando) {
      var monta = [];
      if (sugestoes.length) monta.push(el(k, "div", "emb-ro-sugs", sugestoes.map(function (s) {
        return bt(k, "emb-ro-sug", [ic(k, "plus", 13), document.createTextNode(" " + s[0])], function () { addHabito(k, s[0], s[1]); k.pintar(); });
      })));
      var inp = campo(k, { placeholder: "outro hábito", "aria-label": "nome do novo hábito", value: tela.novoHab }, "emb-ro-campo--flex");
      var mais = botaoMais(k, "criar hábito", criar, !tela.novoHab.trim());
      function criar() { var t = inp.value.trim(); if (!t) return; tela.novoHab = ""; addHabito(k, t, tela.area); k.pintar(); }
      inp.addEventListener("input", function () { tela.novoHab = inp.value; mais.disabled = !inp.value.trim(); });
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") criar(); });
      var sel = k.el("select", { class: "emb-ro-campo emb-ro-select emb-ro-select--area", "aria-label": "área do hábito" }, PILARES.map(function (p) { var o = k.el("option", { value: p, text: p }); if (p === tela.area) o.selected = true; return o; }));
      sel.addEventListener("change", function () { tela.area = sel.value; });
      monta.push(el(k, "div", "emb-ro-linha", [inp, sel, mais]));
      filhos.push(el(k, "div", "emb-ro-hab__monta", monta));
    }
    return bloco(k, "", filhos);
  }

  /* ------------------------------------------------ mês (RotinaMes.tsx) */
  function rotinaMes(k, sel, marcados, abrirDia) {
    var w = ws(k), hj = hoje();
    if (!tela.mes) { var d0 = deIso(sel); tela.mes = new Date(d0.getFullYear(), d0.getMonth(), 1); }
    var ano = tela.mes.getFullYear(), num = tela.mes.getMonth();
    var n = new Date(ano, num + 1, 0).getDate(), dias = [];
    for (var i = 1; i <= n; i++) dias.push(iso(new Date(ano, num, i)));
    var vazios = (tela.mes.getDay() + 6) % 7;
    var mb = w.moodByDay || {};
    var ehMesAtual = dias[0].slice(0, 7) === hj.slice(0, 7);
    var titulo = MESES[num] + " de " + ano;
    var prox = bt(k, "emb-ro-seta emb-ro-seta--mes", [ic(k, "right", 18)], function () { tela.mes = new Date(ano, num + 1, 1); k.pintar(); }, { "aria-label": "próximo mês" });
    prox.disabled = ehMesAtual;
    var grade = ["S", "T", "Q", "Q", "S", "S", "D"].map(function (l) { return el(k, "span", "emb-ro-mes__sem", [], { text: l, "aria-hidden": "true" }); });
    for (var v = 0; v < vazios; v++) grade.push(el(k, "span"));
    dias.forEach(function (d) {
      var hm = Number(mb[d]) || 0;
      var b = bt(k, "emb-ro-mes__dia" + (hm ? " is-h" + hm : "") + (d === hj ? " is-hoje" : ""), [
        el(k, "span", "emb-ro-mes__num", [], { text: String(deIso(d).getDate()) }),
        el(k, "span", "emb-ro-mes__marca", [hm ? carinha(k, hm, 18) : el(k, "span", "emb-ro-ponto" + (marcados[d] ? " is-on" : ""))])
      ], function () { abrirDia(d); }, { "aria-label": dataLonga(d) + (hm ? ", humor " + rotuloHumor(hm) : "") });
      b.disabled = d > hj;
      grade.push(b);
    });
    var out = [bloco(k, "emb-ro-bloco--mes", [
      el(k, "div", "emb-ro-mes__head", [
        bt(k, "emb-ro-seta emb-ro-seta--mes", [ic(k, "left", 18)], function () { tela.mes = new Date(ano, num - 1, 1); k.pintar(); }, { "aria-label": "mês anterior" }),
        el(k, "h2", "emb-ro-tit emb-ro-mes__tit", [], { text: titulo.charAt(0).toUpperCase() + titulo.slice(1) }),
        prox
      ]),
      el(k, "div", "emb-ro-mes__grade", grade)
    ])];
    habitos(w).forEach(function (h) {
      var rs = resumoHabito(h, dias);
      out.push(bloco(k, "", [
        el(k, "div", "emb-ro-mhab__head", [ic(k, iconeHabito(h.nome), 17), el(k, "h3", "emb-ro-mhab__nome", [], { text: h.nome }),
          el(k, "span", "emb-ro-conta-txt", [], { text: rs.previstos ? rs.feitos + " de " + rs.previstos : "sem dias ainda" })]),
        el(k, "div", "emb-ro-mhab__barra", dias.map(function (d) { return el(k, "span", feitoEm(h, d) ? "is-on" : ""); }), { "aria-hidden": "true" })
      ]));
    });
    return out;
  }

  /* ------------------------------------------------ tela */
  function view(k) {
    var w = ws(k), hj = hoje();
    if (tela.dia && tela.dia > hj) tela.dia = null;
    var data = tela.dia || hj, ehHoje = data === hj;
    // trocar de dia zera blocos abertos (a key={data} do Ether)
    if (tela.chaveAbertos !== data) { tela.abertos = {}; tela.chaveAbertos = data; }
    var r = registroDe(w, data);
    var salva = function (patch) { salvar(k, data, patch); k.pintar(); };
    var marcados = diasMarcados(w);
    var escolher = function (d) { tela.dia = d === hj ? null : d; k.pintar(); };

    var out = [header(k, ehHoje, data), seletorVisao(k)];
    if (tela.visao === "mes") {
      out = out.concat(rotinaMes(k, data, marcados, function (d) { tela.dia = d === hj ? null : d; tela.visao = "dia"; k.pintar(); }));
      return [el(k, "div", "emb-ro", out)];
    }
    tela.mes = null;
    var noComeco = (r.prioridade ? 1 : 0) + r.top3.length + r.decisoes.length + r.pensamentos.length + r.evitando.length;
    var noFim = r.cabeca.length + r.gratidao.length + r.sentimento.length + r.vitorias.length + r.tempo.length;
    var hora = new Date().getHours();

    var acordou = campo(k, { type: "time", "aria-label": "acordei às", value: r.acordou || "" }, "emb-ro-campo--hora");
    acordou.addEventListener("change", function () { salva({ acordou: acordou.value || undefined }); });

    out.push(semanaStrip(k, data, marcados, escolher));
    out.push(bloco(k, "emb-ro-bloco--pad", [
      el(k, "h2", "emb-ro-tit emb-ro-mb", [], { text: ehHoje ? "Como você tá?" : "Como foi esse dia?" }),
      humorPicker(k, r.humor, function (humor) { salva({ humor: humor }); })
    ]));
    out.push(bloco(k, "emb-ro-bloco--medidas", [
      medida(k, "sunrise", "Acordei às", acordou),
      medida(k, "moon", "Sono", contador(k, { nome: "sono", valor: r.sonoH, passo: 0.5, partida: 7, maximo: 24, formata: formataHoras, onChange: function (v) { salva({ sonoH: v }); } })),
      medida(k, "droplet", "Água", contador(k, { nome: "água", valor: r.aguaL, passo: 0.25, partida: 0.25, maximo: 20, formata: formataLitros, onChange: function (v) { salva({ aguaL: v }); } }))
    ]));
    out.push(habitosGrade(k, data));
    out.push(blocoAbre(k, "comeco", "Começo do dia", noComeco, ehHoje && hora < 12, function () {
      var pri = campo(k, { placeholder: "uma coisa só", value: r.prioridade || "" }, "emb-ro-campo--top");
      pri.addEventListener("change", function () { salva({ prioridade: pri.value.trim() || undefined }); });
      return [
        el(k, "label", "emb-ro-label", [el(k, "span", "emb-ro-rotulo", [], { text: "Prioridade do dia" }), pri]),
        tresDoDia(k, r, ehHoje, salva),
        decisoes(k, r, salva),
        listaCurta(k, "Pensamentos", null, r.pensamentos, function (v) { salva({ pensamentos: v }); }),
        listaCurta(k, "Tem algo que estou evitando? Por quê?", "dar nome já baixa o barulho.", r.evitando, function (v) { salva({ evitando: v }); })
      ];
    }));
    out.push(blocoAbre(k, "fim", "Fim do dia", noFim, ehHoje && hora >= 18, function () {
      return [
        listaCurta(k, "O que ficou na cabeça", null, r.cabeca, function (v) { salva({ cabeca: v }); }),
        listaCurta(k, "Gratidão", null, r.gratidao, function (v) { salva({ gratidao: v }); }),
        listaCurta(k, "Como me senti", null, r.sentimento, function (v) { salva({ sentimento: v }); }),
        listaCurta(k, "Vitórias", null, r.vitorias, function (v) { salva({ vitorias: v }); }),
        listaCurta(k, "O que mais tomou meu tempo", null, r.tempo, function (v) { salva({ tempo: v }); })
      ];
    }));
    out.push(el(k, "p", "emb-ro-rodape", [], { text: "salva sozinho. preencher tudo não é obrigatório." }));
    return [el(k, "div", "emb-ro", out)];
  }

  // o card "hábitos da semana" do Início lê daqui: mesma lista, mesmo toque, mesmo ícone
  EMB.rotina = { habitos: habitos, toggleHabito: toggleHabito, iconeHabito: function (k, nome, size) { return ic(k, iconeHabito(nome), size || 18, 1.8); }, semanaDe: semanaDe };
  EMB.registrar("rotina", function (k) { return view(k); });
})();

// cuida: leitor de markdown para artefatos .md da área de clientes.
// Monta DOM com createElement/textContent (nunca innerHTML), então texto do arquivo não vira HTML nem script.
// Cobre o que os documentos da Cuida usam: títulos, parágrafos, listas (com aninhamento e caixinhas), tabelas, citação, código, régua, negrito, itálico, código em linha e link http(s)/mailto.
// Frontmatter (--- no topo) é ignorado; [[wikilink]] vira texto simples.
(function () {
  "use strict";
  var el = window.CUIDA_UTIL.el;

  function linkSeguro(u) { return /^(https?:\/\/|mailto:)/i.test(u) ? u : null; }

  /* inline: devolve lista de nós */
  function inline(s) {
    var out = [], re = /(`+)([\s\S]+?)\1|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|\*([^\s*][^*]*?)\*|(?:^|\b)_([^\s_][^_]*?)_(?=\b|$)|\[\[([^\]]+)\]\]|\[([^\]]+)\]\(([^)\s]+)\)/g;
    var i = 0, m;
    s = s.replace(/\\([*_`\[\]()#>|-])/g, "$1");
    while ((m = re.exec(s))) {
      if (m.index > i) out.push(document.createTextNode(s.slice(i, m.index)));
      if (m[2] != null) out.push(el("code", { text: m[2].trim() }));
      else if (m[3] != null || m[4] != null) out.push(el("strong", {}, inline(m[3] != null ? m[3] : m[4])));
      else if (m[5] != null || m[6] != null) out.push(el("em", {}, inline(m[5] != null ? m[5] : m[6])));
      else if (m[7] != null) out.push(document.createTextNode(m[7].split("|").pop()));
      else {
        var u = linkSeguro(m[9]);
        out.push(u ? el("a", { href: u, rel: "noopener noreferrer", target: "_blank" }, inline(m[8])) : document.createTextNode(m[8]));
      }
      i = re.lastIndex;
    }
    if (i < s.length) out.push(document.createTextNode(s.slice(i)));
    return out;
  }

  function celulas(l) { return l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(function (c) { return c.trim().replace(/\\\|/g, "|"); }); }
  var ehSep = function (l) { return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l) && l.indexOf("-") >= 0; };
  var ehTabela = function (l, prox) { return l.indexOf("|") >= 0 && prox != null && ehSep(prox); };
  var ehItem = function (l) { return /^(\s*)([-*+]|\d+[.)])\s+/.test(l); };

  function render(texto) {
    var raiz = el("div", { class: "md" });
    var linhas = String(texto).replace(/\r\n?/g, "\n").split("\n");
    var i = 0;
    if (linhas[0] && linhas[0].trim() === "---") {
      var f = 1; while (f < linhas.length && linhas[f].trim() !== "---") f++;
      if (f < linhas.length) i = f + 1;
    }

    function lista(indentBase) {
      var primeiro = /^\s*\d/.test(linhas[i]);
      var ul = el(primeiro ? "ol" : "ul", {});
      while (i < linhas.length && ehItem(linhas[i])) {
        var m = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/.exec(linhas[i]);
        var ind = m[1].replace(/\t/g, "    ").length;
        if (ind < indentBase) break;
        if (ind > indentBase) { var ultimo = ul.lastChild; var sub = lista(ind); if (ultimo) ultimo.appendChild(sub); else ul.appendChild(el("li", {}, [sub])); continue; }
        var t = m[3], caixa = /^\[( |x|X)\]\s+/.exec(t), li = el("li", {});
        if (caixa) { t = t.slice(caixa[0].length); li.className = "md__tarefa"; li.appendChild(el("span", { class: "md__caixa", "aria-hidden": "true", text: caixa[1] === " " ? "☐" : "☑" })); li.appendChild(el("span", { class: "sr", text: caixa[1] === " " ? "pendente: " : "feito: " })); }
        i++;
        // continuação da mesma linha de item (linha seguinte recuada que não é item)
        while (i < linhas.length && linhas[i].trim() && !ehItem(linhas[i]) && /^\s{2,}/.test(linhas[i])) { t += " " + linhas[i].trim(); i++; }
        inline(t).forEach(function (n) { li.appendChild(n); });
        ul.appendChild(li);
      }
      return ul;
    }

    while (i < linhas.length) {
      var l = linhas[i];
      if (!l.trim()) { i++; continue; }
      var m;
      if ((m = /^```/.exec(l))) {
        var cod = []; i++;
        while (i < linhas.length && !/^```/.test(linhas[i])) { cod.push(linhas[i]); i++; }
        i++; raiz.appendChild(el("pre", {}, [el("code", { text: cod.join("\n") })])); continue;
      }
      if ((m = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(l))) {
        var nivel = Math.min(m[1].length + 1, 6);   // o h1 da página é o título do artefato
        raiz.appendChild(el("h" + nivel, {}, inline(m[2]))); i++; continue;
      }
      if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { raiz.appendChild(el("hr", {})); i++; continue; }
      if (ehTabela(l, linhas[i + 1])) {
        var cab = celulas(l), alinha = celulas(linhas[i + 1]).map(function (c) { return /^:-*:$/.test(c) ? "center" : /-:$/.test(c) ? "right" : ""; });
        i += 2;
        var thead = el("thead", {}, [el("tr", {}, cab.map(function (c, k) { return el("th", { scope: "col" }, inline(c)); }))]);
        var tbody = el("tbody", {});
        while (i < linhas.length && linhas[i].trim() && linhas[i].indexOf("|") >= 0) {
          tbody.appendChild(el("tr", {}, celulas(linhas[i]).map(function (c) { return el("td", {}, inline(c)); }))); i++;
        }
        raiz.appendChild(el("div", { class: "md__tabela", tabindex: "0", role: "region", "aria-label": "tabela" }, [el("table", {}, [thead, tbody])])); continue;
      }
      if (/^\s*>/.test(l)) {
        var q = [];
        while (i < linhas.length && /^\s*>/.test(linhas[i])) { q.push(linhas[i].replace(/^\s*>\s?/, "")); i++; }
        var bq = el("blockquote", {}); var sub = render(q.join("\n")); while (sub.firstChild) bq.appendChild(sub.firstChild);
        raiz.appendChild(bq); continue;
      }
      if (ehItem(l)) { raiz.appendChild(lista(/^(\s*)/.exec(l)[1].replace(/\t/g, "    ").length)); continue; }
      var par = [];
      while (i < linhas.length && linhas[i].trim() && !/^(#{1,6}\s|```|\s*>|\s*([-*_])(\s*\2){2,}\s*$)/.test(linhas[i]) && !ehItem(linhas[i]) && !ehTabela(linhas[i], linhas[i + 1])) { par.push(linhas[i].trim()); i++; }
      if (!par.length) { par.push(l.trim()); i++; }
      raiz.appendChild(el("p", {}, inline(par.join(" "))));
    }
    return raiz;
  }

  window.CUIDA_MD = { render: render };
})();

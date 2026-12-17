// cuida: ícones SVG inline para os apps (sistemas) da área de clientes.
// Traço 2px, 24x24, cor herdada (currentColor), montados via DOM (sem innerHTML).
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  var ICONES = {
    painel: {
      rotulo: "Painel",
      formas: [
        ["rect", { x: "3", y: "3", width: "7", height: "9", rx: "1.5" }],
        ["rect", { x: "14", y: "3", width: "7", height: "5", rx: "1.5" }],
        ["rect", { x: "14", y: "12", width: "7", height: "9", rx: "1.5" }],
        ["rect", { x: "3", y: "16", width: "7", height: "5", rx: "1.5" }]
      ]
    },
    calendario: {
      rotulo: "Calendário",
      formas: [
        ["rect", { x: "3", y: "5", width: "18", height: "16", rx: "2" }],
        ["line", { x1: "16", y1: "3", x2: "16", y2: "7" }],
        ["line", { x1: "8", y1: "3", x2: "8", y2: "7" }],
        ["line", { x1: "3", y1: "11", x2: "21", y2: "11" }]
      ]
    },
    mensagens: {
      rotulo: "Mensagens",
      formas: [
        ["path", { d: "M4 5h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 17H9l-5 4V6.5A1.5 1.5 0 0 1 5.5 5z" }],
        ["line", { x1: "8", y1: "10", x2: "16", y2: "10" }],
        ["line", { x1: "8", y1: "13.5", x2: "13", y2: "13.5" }]
      ]
    },
    agentes: {
      rotulo: "Agentes",
      formas: [
        ["rect", { x: "4", y: "7", width: "16", height: "12", rx: "2.5" }],
        ["line", { x1: "12", y1: "3", x2: "12", y2: "7" }],
        ["circle", { cx: "9.5", cy: "13", r: "1.25" }],
        ["circle", { cx: "14.5", cy: "13", r: "1.25" }]
      ]
    },
    planilha: {
      rotulo: "Planilha",
      formas: [
        ["rect", { x: "3", y: "4", width: "18", height: "16", rx: "2" }],
        ["line", { x1: "3", y1: "10", x2: "21", y2: "10" }],
        ["line", { x1: "3", y1: "15", x2: "21", y2: "15" }],
        ["line", { x1: "10", y1: "10", x2: "10", y2: "20" }]
      ]
    },
    estrela: {
      rotulo: "Estrela",
      formas: [
        ["path", { d: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3z" }]
      ]
    },
    pasta: {
      rotulo: "Pasta",
      formas: [
        ["path", { d: "M3 7a2 2 0 0 1 2-2h4.5l2 2.5H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" }]
      ]
    },
    link: {
      rotulo: "Link",
      formas: [
        ["path", { d: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5" }],
        ["path", { d: "M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1.5-1.5" }]
      ]
    }
  };

  function cria(nome, tamanho) {
    var def = ICONES[nome] || ICONES.painel;
    var s = tamanho || 22;
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(s));
    svg.setAttribute("height", String(s));
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    def.formas.forEach(function (f) {
      var no = document.createElementNS(NS, f[0]);
      Object.keys(f[1]).forEach(function (k) { no.setAttribute(k, f[1][k]); });
      svg.appendChild(no);
    });
    return svg;
  }

  window.CUIDA_ICONES = {
    chaves: Object.keys(ICONES),
    rotulo: function (k) { return (ICONES[k] && ICONES[k].rotulo) || k; },
    cria: cria
  };
})();

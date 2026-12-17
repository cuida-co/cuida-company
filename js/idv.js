/* cuida: movimento da camada IDV. Sobe e aparece uma vez, filete do rótulo se desenha, faixa de palavras com scroll.
   Sem movimento (prefers-reduced-motion) ou sem IntersectionObserver: nada anima e tudo fica visível. */
(function () {
  "use strict";
  var reduz = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---- revelação ao rolar ---- */
  if (!reduz && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".sec__rotulo").forEach(function (el) { io.observe(el); });
    $$(".escada__item, .passo, .faz__bloco, .prod__perfis li").forEach(function (el, i) {
      el.classList.add("reveal"); el.style.setProperty("--d", ((i % 4) * 70) + "ms"); io.observe(el);
    });
  } else {
    $$(".sec__rotulo").forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- faixa de palavras ---- */
  var reel = $("#reel"); if (!reel) return;
  var linhas = $$(".reel-linha", reel), topo = $("#topo");
  var dirs = [-1, 1, -1, 1], foco = [.30, .56, .22, .46];
  var centros = [], larg = [], ult = [], stageH = 0, raf = 0;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  reel.classList.add("js");
  if (reduz) reel.classList.add("estatico");

  function mede() {
    centros = linhas.map(function (l) { return $$("span", l).map(function (s) { return s.offsetLeft + s.offsetWidth / 2; }); });
    larg = linhas.map(function (l) { return l.scrollWidth; });
    stageH = $(".reel-stage", reel).offsetHeight;
    reel.style.height = reel.classList.contains("estatico") ? "" : (stageH + Math.round(innerHeight * .7)) + "px";   // rolagem curta
  }
  function desenha(forca) {
    var rect = reel.getBoundingClientRect(), topoH = topo ? topo.offsetHeight : 72;
    var total = Math.max(1, rect.height - stageH), ant = innerHeight * .5;   // começa a andar um pouco antes de grudar
    var p = forca != null ? forca : clamp((topoH + ant - rect.top) / (total + ant), 0, 1);
    var W = innerWidth, margem = Math.max(16, W * .04);
    linhas.forEach(function (l, i) {
      var trav = Math.max(0, larg[i] - W + margem * 2);
      var x = dirs[i] < 0 ? margem - p * trav : margem - (1 - p) * trav;
      l.style.transform = "translate3d(" + x + "px,0,0)";
      var alvo = W * foco[i], melhor = 0, d = 1e9;
      centros[i].forEach(function (c, j) { var dd = Math.abs(x + c - alvo); if (dd < d) { d = dd; melhor = j; } });
      if (ult[i] !== melhor) { ult[i] = melhor; $$("span", l).forEach(function (s, j) { s.classList.toggle("on", j === melhor); }); }
    });
  }
  function inicia() { mede(); desenha(reduz ? .6 : null); }
  addEventListener("scroll", function () { if (reel.classList.contains("estatico")) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { desenha(); }); }, { passive: true });
  addEventListener("resize", function () { mede(); desenha(reel.classList.contains("estatico") ? 1 : null); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(inicia);
  inicia();
})();

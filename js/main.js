/* cuida — comportamento. Tudo aqui é melhoria: sem JS a página continua legível e clicável. */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- coração com olho ---------- */
  var heart = document.getElementById("heart");
  var iris = document.getElementById("iris");
  var eye = document.getElementById("olho");

  if (heart && iris && eye) {
    // alcance da pupila dentro do olho, em unidades do SVG (viewBox ~114). Ela é desenhada um pouco à direita e
    // abaixo da pálpebra, então o alcance é assimétrico: sobe pouco, desce mais, vai mais para a esquerda do que para a direita.
    var RX = 8, LX = 14, UP = 1.5, DOWN = 5;
    var raf = 0, pending = null;

    function look(x, y) {
      iris.style.transform = "translate(" + x.toFixed(2) + "px," + y.toFixed(2) + "px)";
    }
    function lookAt(clientX, clientY) {
      var r = heart.getBoundingClientRect();
      var cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.46;   // centro do olho dentro do símbolo
      var dx = clientX - cx, dy = clientY - cy;
      var dist = Math.hypot(dx, dy) || 1;
      var pull = Math.min(1, dist / 260);   // quanto mais perto do olho, mais devagar ele se desloca
      var ux = (dx / dist) * pull, uy = (dy / dist) * pull;
      look(ux > 0 ? ux * RX : ux * LX, uy > 0 ? uy * DOWN : uy * UP);
    }
    function blink() {
      eye.classList.remove("is-blink");
      void eye.getBoundingClientRect();     // reinicia a animação
      eye.classList.add("is-blink");
    }
    eye.addEventListener("animationend", function () { eye.classList.remove("is-blink"); });

    function setup() {
      if (reduced.matches) { look(0, 0); return; }

      // desktop: o olho acompanha o cursor, com leve atraso vindo da transição CSS
      window.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        pending = e;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0; if (pending) lookAt(pending.clientX, pending.clientY);
        });
      }, { passive: true });

      // toque: o coração reage ao toque, uma vez por toque, sem loop
      heart.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "mouse") return;
        lookAt(e.clientX, e.clientY);
        blink();
        window.setTimeout(function () { look(0, 0); }, 900);
      });

      // desktop: pisca de vez em quando, em intervalos irregulares, e só enquanto o coração está na tela. Às vezes pisca duas vezes.
      if (window.matchMedia("(hover: hover)").matches && "IntersectionObserver" in window) {
        var onScreen = false, idleTimer = 0;
        new IntersectionObserver(function (entries) { onScreen = entries[0].isIntersecting; }).observe(heart);
        var idle = function () {
          idleTimer = window.setTimeout(function () {
            if (onScreen && !document.hidden) {
              blink();
              if (Math.random() < 0.25) window.setTimeout(blink, 420);
            }
            idle();
          }, 3500 + Math.random() * 4500);
        };
        idle();
      }

      // entrada (só onde não há cursor): ao aparecer, olha para um lado, para o outro, volta ao centro e pisca. Só uma vez.
      if ("IntersectionObserver" in window && window.matchMedia("(hover: none)").matches) {
        var greeted = false;
        var io = new IntersectionObserver(function (entries) {
          if (greeted || !entries[0].isIntersecting) return;
          greeted = true; io.disconnect();
          window.setTimeout(function () { look(RX, 1); }, 350);
          window.setTimeout(function () { look(-LX, 1); }, 1000);
          window.setTimeout(function () { look(0, 0); blink(); }, 1650);
        }, { threshold: 0.6 });
        io.observe(heart);
      }
    }
    setup();
  }

  /* ---------- acordeão de iniciativas ---------- */
  var bands = document.getElementById("bands");
  var items = bands ? Array.prototype.slice.call(bands.querySelectorAll(".band")) : [];
  var accordionMQ = window.matchMedia("(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)");
  var hoverTimer = 0;

  function open(band) {
    items.forEach(function (b) {
      var on = b === band;
      b.classList.toggle("is-open", on);
      var btn = b.querySelector(".band__toggle");
      if (btn) btn.setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  var handlers = [];
  function enhance() {
    if (bands.classList.contains("is-accordion")) return;
    bands.classList.add("is-accordion");
    items.forEach(function (band) {
      var title = band.querySelector(".band__title");
      var panel = band.querySelector(".band__panel");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "band__toggle";
      btn.setAttribute("aria-controls", panel.id);
      while (title.firstChild) btn.appendChild(title.firstChild);
      title.appendChild(btn);

      var onEnter = function () { window.clearTimeout(hoverTimer); hoverTimer = window.setTimeout(function () { open(band); }, 80); };
      var onLeave = function () { window.clearTimeout(hoverTimer); };
      var onFocus = function () { open(band); };
      var onClick = function () { open(band); };
      band.addEventListener("mouseenter", onEnter);
      band.addEventListener("mouseleave", onLeave);
      band.addEventListener("focusin", onFocus);
      btn.addEventListener("click", onClick);
      handlers.push([band, btn, onEnter, onLeave, onFocus, onClick]);
    });
    var fromHash = items.filter(function (b) { return "#" + b.id === window.location.hash; })[0];
    open(fromHash || items[0]);
  }

  function destroy() {
    if (!bands.classList.contains("is-accordion")) return;
    handlers.forEach(function (h) {
      var band = h[0], btn = h[1];
      band.removeEventListener("mouseenter", h[2]);
      band.removeEventListener("mouseleave", h[3]);
      band.removeEventListener("focusin", h[4]);
      var title = band.querySelector(".band__title");
      while (btn.firstChild) title.appendChild(btn.firstChild);
      title.removeChild(btn);
    });
    handlers = [];
    items.forEach(function (b) { b.classList.remove("is-open"); });
    bands.classList.remove("is-accordion");
  }

  function sync() { if (accordionMQ.matches) enhance(); else destroy(); }
  if (bands) {
    sync();
    if (accordionMQ.addEventListener) accordionMQ.addEventListener("change", sync);
    else if (accordionMQ.addListener) accordionMQ.addListener(sync);

    // links do rodapé para uma faixa (#embalo-pro etc.) abrem a faixa
    window.addEventListener("hashchange", function () {
      if (!bands.classList.contains("is-accordion")) return;
      var target = items.filter(function (b) { return "#" + b.id === window.location.hash; })[0];
      if (target) open(target);
    });
  }

  /* ---------- entrada suave de seção, uma vez ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if ("IntersectionObserver" in window && !reduced.matches) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); ro.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -4% 0px" });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- cabeçalho: some ao descer, volta ao subir ---------- */
  var top = document.getElementById("topo");
  if (top && !reduced.matches) {
    var lastY = window.scrollY, ticking = false;
    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, delta = y - lastY;
        if (Math.abs(delta) > 6) {
          top.classList.toggle("is-hidden", delta > 0 && y > 120 && !top.contains(document.activeElement));
          lastY = y;
        }
        ticking = false;
      });
    }, { passive: true });
    top.addEventListener("focusin", function () { top.classList.remove("is-hidden"); });
  }
})();

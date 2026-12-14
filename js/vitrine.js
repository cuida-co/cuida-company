// cuida: vitrine "comece por aqui". Abas acessíveis (clique e setas).
(function () {
  var abas = Array.prototype.slice.call(document.querySelectorAll('.vit__aba'));
  if (!abas.length) return;
  function ativa(aba, foco) {
    abas.forEach(function (a) {
      var on = a === aba;
      a.setAttribute('aria-selected', on ? 'true' : 'false');
      a.tabIndex = on ? 0 : -1;
      document.getElementById(a.getAttribute('aria-controls')).hidden = !on;
    });
    if (foco) aba.focus();
  }
  abas.forEach(function (a, i) {
    a.addEventListener('click', function () { ativa(a); });
    a.addEventListener('keydown', function (e) {
      var d = (e.key === 'ArrowDown' || e.key === 'ArrowRight') ? 1 : (e.key === 'ArrowUp' || e.key === 'ArrowLeft') ? -1 : 0;
      if (d) { e.preventDefault(); ativa(abas[(i + d + abas.length) % abas.length], true); }
    });
  });
  ativa(abas[0]);
})();

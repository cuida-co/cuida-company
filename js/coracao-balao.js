/* cuida: coração-balão da abertura.
   Um coração inflado e brilhante, em 3D de verdade, que quica pelas paredes da primeira dobra como o logo do DVD.
   Clicou, estoura e espalha mini-corações pela tela; uns segundos depois entra outro.

   Sem biblioteca: o site não tem dependência, então o 3D é WebGL cru (uma malha, um shader). A forma é a mesma curva
   do símbolo da marca, inflada: duas folhas espelhadas que se encontram na borda. A cor sai do token --cor-destaque.
   É melhoria pura e decorativa: sem JS, sem WebGL ou com "reduzir movimento" ele simplesmente não existe. */
(function () {
  "use strict";

  var hero = document.querySelector(".hero");
  if (!hero) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;

  var TAU = Math.PI * 2;
  var VELOCIDADE = 190;   // px por segundo, no estilo DVD
  var VOLTA_EM = 3.2;     // segundos até entrar outro coração
  var N_MINI = 46;        // mini-corações por estouro
  var TOPO_FIXO = 56;     // altura do cabeçalho fixo (3.5rem): o coração quica por baixo dele

  /* ---------- cor: vem dos tokens, nunca escrita aqui ---------- */
  function token(nome, reserva) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim(), m;
    if ((m = /^#([0-9a-f]{6})$/i.exec(v))) {
      return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    }
    if ((m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v))) {
      return [parseInt(m[1] + m[1], 16), parseInt(m[2] + m[2], 16), parseInt(m[3] + m[3], 16)];
    }
    if ((m = /^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i.exec(v))) return [+m[1], +m[2], +m[3]];
    return reserva;
  }
  var VERMELHO = token("--cor-destaque", [168, 22, 22]);
  var TINTA = token("--cor-texto", [10, 10, 10]);

  /* ---------- a malha: o coração da marca, inflado ---------- */
  function malha() {
    var N = 192, R = 44, ALTURA = 0.5;
    var DESLOC = 2.5;                  // centra a caixa da curva na origem
    var cx = 0, cy = (1 + DESLOC) / 17; // as fatias saem deste ponto, de dentro do coração
    var borda = [], i, j;
    for (i = 0; i < N; i++) {
      var t = (i / N) * TAU, s = Math.sin(t);
      var x = 16 * s * s * s;
      var y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      borda.push([x / 17, (y + DESLOC) / 17]);
    }

    var pos = new Float32Array(2 * (R + 1) * N * 3);
    var k = 0;
    for (var lado = 1; lado >= -1; lado -= 2) {
      for (i = 0; i <= R; i++) {
        var f = Math.sin((i / R) * Math.PI / 2);                       // mais fatias perto da borda, onde a curva fecha
        var h = ALTURA * Math.sqrt(Math.max(0, 1 - Math.pow(f, 2.2))); // perfil de almofada cheia de ar
        for (j = 0; j < N; j++) {
          pos[k++] = cx + f * (borda[j][0] - cx);
          pos[k++] = cy + f * (borda[j][1] - cy);
          pos[k++] = lado * h;
        }
      }
    }
    var vid = function (l, a, b) { return ((l * (R + 1) + a) * N + (b % N)) * 3; };

    /* descobre o sentido das faces olhando uma da frente: a normal dela tem de apontar para quem vê */
    var A = vid(0, R >> 1, 0) / 3, B = vid(0, (R >> 1) + 1, 0) / 3, Cc = vid(0, R >> 1, 1) / 3;
    var nz = (pos[B * 3] - pos[A * 3]) * (pos[Cc * 3 + 1] - pos[A * 3 + 1]) -
             (pos[B * 3 + 1] - pos[A * 3 + 1]) * (pos[Cc * 3] - pos[A * 3]);
    var inverte = nz < 0;

    var idx = [];
    for (var l = 0; l < 2; l++) {
      for (i = 0; i < R; i++) {
        for (j = 0; j < N; j++) {
          var a = vid(l, i, j) / 3, b = vid(l, i + 1, j) / 3, c = vid(l, i, j + 1) / 3, d = vid(l, i + 1, j + 1) / 3;
          if (inverte === (l === 0)) { idx.push(a, c, b, c, d, b); } else { idx.push(a, b, c, c, b, d); }
        }
      }
    }

    /* normais por vértice: soma das normais das faces */
    var nor = new Float32Array(pos.length);
    for (i = 0; i < idx.length; i += 3) {
      var p0 = idx[i] * 3, p1 = idx[i + 1] * 3, p2 = idx[i + 2] * 3;
      var ux = pos[p1] - pos[p0], uy = pos[p1 + 1] - pos[p0 + 1], uz = pos[p1 + 2] - pos[p0 + 2];
      var vx = pos[p2] - pos[p0], vy = pos[p2 + 1] - pos[p0 + 1], vz = pos[p2 + 2] - pos[p0 + 2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nzz = ux * vy - uy * vx;
      for (j = 0; j < 3; j++) {
        var q = idx[i + j] * 3;
        nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nzz;
      }
    }
    for (i = 0; i < nor.length; i += 3) {
      var m = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
      nor[i] /= m; nor[i + 1] /= m; nor[i + 2] /= m;
    }
    var dados = new Float32Array((pos.length / 3) * 6);
    for (i = 0; i < pos.length / 3; i++) {
      dados.set([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]], i * 6);
    }
    return { dados: dados, idx: new Uint16Array(idx) };
  }

  /* ---------- o shader: luz, brilho de janela e borda ---------- */
  var VERT =
    "attribute vec3 aPos; attribute vec3 aNor;" +
    "uniform mat3 uRot; uniform float uEscala;" +
    "varying vec3 vN;" +
    "void main(){" +
    "  vec3 p = uRot * aPos; vN = uRot * aNor;" +
    "  gl_Position = vec4(p.xy * uEscala, -p.z * 0.2, 1.0 - p.z * 0.16);" +
    "}";
  var FRAG =
    "precision mediump float;" +
    "varying vec3 vN; uniform vec3 uCor;" +
    "void main(){" +
    "  vec3 n = normalize(vN); vec3 v = vec3(0.0, 0.0, 1.0);" +
    "  vec3 L = normalize(vec3(-0.55, 0.65, 0.75));" +
    "  float luz = smoothstep(-0.6, 1.0, dot(n, L));" +
    "  vec3 c = mix(uCor * 0.22, uCor * 1.5, luz);" +
    "  c += vec3(0.10, 0.018, 0.018) * (n.y * 0.5 + 0.5);" +                     // céu rosado vindo de cima
    "  vec3 L2 = normalize(vec3(0.7, -0.55, 0.45));" +
    "  c += uCor * 0.5 * pow(max(dot(n, L2), 0.0), 1.6);" +                       // luz rebatida embaixo à direita
    "  float fr = pow(1.0 - max(n.z, 0.0), 3.0);" +
    "  vec3 r = reflect(-v, n);" +
    "  vec2 d = abs(r.xy - vec2(-0.40, 0.52));" +
    "  float janela = (1.0 - smoothstep(0.09, 0.17, d.x)) * (1.0 - smoothstep(0.06, 0.13, d.y)) * step(0.0, r.z);" +
    "  c += vec3(1.0) * janela * (0.55 + 0.45 * fr);" +                           // a janela do estúdio refletida
    "  c += vec3(1.0) * smoothstep(0.1, 0.9, r.y) * (0.05 + 0.5 * fr);" +         // céu na borda
    "  vec3 h = normalize(L + v);" +
    "  c += vec3(1.0) * pow(max(dot(n, h), 0.0), 140.0) * 1.3;" +                 // ponto de brilho
    "  c += vec3(1.0, 0.85, 0.8) * pow(max(dot(n, h), 0.0), 18.0) * 0.12;" +      // brilho largo
    "  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);" +
    "}";

  var cv = document.createElement("canvas");
  cv.className = "coracao-balao";
  cv.setAttribute("aria-hidden", "true");
  cv.hidden = true;
  var gl = null;
  try { gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); } catch (e) { gl = null; }
  if (!gl) return;

  function compila(tipo, fonte) {
    var s = gl.createShader(tipo);
    gl.shaderSource(s, fonte); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  var vs = compila(gl.VERTEX_SHADER, VERT), fs = compila(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var M = malha();
  var vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, M.dados, gl.STATIC_DRAW);
  var ebo = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.idx, gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, "aPos"), aNor = gl.getAttribLocation(prog, "aNor");
  gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(aNor); gl.vertexAttribPointer(aNor, 3, gl.FLOAT, false, 24, 12);
  var uRot = gl.getUniformLocation(prog, "uRot");
  gl.uniform1f(gl.getUniformLocation(prog, "uEscala"), 0.82);
  // a cor entra em espaço linear; o shader devolve em sRGB
  gl.uniform3f(gl.getUniformLocation(prog, "uCor"),
    Math.pow(VERMELHO[0] / 255, 2.2), Math.pow(VERMELHO[1] / 255, 2.2), Math.pow(VERMELHO[2] / 255, 2.2));
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
  gl.clearColor(0, 0, 0, 0);

  function rot(ax, ay, az) {   // Rz · Ry · Rx, em coluna para o GL
    var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    return new Float32Array([
      cz * cy, sz * cy, -sy,
      cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
      cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx
    ]);
  }

  hero.appendChild(cv);

  /* ---------- estado ---------- */
  var C = 0, S = 0;    // lado do canvas e diâmetro visível do coração, em px CSS (o coração ocupa 77% do canvas)
  var b = { x: 0, y: 0, vx: 0, vy: 0, t: 0, vivo: false, nasce: 0, ha: 0, vha: 0, va: 0, vva: 0, ex: 0, vex: 0, ey: 0, vey: 0, folga: 0 };
  var voltaEm = 0;     // contagem até o próximo coração, depois de um estouro
  var particulas = [], anel = null;
  var raf = 0, ultimo = 0, naTela = true;

  function medida() {
    var escondido = cv.hidden; cv.hidden = false;   // escondido, o canvas mede zero
    C = cv.offsetWidth; S = C * 0.77;
    cv.hidden = escondido;
    var px = Math.round(C * Math.min(2, window.devicePixelRatio || 1));
    if (cv.width !== px) { cv.width = px; cv.height = px; }
    gl.viewport(0, 0, cv.width, cv.height);
  }

  function limites() {
    var r = hero.getBoundingClientRect();
    return { r: r, w: r.width, t: Math.max(0, TOPO_FIXO - r.top), b: Math.min(r.height, window.innerHeight - r.top) };
  }

  function nasce() {
    var L = limites(), rad = S * 0.46;
    var minX = rad, maxX = Math.max(minX, L.w - rad), minY = L.t + rad, maxY = Math.max(minY, L.b - rad);
    var lado = Math.random() < 0.5 ? -1 : 1;
    b.x = minX + Math.random() * (maxX - minX);
    b.y = minY + Math.random() * (maxY - minY);
    var ang = (20 + Math.random() * 50) * Math.PI / 180;   // longe dos eixos, para cruzar a tela inteira
    b.vx = Math.cos(ang) * VELOCIDADE * lado;
    b.vy = Math.sin(ang) * VELOCIDADE * (Math.random() < 0.5 ? -1 : 1);
    b.t = Math.random() * 10; b.nasce = 0; b.vivo = true;
    b.ha = b.vha = b.va = b.vva = b.ex = b.vex = b.ey = b.vey = 0;
    cv.hidden = false;
  }

  /* mola: devolve a nova posição e velocidade */
  function mola(x, v, k, atrito, dt) {
    v += (-k * x - atrito * v) * dt;
    return [x + v * dt, v];
  }

  function bate(eixo, sentido) {
    var tempo = performance.now();
    if (tempo - b.folga < 140) return;   // rolagem empurrando o chão não pode chacoalhar sem parar
    b.folga = tempo;
    if (eixo === "x") { b.ha = 0.24; b.vha = 0; b.vey += sentido * (3 + Math.random() * 3); }
    else { b.va = 0.24; b.vva = 0; b.vex += sentido * (3 + Math.random() * 3); }
  }

  function passo(dt, L) {
    var rad = S * 0.46;
    var minX = rad, maxX = L.w - rad, minY = L.t + rad, maxY = L.b - rad;
    b.t += dt;
    var m;
    m = mola(b.ha, b.vha, 190, 9, dt); b.ha = m[0]; b.vha = m[1];
    m = mola(b.va, b.vva, 190, 9, dt); b.va = m[0]; b.vva = m[1];
    m = mola(b.ex, b.vex, 60, 5, dt); b.ex = m[0]; b.vex = m[1];
    m = mola(b.ey, b.vey, 60, 5, dt); b.ey = m[0]; b.vey = m[1];
    if (b.nasce < 0.55) b.nasce += dt;
    if (maxX <= minX || maxY <= minY) return;   // espaço curto demais para quicar

    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < minX) { b.x = minX; if (b.vx < 0) { b.vx = -b.vx; bate("x", 1); } }
    else if (b.x > maxX) { b.x = maxX; if (b.vx > 0) { b.vx = -b.vx; bate("x", -1); } }
    if (b.y < minY) { b.y = minY; if (b.vy < 0) { b.vy = -b.vy; bate("y", 1); } }
    else if (b.y > maxY) { b.y = maxY; if (b.vy > 0) { b.vy = -b.vy; bate("y", -1); } }
  }

  function desenha() {
    var pop = b.nasce >= 0.55 ? 1 : (function (u) { var c1 = 1.7; return 1 + (c1 + 1) * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); })(b.nasce / 0.55);
    var sx = pop * (1 - b.ha + 0.5 * b.va), sy = pop * (1 - b.va + 0.5 * b.ha);
    var lean = Math.max(-0.2, Math.min(0.2, b.vx / 1200));
    var ry = 0.75 * Math.sin(b.t * 0.9) + b.ey;
    var rx = 0.3 * Math.sin(b.t * 0.62 + 1) + b.ex;
    var rz = 0.18 * Math.sin(b.t * 0.45 + 2) + lean;
    cv.style.transform = "translate3d(" + (b.x - C / 2).toFixed(1) + "px," + (b.y - C / 2).toFixed(1) + "px,0) scale(" + sx.toFixed(3) + "," + sy.toFixed(3) + ")";
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uRot, false, rot(rx, ry, rz));
    gl.drawElements(gl.TRIANGLES, M.idx.length, gl.UNSIGNED_SHORT, 0);
  }

  /* ---------- o estouro: mini-corações pela tela inteira ---------- */
  function mistura(a, c, t) { return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t]; }
  function rgb(a) { return "rgb(" + Math.round(a[0]) + "," + Math.round(a[1]) + "," + Math.round(a[2]) + ")"; }

  function figura(g, n) {   // a mesma curva do coração grande, para o mini ser da mesma família
    var p = new Path2D(), k = n / 36;
    for (var i = 0; i <= 72; i++) {
      var t = (i / 72) * TAU, s = Math.sin(t);
      var x = 16 * s * s * s;
      var y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      var X = n / 2 + x * k, Y = n / 2 + (y - 2.5) * k;
      if (i === 0) p.moveTo(X, Y); else p.lineTo(X, Y);
    }
    p.closePath();
    return p;
  }
  function sprite(cor) {
    var n = 96, c = document.createElement("canvas"), g;
    c.width = c.height = n; g = c.getContext("2d");
    var grad = g.createRadialGradient(n * 0.36, n * 0.32, n * 0.04, n * 0.5, n * 0.5, n * 0.6);
    grad.addColorStop(0, rgb(mistura(cor, [255, 255, 255], 0.5)));
    grad.addColorStop(0.45, rgb(cor));
    grad.addColorStop(1, rgb(mistura(cor, [0, 0, 0], 0.5)));
    g.fillStyle = grad; g.fill(figura(g, n));
    g.save(); g.translate(n * 0.34, n * 0.3); g.rotate(-0.55);
    g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.ellipse(0, 0, n * 0.1, n * 0.05, 0, 0, TAU); g.fill();
    g.restore();
    return c;
  }
  var spriteVermelho = sprite(VERMELHO), spriteTinta = sprite(mistura(TINTA, [255, 255, 255], 0.12));

  var chuva = null, cctx = null;
  function camadaChuva() {
    if (!chuva) {
      chuva = document.createElement("canvas");
      chuva.className = "coracao-chuva";
      chuva.setAttribute("aria-hidden", "true");
      document.body.appendChild(chuva);
      cctx = chuva.getContext("2d");
    }
    var d = Math.min(2, window.devicePixelRatio || 1);
    chuva.width = Math.round(window.innerWidth * d); chuva.height = Math.round(window.innerHeight * d);
    cctx.setTransform(d, 0, 0, d, 0, 0);
    chuva.hidden = false;
  }

  function estoura(cx, cy) {
    b.vivo = false; cv.hidden = true; voltaEm = VOLTA_EM;
    camadaChuva();
    anel = { x: cx, y: cy, t: 0 };
    for (var i = 0; i < N_MINI; i++) {
      var a = Math.random() * TAU, v = 260 + Math.pow(Math.random(), 0.6) * 900;
      particulas.push({
        x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220,
        tam: 14 + Math.random() * 24, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 10,
        idade: 0, vida: 2.4 + Math.random() * 1.6, img: Math.random() < 0.8 ? spriteVermelho : spriteTinta
      });
    }
  }

  function chove(dt) {
    var W = window.innerWidth, H = window.innerHeight, i;
    cctx.clearRect(0, 0, W, H);
    if (anel) {
      anel.t += dt;
      var u = anel.t / 0.38;
      if (u >= 1) anel = null;
      else {
        cctx.save(); cctx.globalAlpha = 1 - u; cctx.strokeStyle = rgb(VERMELHO); cctx.lineWidth = 4 * (1 - u) + 1;
        cctx.beginPath(); cctx.arc(anel.x, anel.y, S * (0.3 + 0.9 * (1 - Math.pow(1 - u, 3))), 0, TAU); cctx.stroke(); cctx.restore();
      }
    }
    for (i = particulas.length - 1; i >= 0; i--) {
      var p = particulas[i];
      p.idade += dt;
      if (p.idade >= p.vida) { particulas.splice(i, 1); continue; }
      p.vx *= Math.exp(-1.8 * dt); p.vy = p.vy * Math.exp(-1.2 * dt) + 900 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      if (p.y > H - p.tam / 2 && p.vy > 0) { p.y = H - p.tam / 2; p.vy *= -0.45; }   // o chão da janela também quica
      var vida = Math.min(1, (p.vida - p.idade) / 0.6), entra = Math.min(1, p.idade / 0.12);
      cctx.save(); cctx.globalAlpha = vida; cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      cctx.scale(entra, entra); cctx.drawImage(p.img, -p.tam / 2, -p.tam / 2, p.tam, p.tam); cctx.restore();
    }
    if (!particulas.length && !anel) { cctx.clearRect(0, 0, W, H); chuva.hidden = true; }
  }

  /* ---------- laço ---------- */
  function tick(agora) {
    raf = 0;
    var chovendo = particulas.length || anel;
    if (document.hidden || (!naTela && !chovendo)) { ultimo = 0; return; }
    var dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0;
    ultimo = agora;

    if (b.vivo) { passo(dt, limites()); desenha(); }
    else if (voltaEm > 0) { voltaEm -= dt; if (voltaEm <= 0 && !particulas.length) nasce(); else if (voltaEm <= 0) voltaEm = 0.3; }
    if (chovendo) chove(dt);
    raf = requestAnimationFrame(tick);
  }
  function parte() { if (!raf && !document.hidden) { ultimo = 0; raf = requestAnimationFrame(tick); } }

  /* ---------- clique ---------- */
  function acerta(e) {
    if (!b.vivo || b.nasce < 0.3) return null;
    var L = limites(), cx = L.r.left + b.x, cy = L.r.top + b.y;
    return Math.hypot(e.clientX - cx, e.clientY - cy) < S * 0.6 ? { x: cx, y: cy } : null;
  }
  hero.addEventListener("click", function (e) {
    if (e.detail === 0) return;   // clique vindo do teclado não tem posição
    var alvo = acerta(e);
    if (!alvo) return;
    e.preventDefault(); e.stopPropagation();
    estoura(alvo.x, alvo.y); parte();
  }, true);
  hero.addEventListener("pointermove", function (e) {
    hero.classList.toggle("is-sobre-coracao", !!acerta(e));
  }, { passive: true });
  hero.addEventListener("pointerleave", function () { hero.classList.remove("is-sobre-coracao"); });

  /* ---------- liga ---------- */
  window.addEventListener("resize", medida);
  document.addEventListener("visibilitychange", parte);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) { naTela = en[0].isIntersecting; if (naTela) parte(); }).observe(hero);
  }
  medida();
  nasce();
  parte();
})();

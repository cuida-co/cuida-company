/* cuida: coração-balão da abertura.
   O símbolo da marca (coração com olho, traço à mão) inflado em 3D, como letra de balão, quicando pelas paredes da
   primeira dobra como o logo do DVD. Clicou, estoura e espalha mini-símbolos pela tela; uns segundos depois entra outro.

   A forma sai do próprio arquivo do símbolo (assets/simbolo-balao.png, cópia de brand/logos/sem-fundo/cuida-simbolo-vermelho.png):
   a transparência vira um mapa de altura suavizado, então o traço à mão vira um tubo cheio de ar, a pupila vira uma bolota
   e as cores vêm do arquivo. Sem biblioteca (o site não tem dependência): WebGL cru, uma malha, um shader.
   É melhoria pura e decorativa: sem JS, sem WebGL ou com "reduzir movimento" ele simplesmente não existe. */
(function () {
  "use strict";

  var hero = document.querySelector(".hero");
  if (!hero) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;

  var IMAGEM = "assets/simbolo-balao.png";
  var TAU = Math.PI * 2;
  var VELOCIDADE = 190;   // px por segundo, no estilo DVD
  var VOLTA_EM = 3.2;     // segundos até entrar outro símbolo
  var N_MINI = 46;        // mini-símbolos por estouro
  var TOPO_FIXO = 56;     // altura do cabeçalho fixo (3.5rem): o balão quica por baixo dele

  /* forma do tubo */
  var GRADE = 288;        // células na largura do mapa de altura
  var BORRA = 3;          // raio de cada passada do borrão (3 passadas): quanto maior, mais gordo e redondo o traço
  var CORTE = 0.3;        // o que está abaixo disso no borrão fica chapado (o contorno do balão)
  var ALTURA = 0.13;      // meia espessura máxima, em unidades do modelo (a largura do símbolo é 1,88)
  var METADE = 1.106;     // meia largura do quadro da imagem no modelo (o símbolo ocupa 85% dele)

  /* ---------- cor do anel do estouro: nasce do token, depois vira a do arquivo ---------- */
  function token(nome, reserva) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim(), m;
    if ((m = /^#([0-9a-f]{6})$/i.exec(v))) {
      return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    }
    return reserva;
  }
  var VERMELHO = token("--cor-destaque", [168, 22, 22]);
  var TINTA = [10, 10, 10];

  /* ---------- o shader: luz, brilho de janela e borda ---------- */
  var VERT =
    "attribute vec2 aXY; attribute float aH; attribute vec2 aGrad; attribute float aTinta;" +
    "uniform mat3 uRot; uniform float uEscala; uniform float uLado;" +
    "varying vec3 vN; varying float vTinta;" +
    "void main(){" +
    "  vec3 p = uRot * vec3(aXY, uLado * aH);" +
    "  vN = uRot * normalize(vec3(-aGrad, uLado));" +   // normal de fora, nas duas faces
    "  vTinta = aTinta;" +
    "  gl_Position = vec4(p.xy * uEscala, -p.z * 0.2, 1.0 - p.z * 0.16);" +
    "}";
  var FRAG =
    "precision mediump float;" +
    "varying vec3 vN; varying float vTinta; uniform vec3 uCor; uniform vec3 uTinta;" +
    "void main(){" +
    "  vec3 n = normalize(vN); vec3 v = vec3(0.0, 0.0, 1.0);" +
    "  float tk = smoothstep(0.35, 0.65, vTinta);" +
    "  vec3 base = mix(uCor, uTinta, tk);" +
    "  vec3 L = normalize(vec3(-0.55, 0.65, 0.75));" +
    "  float luz = smoothstep(-0.6, 1.0, dot(n, L));" +
    "  vec3 c = mix(base * 0.22, base * 1.5, luz);" +
    "  c += vec3(0.10, 0.018, 0.018) * (n.y * 0.5 + 0.5) * (1.0 - tk);" +                     // céu rosado vindo de cima
    "  vec3 L2 = normalize(vec3(0.7, -0.55, 0.45));" +
    "  c += base * 0.5 * pow(max(dot(n, L2), 0.0), 1.6);" +                       // luz rebatida embaixo à direita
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
  var gl = null;
  try { gl = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true }); } catch (e) { gl = null; }
  if (!gl || !gl.getExtension("OES_element_index_uint")) return;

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

  var loc = {
    xy: gl.getAttribLocation(prog, "aXY"), h: gl.getAttribLocation(prog, "aH"),
    grad: gl.getAttribLocation(prog, "aGrad"), tinta: gl.getAttribLocation(prog, "aTinta"),
    rot: gl.getUniformLocation(prog, "uRot"), lado: gl.getUniformLocation(prog, "uLado"),
    cor: gl.getUniformLocation(prog, "uCor"), tintaCor: gl.getUniformLocation(prog, "uTinta")
  };
  gl.uniform1f(gl.getUniformLocation(prog, "uEscala"), 0.82);
  gl.enable(gl.DEPTH_TEST);   // sem corte de faces: a malha é fechada e a profundidade resolve
  gl.clearColor(0, 0, 0, 0);

  var nIdx = 0;               // quantos índices a malha tem; zero até a imagem chegar
  var vivoNoDom = false;

  /* ---------- a malha: o símbolo, inflado ---------- */
  function borra(a, L, A, r) {   // borrão de caixa em duas direções, três passadas
    var t = new Float32Array(a.length), i, j, k, soma, n = 2 * r + 1;
    for (var passe = 0; passe < 3; passe++) {
      for (j = 0; j < A; j++) {
        for (i = 0; i < L; i++) {
          soma = 0;
          for (k = -r; k <= r; k++) soma += a[j * L + Math.min(L - 1, Math.max(0, i + k))];
          t[j * L + i] = soma / n;
        }
      }
      for (i = 0; i < L; i++) {
        for (j = 0; j < A; j++) {
          soma = 0;
          for (k = -r; k <= r; k++) soma += t[Math.min(A - 1, Math.max(0, j + k)) * L + i];
          a[j * L + i] = soma / n;
        }
      }
    }
    return a;
  }

  function constroi(img) {
    var L = GRADE + 1, A = Math.round(GRADE * img.naturalHeight / img.naturalWidth) + 1;
    var c = document.createElement("canvas"); c.width = L; c.height = A;
    var g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, L, A);
    var px = g.getImageData(0, 0, L, A).data, n = L * A, i, j;

    var alfa = new Float32Array(n), escuro = new Float32Array(n);
    var sv = [0, 0, 0], nv = 0, st = [0, 0, 0], nt = 0;
    for (i = 0; i < n; i++) {
      var a = px[i * 4 + 3] / 255, lum = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 765;
      alfa[i] = a;
      if (a > 0.95) {
        if (lum < 0.2) { escuro[i] = 1; st[0] += px[i * 4]; st[1] += px[i * 4 + 1]; st[2] += px[i * 4 + 2]; nt++; }
        else { sv[0] += px[i * 4]; sv[1] += px[i * 4 + 1]; sv[2] += px[i * 4 + 2]; nv++; }
      }
    }
    if (!nv) return false;
    VERMELHO = [sv[0] / nv, sv[1] / nv, sv[2] / nv];
    if (nt) TINTA = [st[0] / nt, st[1] / nt, st[2] / nt];

    var suave = borra(Float32Array.from(alfa), L, A, BORRA);
    var tintaB = borra(escuro, L, A, BORRA);
    var alfaB = borra(Float32Array.from(alfa), L, A, BORRA);
    var h = new Float32Array(n);
    for (i = 0; i < n; i++) h[i] = ALTURA * Math.sqrt(Math.max(0, (suave[i] - CORTE) / (1 - CORTE)));

    var passo = (2 * METADE) / GRADE, W = new Float32Array(n * 6);
    for (j = 0; j < A; j++) {
      for (i = 0; i < L; i++) {
        var k = j * L + i, o = k * 6;
        var hx = (h[j * L + Math.min(L - 1, i + 1)] - h[j * L + Math.max(0, i - 1)]) / (2 * passo);
        var hy = (h[Math.max(0, j - 1) * L + i] - h[Math.min(A - 1, j + 1) * L + i]) / (2 * passo);   // y do modelo sobe
        W[o] = (i - GRADE / 2) * passo; W[o + 1] = -(j - (A - 1) / 2) * passo;
        W[o + 2] = h[k]; W[o + 3] = hx; W[o + 4] = hy;
        W[o + 5] = alfaB[k] > 0.02 ? tintaB[k] / alfaB[k] : 0;
      }
    }

    var idx = [];
    for (j = 0; j < A - 1; j++) {
      for (i = 0; i < L - 1; i++) {
        var a0 = j * L + i, b0 = a0 + 1, c0 = a0 + L, d0 = c0 + 1;
        if (h[a0] > 0 || h[b0] > 0 || h[c0] > 0 || h[d0] > 0) idx.push(a0, c0, b0, b0, c0, d0);
      }
    }
    if (!idx.length) return false;

    var vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, W, gl.STATIC_DRAW);
    var ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc.xy); gl.vertexAttribPointer(loc.xy, 2, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(loc.h); gl.vertexAttribPointer(loc.h, 1, gl.FLOAT, false, 24, 8);
    gl.enableVertexAttribArray(loc.grad); gl.vertexAttribPointer(loc.grad, 2, gl.FLOAT, false, 24, 12);
    gl.enableVertexAttribArray(loc.tinta); gl.vertexAttribPointer(loc.tinta, 1, gl.FLOAT, false, 24, 20);
    nIdx = idx.length;
    // a cor entra em espaço linear; o shader devolve em sRGB
    var lin = function (v) { return Math.pow(v / 255, 2.2); };
    gl.uniform3f(loc.cor, lin(VERMELHO[0]), lin(VERMELHO[1]), lin(VERMELHO[2]));
    gl.uniform3f(loc.tintaCor, lin(TINTA[0]), lin(TINTA[1]), lin(TINTA[2]));
    return true;
  }

  function rot(ax, ay, az) {   // Rz · Ry · Rx, em coluna para o GL
    var cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az);
    return new Float32Array([
      cz * cy, sz * cy, -sy,
      cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx,
      cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx
    ]);
  }

  /* ---------- estado ---------- */
  var C = 0, S = 0;    // lado do canvas e largura visível do símbolo, em px CSS (ele ocupa 77% do canvas)
  var b = { x: 0, y: 0, vx: 0, vy: 0, t: 0, vivo: false, nasce: 0, ha: 0, vha: 0, va: 0, vva: 0, ex: 0, vex: 0, ey: 0, vey: 0, folga: 0 };
  var voltaEm = 0;     // contagem até o próximo símbolo, depois de um estouro
  var particulas = [], anel = null, spriteLogo = null;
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
    gl.uniformMatrix3fv(loc.rot, false, rot(rx, ry, rz));
    gl.uniform1f(loc.lado, 1); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
    gl.uniform1f(loc.lado, -1); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_INT, 0);
  }

  /* ---------- o estouro: mini-símbolos pela tela inteira ---------- */
  function rgb(a) { return "rgb(" + Math.round(a[0]) + "," + Math.round(a[1]) + "," + Math.round(a[2]) + ")"; }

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
        tam: 16 + Math.random() * 22, rot: (Math.random() - 0.5) * 1.2, vr: (Math.random() - 0.5) * 6,
        idade: 0, vida: 2.4 + Math.random() * 1.6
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
      cctx.scale(entra, entra); cctx.drawImage(spriteLogo, -p.tam / 2, -p.tam / 2, p.tam, p.tam); cctx.restore();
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
  function parte() { if (vivoNoDom && !raf && !document.hidden) { ultimo = 0; raf = requestAnimationFrame(tick); } }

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

  /* o símbolo em tamanho de mini: reduzido em passos de metade, porque de 904 px direto para 20 px o traço some */
  function reduz(fonte, lado) {
    var atual = fonte, w = fonte.naturalWidth, h = fonte.naturalHeight;
    while (w / 2 > lado) {
      var t = document.createElement("canvas"); t.width = w = Math.round(w / 2); t.height = h = Math.round(h / 2);
      var g = t.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(atual, 0, 0, w, h);
      atual = t;
    }
    var f = document.createElement("canvas"); f.width = lado; f.height = Math.round(lado * h / w);
    var gf = f.getContext("2d"); gf.imageSmoothingQuality = "high"; gf.drawImage(atual, 0, 0, f.width, f.height);
    return f;
  }

  /* ---------- liga: só depois que a imagem do símbolo chega ---------- */
  var img = new Image();
  img.onload = function () {
    if (!constroi(img)) return;
    spriteLogo = reduz(img, 128);
    hero.appendChild(cv);
    vivoNoDom = true;
    window.addEventListener("resize", medida);
    document.addEventListener("visibilitychange", parte);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { naTela = en[0].isIntersecting; if (naTela) parte(); }).observe(hero);
    }
    medida();
    nasce();
    parte();
  };
  img.src = IMAGEM;
})();

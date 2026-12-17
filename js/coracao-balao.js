/* cuida: balão da abertura.
   Um balão metalizado, em 3D, igual ao dos balões do moziverso: duas folhas infladas soldadas numa borda serrilhada, pregas
   no anel de fora, nó embaixo e uma luz que corre pela superfície. Na folha vai impresso o símbolo da marca (coração com olho,
   assets/balao-face.png). Ele quica pelas paredes da primeira dobra como o logo do DVD. Clicou, estoura e espalha mini-balões
   pela tela; uns segundos depois entra outro.
   Sem biblioteca (o site não tem dependência): WebGL cru, uma malha, um shader. A malha é a mesma do moziverso
   (js/balao3d.js de lá, feito em Three.js), reescrita aqui sem ela.
   É melhoria pura e decorativa: sem JS, sem WebGL ou com "reduzir movimento" ele simplesmente não existe. */
(function () {
  "use strict";

  var hero = document.querySelector(".hero, .abre");
  if (!hero) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;

  var IMAGEM = "assets/balao-face.png";
  var TAU = Math.PI * 2;
  var VELOCIDADE = 190;   // px por segundo, no estilo DVD
  var VOLTA_EM = 3.2;     // segundos até entrar outro símbolo
  var N_MINI = 46;        // mini-símbolos por estouro
  var TOPO_FIXO = 72;     // altura do cabeçalho fixo (--topo-h, 72px): o balão quica por baixo dele

  /* forma do balão (as mesmas medidas do moziverso, em raios do disco) */
  var ANEIS = 32;         // divisões no raio de cada folha
  var SETORES = 128;      // divisões em volta
  var PREGAS = 18;        // vincos radiais da folha
  var ESPESSURA = 0.48;   // meia altura da folha
  var FLANGE = 0.07;      // largura da borda soldada
  var SERRA = 0.55;       // quanto a borda serrilha, da largura do flange
  var PREGA_DE = 0.62;    // raio onde a prega começa; antes dele a folha é lisa
  var PREGA_FUNDO = 0.1;  // fundura da prega

  /* ---------- cor do anel do estouro: nasce do token, depois vira a do arquivo ---------- */
  function token(nome, reserva) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(nome).trim(), m;
    if ((m = /^#([0-9a-f]{6})$/i.exec(v))) {
      return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
    }
    return reserva;
  }
  var VERMELHO = token("--cor-destaque", [168, 22, 22]);
  
  /* ---------- o shader: folha metalizada que reflete um estúdio ---------- */
  var VERT =
    "attribute vec3 aPos; attribute vec3 aN; attribute vec2 aUV;" +
    "uniform mat3 uRot; uniform float uEscala;" +
    "varying vec3 vN; varying vec2 vUV;" +
    "void main(){" +
    "  vec3 p = uRot * aPos;" +
    "  vN = uRot * aN; vUV = aUV;" +
    "  gl_Position = vec4(p.xy * uEscala, -p.z * 0.2, 1.0 - p.z * 0.16);" +
    "}";
  var FRAG =
    "precision mediump float;" +
    "varying vec3 vN; varying vec2 vUV; uniform sampler2D uFace; uniform sampler2D uEnv;" +
    "vec2 eq(vec3 d){ return vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415927 + 0.5); }" +
    "void main(){" +
    "  vec3 v = vec3(0.0, 0.0, 1.0);" +
    "  vec3 n = normalize(vN); if (dot(n, v) < 0.0) n = -n;" +                      // folha de dois lados
    "  vec3 base = pow(texture2D(uFace, vUV).rgb, vec3(2.2));" +
    "  vec3 L = normalize(vec3(-0.72, 0.3, 0.62));" +
    "  float nv = max(dot(n, v), 0.0);" +
    "  vec3 f0 = mix(vec3(0.04), base, 0.7);" +                                      // 70% metal: o brilho leva a cor da tinta
    "  vec3 F = f0 + (vec3(1.0) - f0) * pow(1.0 - nv, 5.0);" +
    "  vec3 r = reflect(-v, n);" +
    "  vec3 env = pow(texture2D(uEnv, eq(r), 1.6).rgb, vec3(2.2));" +
    "  vec3 amb = pow(texture2D(uEnv, eq(n), 7.0).rgb, vec3(2.2));" +
    "  float ndl = max(dot(n, L), 0.0);" +
    "  vec3 c = base * 0.3 * (amb * 0.9 + vec3(1.0, 0.96, 0.93) * ndl * 1.5);" +    // o que sobra de difuso
    "  c += F * env * 1.45;" +                                                       // o céu refletido
    "  vec3 h = normalize(L + v);" +
    "  c += vec3(1.0, 0.97, 0.94) * pow(max(dot(n, h), 0.0), 60.0) * 0.55;" +        // ponto de brilho
    "  c *= 1.12;" +
    "  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);" +
    "}";

  var cv = document.createElement("canvas");
  cv.className = "coracao-balao";
  cv.setAttribute("aria-hidden", "true");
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

  var loc = {
    pos: gl.getAttribLocation(prog, "aPos"), n: gl.getAttribLocation(prog, "aN"), uv: gl.getAttribLocation(prog, "aUV"),
    rot: gl.getUniformLocation(prog, "uRot")
  };
  gl.uniform1f(gl.getUniformLocation(prog, "uEscala"), 0.72);
  gl.uniform1i(gl.getUniformLocation(prog, "uFace"), 0);
  gl.uniform1i(gl.getUniformLocation(prog, "uEnv"), 1);
  gl.enable(gl.DEPTH_TEST);   // sem corte de faces: a profundidade resolve
  gl.clearColor(0, 0, 0, 0);

  var nIdx = 0;               // quantos índices a malha tem; zero até a imagem chegar
  var vivoNoDom = false;

  /* ---------- a malha: duas folhas, o anel soldado e o nó ---------- */
  function malha() {
    var pos = [], uv = [], idx = [], nor = [], lado, i, j, a, b2;
    var suave = function (r) { var t = Math.min(1, Math.max(0, (r - PREGA_DE) / (1 - PREGA_DE))); return t * t * (3 - 2 * t); };

    for (lado = 1; lado >= -1; lado -= 2) {
      var base = pos.length / 3;
      for (i = 0; i <= ANEIS; i++) {
        var r = i / ANEIS, perfil = Math.sqrt(Math.max(0, 1 - Math.pow(r, 4)));
        for (j = 0; j <= SETORES; j++) {
          var th = (j / SETORES) * TAU, vinco = 1 + PREGA_FUNDO * Math.cos(PREGAS * th) * suave(r);
          var x = r * Math.cos(th), y = r * Math.sin(th);
          pos.push(x, y, lado * ESPESSURA * perfil * vinco);
          uv.push(0.5 + lado * 0.5 * x, 0.5 + 0.5 * y);   // a face de trás sai espelhada, impressa dos dois lados
        }
      }
      for (i = 0; i < ANEIS; i++) {
        for (j = 0; j < SETORES; j++) {
          a = base + i * (SETORES + 1) + j; b2 = a + SETORES + 1;
          if (lado > 0) idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
          else idx.push(a, a + 1, b2, a + 1, b2 + 1, b2);
        }
      }
    }

    var baseAnel = pos.length / 3;   // anel soldado: chapado, borda de fora serrilhada pelas mesmas pregas
    for (i = 0; i <= 1; i++) {
      for (j = 0; j <= SETORES; j++) {
        var t2 = (j / SETORES) * TAU, serra = 1 - SERRA * (0.5 - 0.5 * Math.cos(PREGAS * t2));
        var rr = i === 0 ? 1 : 1 + FLANGE * serra, x2 = rr * Math.cos(t2), y2 = rr * Math.sin(t2);
        pos.push(x2, y2, 0); uv.push(0.5 + 0.5 * x2, 0.5 + 0.5 * y2);
      }
    }
    for (j = 0; j < SETORES; j++) { a = baseAnel + j; b2 = a + SETORES + 1; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }

    var nVert = pos.length / 3, normais = new Float32Array(nVert * 3), k;   // normais por soma das faces
    for (k = 0; k < idx.length; k += 3) {
      var ia = idx[k] * 3, ib = idx[k + 1] * 3, ic = idx[k + 2] * 3;
      var e1x = pos[ib] - pos[ia], e1y = pos[ib + 1] - pos[ia + 1], e1z = pos[ib + 2] - pos[ia + 2];
      var e2x = pos[ic] - pos[ia], e2y = pos[ic + 1] - pos[ia + 1], e2z = pos[ic + 2] - pos[ia + 2];
      var nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      [ia, ib, ic].forEach(function (o) { normais[o] += nx; normais[o + 1] += ny; normais[o + 2] += nz; });
    }
    for (k = 0; k < nVert; k++) {
      var m = Math.hypot(normais[k * 3], normais[k * 3 + 1], normais[k * 3 + 2]) || 1;
      nor.push(normais[k * 3] / m, normais[k * 3 + 1] / m, normais[k * 3 + 2] / m);
    }

    var NO_R = 0.075, NO_LAT = 10, NO_LON = 16, baseNo = pos.length / 3;   // o nó: bolota achatada, com a cor presa no campo vermelho
    for (i = 0; i <= NO_LAT; i++) {
      var phi = (i / NO_LAT) * Math.PI;
      for (j = 0; j <= NO_LON; j++) {
        var t3 = (j / NO_LON) * TAU, sx = Math.sin(phi) * Math.cos(t3), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(t3);
        pos.push(NO_R * sx, -1 - NO_R * 0.5 + NO_R * sy * 1.3, NO_R * sz * 0.7);
        nor.push(sx, sy, sz * 1.4); uv.push(0.03, 0.03);
      }
    }
    for (i = 0; i < NO_LAT; i++) {
      for (j = 0; j < NO_LON; j++) { a = baseNo + i * (NO_LON + 1) + j; b2 = a + NO_LON + 1; idx.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    }

    var W = new Float32Array(pos.length / 3 * 8);
    for (k = 0; k < pos.length / 3; k++) {
      W.set([pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], nor[k * 3], nor[k * 3 + 1], nor[k * 3 + 2], uv[k * 2], uv[k * 2 + 1]], k * 8);
    }
    var vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, W, gl.STATIC_DRAW);
    var ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc.pos); gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(loc.n); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(loc.uv); gl.vertexAttribPointer(loc.uv, 2, gl.FLOAT, false, 32, 24);
    nIdx = idx.length;
  }

  /* o céu que o metal reflete: claro em cima, escuro embaixo, uma janela à esquerda (a mesma do moziverso) */
  function ceu() {
    var c = document.createElement("canvas"); c.width = 512; c.height = 256;
    var g = c.getContext("2d"), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "#f4f1ee"); gr.addColorStop(0.5, "#9a9490"); gr.addColorStop(1, "#2a2724");
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    var janela = function (cx, cy, rx, ry, cor) {
      var m = Math.max(rx, ry), r = g.createRadialGradient(cx, cy, 0, cx, cy, m);
      r.addColorStop(0, cor); r.addColorStop(1, "rgba(255,255,255,0)");
      g.save(); g.translate(cx, cy); g.scale(rx / m, ry / m); g.translate(-cx, -cy);
      g.fillStyle = r; g.fillRect(0, 0, 512, 256); g.restore();
    };
    janela(150, 86, 130, 70, "rgba(255,255,255,0.95)");
    janela(400, 120, 90, 50, "rgba(255,245,235,0.45)");
    return c;
  }

  function textura(unidade, fonte, repete) {
    var t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repete ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function constroi(img) {
    var w = img.naturalWidth;
    if (!w || (w & (w - 1)) || img.naturalHeight !== w) return false;   // mipmap em WebGL1 pede potência de 2
    var c = document.createElement("canvas"); c.width = c.height = 4;
    var g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, 0, 0, 4, 4);   // o canto da imagem é o campo vermelho
    var px = g.getImageData(0, 0, 1, 1).data;
    VERMELHO = [px[0], px[1], px[2]];

    malha();
    textura(0, img, false);
    textura(1, ceu(), true);

    /* o mini do estouro: o mesmo balão, chapado: disco com o rosto, brilho, borda escura e o nó */
    var T = 256, mini = document.createElement("canvas"); mini.width = mini.height = T;
    var mg = mini.getContext("2d"), R = T * 0.4, cx = T / 2, cy = T * 0.46;
    var rosto = reduz(img, T);
    mg.save(); mg.beginPath(); mg.arc(cx, cy, R, 0, TAU); mg.clip();
    mg.drawImage(rosto, cx - R, cy - R, 2 * R, 2 * R);
    var sombra = mg.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
    sombra.addColorStop(0, "rgba(0,0,0,0)"); sombra.addColorStop(1, "rgba(0,0,0,.34)");
    mg.fillStyle = sombra; mg.fillRect(0, 0, T, T);
    var br = mg.createRadialGradient(cx - R * 0.4, cy - R * 0.45, 0, cx - R * 0.4, cy - R * 0.45, R * 0.8);
    br.addColorStop(0, "rgba(255,255,255,.62)"); br.addColorStop(1, "rgba(255,255,255,0)");
    mg.fillStyle = br; mg.fillRect(0, 0, T, T);
    mg.restore();
    mg.strokeStyle = "rgba(255,255,255,.35)"; mg.lineWidth = T * 0.012; mg.beginPath(); mg.arc(cx, cy, R * 0.985, 0, TAU); mg.stroke();
    mg.fillStyle = rgb(VERMELHO); mg.beginPath(); mg.ellipse(cx, cy + R + T * 0.03, T * 0.032, T * 0.04, 0, 0, TAU); mg.fill();
    miniBalao = mini;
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
  var particulas = [], anel = null, spriteLogo = null, miniBalao = null;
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
    var rad = S * 0.5;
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
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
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

  /* o mini em tamanho pequeno: reduzido em passos de metade, porque de 904 px direto para 20 px o traço some */
  function reduz(fonte, lado) {
    var atual = fonte, w = fonte.naturalWidth || fonte.width, h = fonte.naturalHeight || fonte.height;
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
    spriteLogo = reduz(miniBalao, 128);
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

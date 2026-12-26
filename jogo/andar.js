/* Luta de Classes: o boneco anda. Aqui ficam o chão, os obstáculos, o caminho e o movimento.
   dados.andar de cada cena: { chao: [[x,y]...], obstaculos: [[[x,y]...]...], inicio: [x,y], altura: n }, em pontos da cena.
   mais: outros pedaços de chão ligados ao primeiro. O obstáculo é a base do móvel; o que fica alto e cobre o boneco vem em dados.tapa:
   [[y da base, x, y, largura, altura, recorte em %]...], um pedaço do próprio desenho que passa para a frente de quem está atrás. */
var Andar = (function () {
  "use strict";
  function dentro(p, x, y) {                                       /* o ponto está dentro do polígono? */
    var d = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d;
    return d;
  }

  /* ---- Chão: uma grade de quadradinhos, livres ou ocupados ---- */
  function chao(a) {
    var passo = Math.max(8, a.altura / 20), pe = a.altura * 0.045, pisos = [a.chao].concat(a.mais || []), todos = [].concat.apply([], pisos), xs = todos.map(function (p) { return p[0]; }), ys = todos.map(function (p) { return p[1]; });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), L = Math.ceil((Math.max.apply(null, xs) - x0) / passo) + 1, A = Math.ceil((Math.max.apply(null, ys) - y0) / passo) + 1;
    var livre = new Uint8Array(L * A), ilha = new Int32Array(L * A), obst = a.obstaculos || [];
    function pisa(x, y) { return pisos.some(function (p) { return dentro(p, x, y); }) && !obst.some(function (o) { return dentro(o, x, y); }); }
    function cabe(x, y) { return pisa(x, y) && pisa(x - pe, y) && pisa(x + pe, y) && pisa(x, y - pe * 0.5) && pisa(x, y + pe * 0.4); }   /* o pé tem largura */
    function px(i) { return x0 + (i % L) * passo; } function py(i) { return y0 + Math.floor(i / L) * passo; }
    for (var i = 0; i < L * A; i++) livre[i] = cabe(px(i), py(i)) ? 1 : 0;
    var n = 0;                                                       /* pedaços de chão ligados entre si */
    for (i = 0; i < L * A; i++) if (livre[i] && !ilha[i]) { n++; var f = [i]; ilha[i] = n; while (f.length) { var c = f.pop(); viz(c, function (v) { if (!ilha[v]) { ilha[v] = n; f.push(v); } }); } }
    function viz(c, f) {
      var x = c % L, y = Math.floor(c / L);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue; var X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= L || Y >= A) continue;
        var v = Y * L + X; if (!livre[v]) continue;
        if (dx && dy && !(livre[y * L + X] && livre[Y * L + x])) continue;       /* não corta quina de móvel */
        f(v, dx && dy ? 1.414 : 1);
      }
    }
    function perto(x, y, so) { var m = -1, d = 1e12; for (var i = 0; i < L * A; i++) { if (!livre[i] || (so && ilha[i] !== so)) continue; var a = px(i) - x, b = py(i) - y, q = a * a + b * b; if (q < d) { d = q; m = i; } } return m; }
    function reto(a, b) { var d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / (passo * 0.45))); for (var i = 1; i < n; i++) if (!cabe(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; }
    /* Do ponto "de" até o mais perto que dá de "ate". Devolve os pontos do caminho, sem o primeiro. */
    function caminho(de, ate) {
      var s = perto(de[0], de[1]); if (s < 0) return [];
      var alvo = perto(ate[0], ate[1], ilha[s]), fim = ilha[alvo] === ilha[s] && cabe(ate[0], ate[1]) && Math.hypot(px(alvo) - ate[0], py(alvo) - ate[1]) < passo * 1.5 ? [ate[0], ate[1]] : [px(alvo), py(alvo)];
      if (s === alvo) return [fim];
      var g = new Float32Array(L * A).fill(1e9), pai = new Int32Array(L * A).fill(-1), pronto = new Uint8Array(L * A), pilha = [], tx = alvo % L, ty = Math.floor(alvo / L);
      function h(c) { return Math.hypot(c % L - tx, Math.floor(c / L) - ty); }
      function poe(c, f) { var i = pilha.length; pilha.push([f, c]); while (i) { var p = (i - 1) >> 1; if (pilha[p][0] <= pilha[i][0]) break; var t = pilha[p]; pilha[p] = pilha[i]; pilha[i] = t; i = p; } }
      function tira() { var r = pilha[0], u = pilha.pop(); if (pilha.length) { pilha[0] = u; var i = 0; for (;;) { var m = i, a = 2 * i + 1, b = a + 1; if (a < pilha.length && pilha[a][0] < pilha[m][0]) m = a; if (b < pilha.length && pilha[b][0] < pilha[m][0]) m = b; if (m === i) break; var t = pilha[m]; pilha[m] = pilha[i]; pilha[i] = t; i = m; } } return r[1]; }
      g[s] = 0; poe(s, h(s));
      while (pilha.length) {
        var c = tira(); if (c === alvo) break; if (pronto[c]) continue; pronto[c] = 1;
        viz(c, function (v, k) { if (g[c] + k < g[v] - 1e-4) { g[v] = g[c] + k; pai[v] = c; poe(v, g[v] + h(v)); } });
      }
      var l = [fim]; for (c = pai[alvo]; c >= 0 && c !== s; c = pai[c]) l.unshift([px(c), py(c)]);
      var r = [], aqui = [de[0], de[1]], i = 0;                      /* estica o caminho: tira as curvas desnecessárias */
      while (i < l.length) { var j = l.length - 1; while (j > i && !reto(aqui, l[j])) j--; r.push(l[j]); aqui = l[j]; i = j + 1; }
      return r;
    }
    function encaixa(p) { if (cabe(p[0], p[1])) return [p[0], p[1]]; var i = perto(p[0], p[1]); return i < 0 ? [p[0], p[1]] : [px(i), py(i)]; }
    return { caminho: caminho, livre: cabe, encaixa: encaixa, pedacos: function () { return n; } };
  }

  /* ---- Bonecos na cena ---- */
  var GESTOS = ["acena", "palmas", "punho", "danca", "pula", "abraco", "mexe"];
  /* o: { onde: elemento que tem o tamanho da cena, W, H, andar, tapa, fundo: [imagem de dia, de noite], camera: função(boneco) } */
  function cena(o) {
    var piso = chao(o.andar), alt = o.andar.altura, larg = alt * 440 / 660, gente = [], quadro = 0, antes = 0, vivo = true;
    function por(b) {
      var e = o.onde.clientWidth / o.W;
      b.el.style.transform = "translate3d(" + ((b.x - larg / 2) * e).toFixed(1) + "px," + ((b.y - alt * 0.9803) * e).toFixed(1) + "px,0)";
      b.el.style.zIndex = Math.round(b.y);
    }
    /* o que está na frente do boneco: só existe na tela enquanto alguém passa por trás */
    var tapas = (o.tapa || []).map(function (t) { return { b: t[0], x: t[1], y: t[2], l: t[3], a: t[4], p: t[5], no: null, liga: false }; });
    function peca(t) {
      var e = document.createElement("div"); e.className = "tapa"; e.style.cssText = "left:" + t.x / o.W * 100 + "%;top:" + t.y / o.H * 100 + "%;width:" + t.l / o.W * 100 + "%;height:" + t.a / o.H * 100 + "%;z-index:" + Math.round(t.b);
      e.style.clipPath = "polygon(" + t.p.map(function (p) { return p[0] + "% " + p[1] + "%"; }).join(",") + ")";
      o.fundo.forEach(function (u, i) { var m = document.createElement("img"); m.alt = ""; m.src = u; m.draggable = false; if (i) m.className = "noite"; m.style.cssText = "left:" + -t.x / t.l * 100 + "%;top:" + -t.y / t.a * 100 + "%;width:" + o.W / t.l * 100 + "%;height:" + o.H / t.a * 100 + "%"; e.appendChild(m); });
      o.onde.appendChild(e); return e;
    }
    function cobre() {
      tapas.forEach(function (t) {
        var sim = gente.some(function (b) { return !b.fora && b.y < t.b && b.x + larg * 0.4 > t.x && b.x - larg * 0.4 < t.x + t.l && b.y > t.y && b.y - alt < t.y + t.a; });
        if (sim === t.liga) return; t.liga = sim; if (sim && !t.no) t.no = peca(t); t.no.style.display = sim ? "" : "none";
      });
    }
    function classe(b, c) { b.corpo.className = "bd " + c + (b.lado < 0 ? " esq" : ""); }
    function novo(c) {                                               /* c: { svg, em: [x,y], nome, bot, rapidez } */
      var p = c.fixo ? c.em : piso.encaixa(c.em || o.andar.inicio), corpo = document.createElement("div"), casca = document.createElement(c.toque ? "button" : "div");
      casca.className = "andante" + (c.toque ? " toca" : ""); if (c.toque) { casca.type = "button"; casca.setAttribute("aria-label", c.rotulo || c.nome); casca.addEventListener("click", c.toque); }
      casca.style.width = larg / o.W * 100 + "%"; casca.style.height = alt / o.H * 100 + "%";
      corpo.style.setProperty("--rit", (1.05 / (c.rapidez || 0.85)).toFixed(2));                 /* passo no ritmo da velocidade */
      corpo.innerHTML = c.svg; casca.appendChild(corpo);
      if (c.nome) { var et = document.createElement("span"); et.className = "nome-b"; et.textContent = c.nome; if (c.bot) { var i = document.createElement("i"); i.textContent = "bot"; et.appendChild(i); } casca.appendChild(et); }
      var b = { el: casca, corpo: corpo, x: p[0], y: p[1], lado: c.lado || 1, rota: [], rapidez: alt * (c.rapidez || 0.85), olha: 2000 + Math.random() * 5000, fim: null, gesto: 0, id: c.id };
      b.vai = function (x, y, depois) { b.rota = piso.caminho([b.x, b.y], [x, y]); b.fim = depois || null; b.gesto = 0; if (b.rota.length) classe(b, "anda"); acorda(); return b.rota.length > 0; };
      b.para = function () { b.rota = []; b.fim = null; classe(b, "parado"); };
      b.faz = function (g) { if (GESTOS.indexOf(g) < 0) return; b.rota = []; b.fim = null; classe(b, "parado"); void b.corpo.offsetWidth; classe(b, g); b.gesto = 2600; acorda(); };
      b.vira = function (x) { if (Math.abs(x - b.x) > 4) { b.lado = x < b.x ? -1 : 1; if (!b.rota.length && !b.gesto) classe(b, "parado"); } };
      b.diz = function (txt) { var v = casca.querySelector(".dito"); if (v) v.remove(); v = document.createElement("span"); v.className = "dito"; v.textContent = txt; casca.appendChild(v); clearTimeout(b.cala); b.cala = setTimeout(function () { v.remove(); }, 4200); };
      b.fica = function (x, y) { b.rota = []; b.x = x; b.y = y; por(b); cobre(); };
      b.veste = function (svg) { corpo.innerHTML = svg; };
      b.some = function () { gente = gente.filter(function (x) { return x !== b; }); casca.remove(); };
      classe(b, "parado"); o.onde.appendChild(casca); gente.push(b); por(b); cobre(); return b;
    }
    function passo(b, dt) {
      if (b.rota.length) {
        var falta = b.rapidez * dt / 1000;
        while (falta > 0 && b.rota.length) {
          var a = b.rota[0], dx = a[0] - b.x, dy = a[1] - b.y, d = Math.hypot(dx, dy);
          if (Math.abs(dx) > 2 && (dx < 0 ? -1 : 1) !== b.lado) { b.lado = dx < 0 ? -1 : 1; classe(b, "anda"); }
          if (d <= falta) { b.x = a[0]; b.y = a[1]; b.rota.shift(); falta -= d; } else { b.x += dx / d * falta; b.y += dy / d * falta; falta = 0; }
        }
        por(b);
        if (!b.rota.length) { classe(b, "parado"); var f = b.fim; b.fim = null; if (f) f(); }
        return;
      }
      if (b.gesto > 0) { b.gesto -= dt; if (b.gesto <= 0) { b.gesto = 0; classe(b, "parado"); } return; }
      b.olha -= dt; if (b.olha <= 0) { if (b.olha > -1600) { if (!/olha/.test(b.corpo.className)) classe(b, "parado olha"); } else { b.olha = 4000 + Math.random() * 6000; classe(b, "parado"); } }   /* parado, vira a cabeça de vez em quando */
    }
    function roda(t) {
      quadro = 0; if (!vivo || !o.onde.isConnected) { vivo = false; return; }
      var dt = Math.min(64, t - (antes || t)); antes = t;
      var andou = gente.some(function (b) { return b.rota.length; }); gente.slice().forEach(function (b) { passo(b, dt); }); if (andou) cobre();
      if (o.camera) { o.camera(dt); gente.forEach(function (b) { var f = !o.visivel(b); if (f !== b.fora) { b.fora = f; b.el.classList.toggle("fora", f); } }); }      /* fora da tela, o boneco não gasta bateria */
      acorda();
    }
    function acorda() { if (!quadro && vivo) quadro = requestAnimationFrame(roda); }
    acorda();
    return { novo: novo, piso: piso, gente: function () { return gente; }, refaz: function () { gente.forEach(por); }, fim: function () { vivo = false; if (quadro) cancelAnimationFrame(quadro); gente.forEach(function (b) { clearTimeout(b.cala); }); gente = []; },
      ponto: function (e) { var r = o.onde.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * o.W, (e.clientY - r.top) / r.height * o.H]; } };
  }
  return { cena: cena, chao: chao, GESTOS: GESTOS };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Andar;

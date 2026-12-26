/* Luta de Classes: movimento dos cenários. Água, navio, caminhão, carros, postes e estrelas.
   Tudo por cima do desenho, com os dados de "vida" em cenas.json. Devagar e suave; com "Reduzir as animações" fica parado. */
var Vida = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function no(tag, classe, css) { var e = document.createElement(tag); if (classe) e.className = classe; if (css) e.style.cssText = css; return e; }
  function pct(v, t) { return (v / t * 100).toFixed(3) + "%"; }

  /* Cada onda é uma crista que sobe e se enrola na ponta. Seis grupos viajam em tempos diferentes: surgem, andam e somem. cor: [dia, noite] ou uma cor só */
  function onda(l) {
    var dx = l[2] - l[0], dy = l[3] - l[1], c = Math.hypot(dx, dy) || 40, k = 1.5, ux = dx / c, uy = dy / c, x0 = l[0] - ux * c * 0.25, y0 = l[1] - uy * c * 0.25;
    function p(a, b) { a *= c * k; b *= c * k; return (x0 + ux * a - uy * b).toFixed(1) + " " + (y0 + uy * a + ux * b).toFixed(1); }
    return "M" + p(-0.1, 0.24) + "C" + p(0.2, 0.25) + " " + p(0.34, 0.12) + " " + p(0.46, -0.05) + "C" + p(0.58, -0.24) + " " + p(0.9, -0.24) + " " + p(0.93, 0) + "C" + p(0.95, 0.2) + " " + p(0.7, 0.23) + " " + p(0.7, 0.07) + "C" + p(0.7, -0.02) + " " + p(0.79, -0.04) + " " + p(0.81, 0.03);
  }
  function ondas(o, W, H) {
    var cores = [].concat(o.cor), svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("class", "ondas"); svg.setAttribute("aria-hidden", "true");
    cores.forEach(function (cor, k) {
      var pai = document.createElementNS(NS, "g"); if (k) pai.setAttribute("class", "noite");
      [0, 1, 2, 3, 4, 5].forEach(function (g) {
        var p = document.createElementNS(NS, "path");
        p.setAttribute("d", o.l.filter(function (_, i) { return i % 6 === g; }).map(onda).join(""));
        p.setAttribute("class", "o" + g); p.setAttribute("stroke", cor); p.setAttribute("stroke-width", (o.grossura || 3) * 1.1); p.setAttribute("stroke-linecap", "round"); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("fill", "none"); pai.appendChild(p);
      });
      svg.appendChild(pai);
    });
    return svg;
  }

  /* d: a cena; onde: elemento com o tamanho dela; img(nome): endereço da imagem; noite, calmo e hora (0 a 24): funções */
  function monta(d, onde, W, H, img, noite, calmo, hora) {
    var v = d.vida; if (!v) return function () {};
    function par(nome, classe) { return ["dia", "noite"].map(function (k, i) { var e = no("img", (i ? "noite " : "") + (classe || "")); e.alt = ""; e.src = img(nome + "-" + k); e.draggable = false; return e; }); }
    if (v.ondas && v.ondas.l && v.ondas.l.length) onde.appendChild(ondas(v.ondas, W, H));
    var pista = no("div", "pista"); onde.appendChild(pista);
    (v.camadas || []).forEach(function (c) { var e = no("div", "camada-v mv-" + (c.move || "nenhum"), "left:" + pct(c.x, W) + ";top:" + pct(c.y, H) + ";width:" + pct(c.w, W) + ";height:" + pct(c.h, H) + (c.z ? ";z-index:" + c.z : "")); par(d.nome + "-" + c.id).forEach(function (i) { e.appendChild(i); }); onde.appendChild(e); });
    if ((v.estrelas || []).length) { var ceu = no("div", "ceu-v noite"); v.estrelas.forEach(function (s, i) { ceu.appendChild(no("i", "", "left:" + pct(s[0], W) + ";top:" + pct(s[1], H) + ";width:" + pct(s[2] * 2, W) + ";animation-duration:" + (2.8 + i * 0.37 % 3).toFixed(2) + "s;animation-delay:-" + (i * 0.83 % 6).toFixed(2) + "s")); }); onde.appendChild(ceu); }
    if ((v.postes || []).length) { var luz = no("div", "luz-v noite"); v.postes.forEach(function (s, i) { luz.appendChild(no("i", "", "left:" + pct(s[0], W) + ";top:" + pct(s[1], H) + ";width:" + pct((s[2] || 20) * 2, W) + ";animation-duration:" + (4 + i * 1.13 % 4).toFixed(2) + "s;animation-delay:-" + (i * 1.7 % 8).toFixed(2) + "s")); }); onde.appendChild(luz); }

    /* piscas: [x, y, w, h, cor em volta, 1 = estrela]. A cor do redor cobre a luz por um instante, como se ela apagasse. */
    if ((v.piscas || []).length) { var pis = no("div", "piscas noite"); v.piscas.forEach(function (s, i) { pis.appendChild(no("i", s[5] ? "e" : "", "left:" + pct(s[0], W) + ";top:" + pct(s[1], H) + ";width:" + pct(s[2], W) + ";height:" + pct(s[3], H) + ";background:" + s[4] + ";animation-duration:" + (s[5] ? 2.6 + i * 0.43 % 3.4 : 9 + i * 1.7 % 14).toFixed(2) + "s;animation-delay:-" + (i * 1.93 % 17).toFixed(2) + "s")); }); onde.appendChild(pis); }

    /* Carros: muitos de manhã, menos depois do almoço, um aumento na volta para casa e quase nenhum à noite. Surgem e somem suave nas pontas da rua. */
    function transito() { var h = hora ? hora() : 12; return noite() ? [1, 13000, 13000] : h < 11.5 ? [9, 700, 1100] : h > 16.5 ? [6, 1500, 1800] : [4, 2600, 3000]; }   /* [carros ao mesmo tempo, espera menor, sorteio] */
    var c = v.carros, relogio = 0, parou = false, rodando = 0, saiu = {};
    function carro() {
      if (parou || !onde.isConnected) return;
      var q = transito(), livres = [], agora = Date.now();
      c.caminhos.forEach(function (_, j) { if (!(saiu[j] > agora - 3600)) livres.push(j); });          /* dois carros na mesma rua saem com distância */
      if (!calmo() && !document.hidden && rodando < q[0] && livres.length) {
        var i = livres[Math.floor(Math.random() * livres.length)]; saiu[i] = agora;
        var k = c.caminhos[i], modelo = c.modelos || 4, e = no("div", "carro", "width:" + pct((k.w || c.w) * 1.25, W)); par("carro-" + (1 + Math.floor(Math.random() * modelo)) + "-" + k.s).forEach(function (x) { e.appendChild(x); });
        var t = 0, trechos = [0], esc = onde.clientWidth / W; for (var j = 1; j < k.p.length; j++) trechos.push(t += Math.hypot(k.p[j][0] - k.p[j - 1][0], k.p[j][1] - k.p[j - 1][1]));
        function em(x) { for (var j = 1; j < trechos.length; j++) if (x <= trechos[j] + 1e-6) { var f = (x - trechos[j - 1]) / (trechos[j] - trechos[j - 1]); return [k.p[j - 1][0] + (k.p[j][0] - k.p[j - 1][0]) * f, k.p[j - 1][1] + (k.p[j][1] - k.p[j - 1][1]) * f]; } return k.p[k.p.length - 1]; }
        var marcos = trechos.concat([t * 0.14, t * 0.86]).sort(function (a, b) { return a - b; });
        pista.appendChild(e); rodando++;
        var dur = t / (c.rapidez || W * 0.055) * 1000;
        var a = e.animate(marcos.map(function (x) { var p = em(x), f = t ? x / t : 0; return { offset: f, transform: "translate(" + (p[0] * esc).toFixed(1) + "px," + (p[1] * esc).toFixed(1) + "px) translate(-50%,-50%)", opacity: Math.min(1, f / 0.14, (1 - f) / 0.14) }; }), { duration: dur, easing: "linear" });
        a.onfinish = a.oncancel = function () { e.remove(); rodando--; };
      }
      relogio = setTimeout(carro, q[1] + Math.random() * q[2]);
    }
    if (c && (c.caminhos || []).length && pista.animate) relogio = setTimeout(carro, 900);
    return function () { parou = true; clearTimeout(relogio); };
  }
  return { monta: monta, ondas: ondas };
})();

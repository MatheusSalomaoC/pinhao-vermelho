/* Luta de Classes: movimento dos cenários. Água, navio, caminhão, carros, postes e estrelas.
   Tudo por cima do desenho, com os dados de "vida" em cenas.json. Devagar e suave; com "Reduzir as animações" fica parado. */
var Vida = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function no(tag, classe, css) { var e = document.createElement(tag); if (classe) e.className = classe; if (css) e.style.cssText = css; return e; }
  function pct(v, t) { return (v / t * 100).toFixed(3) + "%"; }

  /* Os tracinhos da água, em três grupos que vão e vêm em tempos diferentes. cor: [dia, noite] ou uma cor só */
  function ondas(o, W, H) {
    var cores = [].concat(o.cor), svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("class", "ondas"); svg.setAttribute("aria-hidden", "true");
    cores.forEach(function (cor, k) {
      var pai = document.createElementNS(NS, "g"); if (k) pai.setAttribute("class", "noite");
      [0, 1, 2].forEach(function (g) {
        var p = document.createElementNS(NS, "path");
        p.setAttribute("d", o.l.filter(function (_, i) { return i % 3 === g; }).map(function (l) { return "M" + l[0] + " " + l[1] + "L" + l[2] + " " + l[3]; }).join(""));
        p.setAttribute("class", "o" + g); p.setAttribute("stroke", cor); p.setAttribute("stroke-width", o.grossura || 3); p.setAttribute("stroke-linecap", "round"); p.setAttribute("fill", "none"); pai.appendChild(p);
      });
      svg.appendChild(pai);
    });
    return svg;
  }

  /* d: a cena; onde: elemento com o tamanho dela; img(nome): endereço da imagem; noite e calmo: funções */
  function monta(d, onde, W, H, img, noite, calmo) {
    var v = d.vida; if (!v) return function () {};
    function par(nome, classe) { return ["dia", "noite"].map(function (k, i) { var e = no("img", (i ? "noite " : "") + (classe || "")); e.alt = ""; e.src = img(nome + "-" + k); e.draggable = false; return e; }); }
    if (v.ondas && v.ondas.l && v.ondas.l.length) onde.appendChild(ondas(v.ondas, W, H));
    var pista = no("div", "pista"); onde.appendChild(pista);
    (v.camadas || []).forEach(function (c) { var e = no("div", "camada-v mv-" + (c.move || "nenhum"), "left:" + pct(c.x, W) + ";top:" + pct(c.y, H) + ";width:" + pct(c.w, W) + ";height:" + pct(c.h, H)); par(d.nome + "-" + c.id).forEach(function (i) { e.appendChild(i); }); onde.appendChild(e); });
    if ((v.estrelas || []).length) { var ceu = no("div", "ceu-v noite"); v.estrelas.forEach(function (s, i) { ceu.appendChild(no("i", "", "left:" + pct(s[0], W) + ";top:" + pct(s[1], H) + ";width:" + pct(s[2] * 2, W) + ";animation-duration:" + (2.8 + i * 0.37 % 3).toFixed(2) + "s;animation-delay:-" + (i * 0.83 % 6).toFixed(2) + "s")); }); onde.appendChild(ceu); }
    if ((v.postes || []).length) { var luz = no("div", "luz-v noite"); v.postes.forEach(function (s, i) { luz.appendChild(no("i", "", "left:" + pct(s[0], W) + ";top:" + pct(s[1], H) + ";width:" + pct((s[2] || 20) * 2, W) + ";animation-duration:" + (4 + i * 1.13 % 4).toFixed(2) + "s;animation-delay:-" + (i * 1.7 % 8).toFixed(2) + "s")); }); onde.appendChild(luz); }

    /* Carros: poucos de dia, quase nenhum à noite. Surgem e somem suave nas pontas da rua. */
    var c = v.carros, relogio = 0, parou = false, rodando = 0, ultimo = -1;
    function carro() {
      if (parou || !onde.isConnected) return;
      var n = noite();
      if (!calmo() && !document.hidden && rodando < (n ? 1 : 3)) {
        var i = Math.floor(Math.random() * c.caminhos.length); if (i === ultimo) i = (i + 1) % c.caminhos.length; ultimo = i;
        var k = c.caminhos[i], modelo = c.modelos || 4, e = no("div", "carro", "width:" + pct((k.w || c.w) * 1.25, W)); par("carro-" + (1 + Math.floor(Math.random() * modelo)) + "-" + k.s).forEach(function (x) { e.appendChild(x); });
        var t = 0, trechos = [0], esc = onde.clientWidth / W; for (var j = 1; j < k.p.length; j++) trechos.push(t += Math.hypot(k.p[j][0] - k.p[j - 1][0], k.p[j][1] - k.p[j - 1][1]));
        function em(x) { for (var j = 1; j < trechos.length; j++) if (x <= trechos[j] + 1e-6) { var f = (x - trechos[j - 1]) / (trechos[j] - trechos[j - 1]); return [k.p[j - 1][0] + (k.p[j][0] - k.p[j - 1][0]) * f, k.p[j - 1][1] + (k.p[j][1] - k.p[j - 1][1]) * f]; } return k.p[k.p.length - 1]; }
        var marcos = trechos.concat([t * 0.14, t * 0.86]).sort(function (a, b) { return a - b; });
        pista.appendChild(e); rodando++;
        var dur = t / (c.rapidez || W * 0.055) * 1000;
        var a = e.animate(marcos.map(function (x) { var p = em(x), f = t ? x / t : 0; return { offset: f, transform: "translate(" + (p[0] * esc).toFixed(1) + "px," + (p[1] * esc).toFixed(1) + "px) translate(-50%,-50%)", opacity: Math.min(1, f / 0.14, (1 - f) / 0.14) }; }), { duration: dur, easing: "linear" });
        a.onfinish = a.oncancel = function () { e.remove(); rodando--; };
      }
      relogio = setTimeout(carro, n ? 14000 + Math.random() * 14000 : 4500 + Math.random() * 5500);
    }
    if (c && (c.caminhos || []).length && pista.animate) relogio = setTimeout(carro, 900);
    return function () { parou = true; clearTimeout(relogio); };
  }
  return { monta: monta, ondas: ondas };
})();

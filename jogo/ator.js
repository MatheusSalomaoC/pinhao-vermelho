/* Luta de Classes: personagens em camadas que mexem a boca, piscam e gesticulam enquanto falam.
   Cada personagem tem corpo (3 gestos), cabeça, 3 bocas e olhos fechados, todos na mesma tela de 720x800 (arte/falas.json). */
var Ator = (function () {
  "use strict";
  var F = {}, ARTE = "arte/", V = "", vez = 0;
  function img(n, c) { var i = new Image(); i.src = ARTE + n + V; i.alt = ""; i.className = c; i.draggable = false; return i; }
  function preparar(falas, versao) { F = falas || {}; V = versao; }
  function criar(id) {
    var d = document.createElement("div"); d.className = "quem ator"; d.dataset.id = id; d.setAttribute("aria-hidden", "true");
    if (!F[id]) { d.appendChild(img("retrato-" + id, "so")); return d; }
    var b = "fala-" + id + "-", p = F[id].pescoco;
    [1, 2, 3].forEach(function (n) { d.appendChild(img(b + "corpo-" + n, "corpo c" + n + (n === 1 ? " on" : ""))); });
    var c = document.createElement("div"); c.className = "cabeca"; c.style.transformOrigin = p[0] / 7.2 + "% " + p[1] / 8 + "%";
    c.appendChild(img(b + "cabeca", "")); [1, 2, 3].forEach(function (n) { c.appendChild(img(b + "boca-" + n, "boca b" + n)); }); c.appendChild(img(b + "olhos", "olhos"));
    var rb = img(b + "boca-ruim", "r-boca"); rb.onerror = function () { rb.remove(); }; c.appendChild(rb);     /* boca fechada de desagrado */
    d.appendChild(c); return d;
  }
  function troca(d, classe, n) { d.querySelectorAll("." + classe).forEach(function (e, i) { e.classList.toggle("on", i + 1 === n); }); }
  /* fala = o que Som.falar devolveu: as sílabas dizem quando a boca abre */
  function falar(d, fala, calmo) {
    var minha = ++vez, t0 = performance.now() + 120, c = d.querySelector(".cabeca"), gesto = 1, prox = 0.35, boca = 0, i = 0, l = fala.silabas;
    if (!c) { if (!calmo) d.classList.add("quica"); setTimeout(function () { d.classList.remove("quica"); }, fala.fim * 1000); return; }
    (function quadro() {
      if (minha !== vez || !d.isConnected) return;
      var t = (performance.now() - t0) / 1000, b = 0;
      while (i < l.length && l[i].t + l[i].d < t) i++;
      if (i < l.length && t >= l[i].t) { var k = (t - l[i].t) / l[i].d; b = k < 0.2 || k > 0.82 ? 1 : l[i].b; }
      if (t > fala.fim) b = 0;
      if (b !== boca) { boca = b; troca(d, "boca", b); }
      if (!calmo) {
        if (t > prox && t < fala.fim - 0.5) { gesto = gesto === 1 ? (Math.random() < 0.5 ? 2 : 3) : Math.random() < 0.55 ? 1 : 5 - gesto; troca(d, "corpo", gesto); prox = t + 0.9 + Math.random() * 1.1; }
        c.style.transform = t < fala.fim ? "rotate(" + (Math.sin(t * 2.3) * 1.5 + Math.sin(t * 5.1) * 0.6).toFixed(2) + "deg) translateY(" + (Math.sin(t * 7.3) * 0.35).toFixed(2) + "%)" : "";
      }
      if (t > fala.fim) { troca(d, "corpo", 1); return; }
      requestAnimationFrame(quadro);
    })();
  }
  /* resposta ruim: troca cabeça, bocas e olhos pelas versões de cara fechada */
  function humor(d, ruim) {
    var id = d.dataset.id; if (!F[id] || !ruim) return;
    d.classList.add("ruim");
    function troca(seletor, nome) { var e = d.querySelector(seletor); if (!e) return; var bom = e.src; e.onerror = function () { e.onerror = null; e.src = bom; }; e.src = ARTE + "fala-" + id + "-" + nome + V; }
    troca(".cabeca > img", "cabeca-ruim"); [1, 2, 3].forEach(function (n) { troca(".boca.b" + n, "boca-ruim-" + n); }); troca(".olhos", "olhos-ruim");
  }
  return { preparar: preparar, criar: criar, humor: humor, falar: falar, nomes: function () { return Object.keys(F); } };
})();

/* Luta de Classes: o filme do final do Capítulo 1. Sete dias contados com a cidade e as pessoas do jogo.
   Recebe de cap1.js: H (ferramentas), T (textos do capítulo), L (textos da linha), pessoa(lugar, i) e voto (a linha que vence pela eleição).
   Cada plano é uma cena curta: { d: dia, t: legenda, f: função que monta }. As legendas ficam no banco (T().filme e L().filme).
   Um toque passa para o próximo plano; dá para voltar, pausar e pular. Com "Reduzir as animações", nada se mexe e cada plano espera o toque. */
var Filme = function (H) {
  "use strict";
  var el = H.el, NS = 'xmlns="http://www.w3.org/2000/svg"', INK = "#1b0a25", AM = "#f5c400", CREME = "#fff3bd", VERM = "#b3162f";
  function s() { return H.s(); }
  function T() { return H.T(); }
  function L() { return H.L(); }
  function um(l) { return l[Math.floor(Math.random() * l.length)]; }
  function url(svg) { return "url(\"data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) + "\")"; }
  function data(svg) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); }

  /* ---------------- Projetor: um plano de cada vez, com relógio que dá para pausar ---------------- */
  function tocar(planos, depois) {
    var calmo = !!s().calmo, jogo = document.getElementById("jogo"), i = -1, fim = false, parado = false, P = null, antes = 0;
    var tela = el("div", { class: "f-tela", "aria-hidden": "true" }), dia = el("b", { class: "f-dia" }), leg = el("p", { class: "f-leg", role: "status" }), barra = el("div", { class: "f-barra", "aria-hidden": "true" }, planos.map(function () { return el("i", {}, el("u")); }));
    var pausa = el("button", { type: "button", class: "f-b", "aria-label": "Pausar", clique: function (e) { e.stopPropagation(); parar(!parado); } }, "❚❚"), pula = el("button", { type: "button", class: "f-b f-pula", txt: "Pular", clique: function (e) { e.stopPropagation(); sair(); } });
    var volta = el("button", { type: "button", class: "f-z f-volta", "aria-label": "Cena anterior", clique: function () { vai(i - 1); } }), vem = el("button", { type: "button", class: "f-z f-vem", "aria-label": "Próxima cena", clique: function () { vai(i + 1); } });
    var cx = el("section", { class: "filme" + (calmo ? " f-calmo" : ""), role: "dialog", "aria-modal": "true", "aria-label": "O filme dos sete dias" }, [tela, volta, vem, barra, el("div", { class: "f-topo" }, [calmo ? null : pausa, pula]), el("div", { class: "f-pe" }, [dia, leg, calmo ? H.btn("Continuar", function () { vai(i + 1); }, "am") : null])]);
    function parar(q) { parado = q; cx.classList.toggle("f-parou", q); pausa.textContent = q ? "▶" : "❚❚"; pausa.setAttribute("aria-label", q ? "Continuar" : "Pausar"); if (P) P.anims.forEach(function (a) { if (a.playState !== "finished") q ? a.pause() : a.play(); }); }
    function sair() { if (fim) return; fim = true; document.removeEventListener("keydown", tecla); jogo.classList.remove("passando"); depois(); }
    function tecla(e) { if (!cx.isConnected) return document.removeEventListener("keydown", tecla); if (e.key === "ArrowRight") vai(i + 1); else if (e.key === "ArrowLeft") vai(i - 1); else if (e.key === "Escape") sair(); else return; e.preventDefault(); }
    function vai(n) {
      if (fim) return; if (n >= planos.length) return sair(); if (n < 0) n = 0; i = n; if (parado) parar(false);
      var q = planos[n], velho = P, onde = el("div", { class: "f-plano" + (q.k ? " " + q.k : "") }), r = cx.getBoundingClientRect();
      P = { onde: onde, vw: r.width, vh: r.height, u: r.height / 1000, calmo: calmo, t: 0, fila: [], anims: [], dur: Math.max(5600, Math.min(9200, 3000 + q.t.length * 48)) + (q.mais || 0) }; P.larga = P.vw > P.vh;
      P.em = function (ms, f) { P.fila.push([ms, f]); };
      P.anima = function (no, quadros, op) {                                   /* movimento que obedece à pausa; no modo calmo, já aparece no fim */
        var u = quadros[quadros.length - 1], k; if (calmo) { for (k in u) if (k !== "offset" && k !== "easing") no.style[k] = u[k]; return null; }
        op.fill = op.fill || "both"; var a = no.animate(quadros, op); this.anims.push(a); return a;
      };
      tela.appendChild(onde); q.f(P); dia.textContent = q.d; leg.textContent = q.t; [dia, leg].forEach(function (e) { e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; });
      if (velho) { velho.fila = []; if (calmo) velho.onde.remove(); else { onde.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 650, fill: "backwards" }); setTimeout(function () { velho.onde.remove(); }, 660); } }
      [].forEach.call(barra.children, function (b, j) { b.className = j < n ? "ja" : ""; b.firstChild.style.transform = j < n ? "none" : ""; }); if (q.som) q.som(P);
      if (calmo) P.fila.sort(function (a, b) { return a[0] - b[0]; }).splice(0).forEach(function (x) { x[1](); });
    }
    function roda(t) {
      if (fim || !cx.isConnected) return; var dt = Math.min(60, t - (antes || t)); antes = t;
      if (P && !parado && !calmo) { P.t += dt; var X = P; X.fila = X.fila.filter(function (x) { if (x[0] > X.t) return true; x[1](); return false; }); barra.children[i].firstChild.style.transform = "scaleX(" + Math.min(1, P.t / P.dur) + ")"; if (P.t >= P.dur) vai(i + 1); }
      requestAnimationFrame(roda);
    }
    H.tela(cx); jogo.classList.add("passando"); document.addEventListener("keydown", tecla); vai(0); requestAnimationFrame(roda);
  }

  /* ---------------- Gente ---------------- */
  /* x, y: onde fica o pé; alt: altura; tudo em pixels de "pai". o: { g: gesto, lado, bob: imagem parada que balança, roda: cadeira } */
  function gente(p, pai, conf, x, y, alt, o) {
    o = o || {}; var larg = alt * 440 / 660, casca = el("div", { class: "f-g" + (o.k ? " " + o.k : ""), css: "width:" + larg.toFixed(1) + "px;height:" + alt.toFixed(1) + "px;left:" + (x - larg / 2).toFixed(1) + "px;top:" + (y - alt * 0.98).toFixed(1) + "px;z-index:" + Math.round(y) }), corpo;
    var svg = conf.cadeirante ? window.Boneco.cadeirante(H.junta(window.Boneco.PADRAO, conf)) : H.boneco(H.junta(window.Boneco.PADRAO, conf), { pose: "diagonal" });
    if (o.bob) corpo = el("img", { class: "f-bob", alt: "", src: data(svg), draggable: "false", css: "animation-delay:-" + (Math.random() * 2).toFixed(2) + "s;animation-duration:" + (o.bob === 2 ? 0.62 : 2.6 + Math.random()).toFixed(2) + "s" });
    else { corpo = el("div", { class: "bd parado", html: svg }); }
    var virado = el("div", { class: "f-lado" }, corpo); casca.appendChild(virado); pai.appendChild(casca);
    var b = { el: casca, corpo: corpo, x: x, y: y, alt: alt };
    b.faz = function (g) { if (!o.bob) corpo.className = "bd " + g; };
    b.vira = function (l) { virado.style.transform = l < 0 ? "scaleX(-1)" : ""; };
    b.vai = function (dx, dy, ms, atraso, depois) {                      /* anda até lá e para (ou faz um gesto) */
      if (Math.abs(dx) > 2) b.vira(dx); corpo.style.setProperty("--rit", Math.max(0.8, Math.min(2, 1.05 / (Math.hypot(dx, dy) / alt / (ms / 1000)))).toFixed(2));
      p.em(atraso || 0, function () { b.faz("anda"); }); p.anima(casca, [{ transform: "none" }, { transform: "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)" }], { duration: ms, delay: atraso || 0, easing: "linear" });
      p.em((atraso || 0) + ms, function () { b.faz(typeof depois === "string" ? depois : "parado"); if (typeof depois === "function") depois(b); }); return b;
    };
    b.rota = function (pts, ms, atraso, depois) {                        /* o mesmo, por vários pontos: [[dx, dy]...] a partir de onde está */
      var l = [0], q = [[0, 0]].concat(pts), i, tot = 0; for (i = 1; i < q.length; i++) l.push(tot += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
      corpo.style.setProperty("--rit", Math.max(0.8, Math.min(2, 1.05 / (tot / alt / (ms / 1000)))).toFixed(2)); p.em(atraso || 0, function () { b.faz("anda"); });
      for (i = 1; i < q.length; i++) (function (i) { p.em((atraso || 0) + ms * l[i - 1] / tot, function () { if (Math.abs(q[i][0] - q[i - 1][0]) > 2) b.vira(q[i][0] - q[i - 1][0]); }); })(i);
      p.anima(casca, q.map(function (x, i) { return { offset: l[i] / tot, transform: "translate(" + x[0].toFixed(1) + "px," + x[1].toFixed(1) + "px)" }; }), { duration: ms, delay: atraso || 0 }); p.em((atraso || 0) + ms, function () { b.faz(p.calmo ? "parado" : depois || "parado"); }); return b;
    };
    b.vira(o.lado || 1); if (o.g) { if (o.bob || !p.calmo) p.em(200 + Math.random() * 500, function () { b.faz(o.g); }); else b.faz("parado"); } if (o.g && p.calmo) b.faz("parado"); return b;
  }
  function eu() { return s().boneco || window.Boneco.PADRAO; }
  var LUG = ["padaria", "escola", "mercado", "metalurgica", "farmacia", "universidade", "madeireira", "escritorios", "fazenda", "partido"];
  function p1(l, i) { return H.pessoa(l, i).conf; }
  function povo(n, so) { var r = [], l = so || LUG; for (var i = 0; r.length < n; i++) { var k = l[i % l.length], g = T().gente[k]; r.push(p1(k, (Math.floor(i / l.length) + i) % g.length)); } return r; }
  function porto(id) { return window.MORADORES[id]; }

  /* ---------------- Adereços ---------------- */
  function pano() { return '<div class="f-pano">' + window.Bandeira.desenho(s().bandeira, true) + "</div>"; }
  function faixa(pai, txt, x, y, larg, z, k) { var e = el("div", { class: "f-faixa" + (k ? " " + k : ""), txt: txt, css: "left:" + (x - larg / 2) + "px;top:" + y + "px;width:" + larg + "px;z-index:" + z + ";font-size:" + Math.min(larg / Math.max(8, txt.length) * 1.9, larg * 0.13).toFixed(1) + "px" }); pai.appendChild(e); return e; }
  function cartaz(b, txt, cor) { var e = el("div", { class: "f-cartaz", css: "font-size:" + (b.alt * 0.085).toFixed(1) + "px;--c:" + (cor || AM) }, [el("span", { txt: txt })]); b.el.appendChild(e); return e; }
  function bandeirola(b) { var e = el("div", { class: "f-haste", html: pano() }); b.el.appendChild(e); return e; }
  function bola(b, txt) { var e = el("div", { class: "f-balao", txt: txt }); b.el.appendChild(e); return e; }
  function chuva(p) { p.onde.appendChild(el("div", { class: "f-chuva" })); p.onde.appendChild(el("div", { class: "f-chuva dois" })); }
  function confete(p, n) { if (p.calmo) return; var c = [AM, "#d92135", "#fff", "#5a1f82", "#1a8d4f", "#2f7fc4"]; for (var i = 0; i < n; i++) p.onde.appendChild(el("i", { class: "f-conf", css: "left:" + (Math.random() * 100).toFixed(1) + "%;background:" + c[i % 6] + ";animation-duration:" + (3 + Math.random() * 3).toFixed(2) + "s;animation-delay:" + (Math.random() * 3).toFixed(2) + "s;--g:" + Math.floor(Math.random() * 900 - 450) + "deg;--x:" + Math.floor(Math.random() * 120 - 60) + "px" })); }
  function cesta(u, cor) { return '<svg ' + NS + ' viewBox="0 0 100 90" width="' + 100 * u + '"><g stroke="' + INK + '" stroke-width="4" stroke-linejoin="round"><path d="M20 40Q24 10 50 10T80 40" fill="none" stroke-width="7"/><ellipse cx="36" cy="38" rx="17" ry="12" fill="#e0a04a"/><ellipse cx="60" cy="34" rx="18" ry="12" fill="#f5c400"/><circle cx="76" cy="42" r="10" fill="' + (cor || "#d92135") + '"/><path d="M10 44h80l-9 40H19z" fill="#b5762e"/><path d="M14 58h72M17 71h66" fill="none" stroke-width="3"/></g></svg>'; }
  function coisa(pai, html, x, y, z, k) { var e = el("div", { class: "f-c" + (k ? " " + k : ""), html: html, css: "left:" + x + "px;top:" + y + "px;z-index:" + (z || 1) }); pai.appendChild(e); return e; }

  /* ---------------- Planos com os cenários do jogo ---------------- */
  /* c0 e c1: [x do meio, y do meio, tamanho]. No mapa, o tamanho é a aproximação (1 = cobre a tela). Nos lugares, é a altura do boneco em relação à tela. */
  function cenario(p, id, c0, c1, luz) {
    var mapa = id === "mapa", d = H.peca(id), telao = !d.mundo, suf = telao && p.larga ? "-larga" : "", X = telao ? (p.larga ? 1920 : 1080) : d.mundo[0], Y = telao ? (p.larga ? 1080 : 1920) : d.mundo[1], cobre = Math.max(p.vw / X, p.vh / Y);
    function zoom(c) { return mapa ? cobre * c[2] : Math.max(cobre, c[2] * p.vh / d.andar.altura); }
    var z0 = zoom(c0), z1 = zoom(c1 || c0), Z = Math.max(z0, z1), m = el("div", { class: "f-mundo", css: "width:" + X * Z + "px;height:" + Y * Z + "px" });
    function ver(c, z) { var w = p.vw / z, h = p.vh / z, cx = Math.max(w / 2, Math.min(X - w / 2, c[0])), cy = Math.max(h / 2, Math.min(Y - h / 2, c[1] + h * 0.08)); return "translate(" + (-(cx - w / 2) * z).toFixed(1) + "px," + (-(cy - h / 2) * z).toFixed(1) + "px) scale(" + (z / Z).toFixed(4) + ")"; }
    function duas(n, css) { ["dia", "noite"].forEach(function (k) { var e = el("img", { alt: "", src: H.arte(n + "-" + k), draggable: "false", css: css || "inset:0;width:100%;height:100%" }); if (k === "noite") { e.classList.add("f-noite"); if (luz[0] !== luz[1]) p.anima(e, [{ opacity: luz[0] }, { opacity: luz[1] }], { duration: luz[2] || 3500, delay: luz[3] || 600 }); else e.style.opacity = luz[0]; if (!luz[0] && !luz[1]) return; } m.appendChild(e); }); }
    duas(id + suf);
    p.X = X; p.Y = Y; p.Z = Z; p.mundo = m; p.d = d; p.alt = mapa ? 0 : d.andar.altura * Z; p.onde.appendChild(m);
    p.pos = function (o) { return "left:" + o.x * Z + "px;top:" + o.y * Z + "px;width:" + o.w * Z + "px;height:" + o.h * Z + "px"; };
    if (mapa) { (d.sobreposicoes || []).forEach(function (o) { duas("mapa" + suf + "-" + o.id, p.pos(o)); }); if (d.casinha) { var f = H.casa.fachada(d.casinha, p.pos(d.casinha), suf); m.appendChild(f); } ((d.vida || {}).camadas || []).forEach(function (o) { duas("mapa" + suf + "-" + o.id, p.pos(o)); }); }
    p.poe = function (conf, x, y, o) { return gente(p, m, conf, x * Z, y * Z, p.alt, Object.assign({ k: "borda" }, o || {})); };
    /* de um ponto a outro do lugar, na medida do cenário */
    p.traz = function (conf, pts, ms, atraso, depois, o) { var b = p.poe(conf, pts[0][0], pts[0][1], o); b.el.style.zIndex = Math.round(Math.max(pts[0][1], pts[pts.length - 1][1]) * Z); return b.rota(pts.slice(1).map(function (q) { return [(q[0] - pts[0][0]) * Z, (q[1] - pts[0][1]) * Z]; }), ms, atraso, depois); };
    if (c1) p.anima(m, [{ transform: ver(c0, z0) }, { transform: ver(c1, z1) }], { duration: p.dur, easing: "ease-in-out" }); else m.style.transform = ver(c0, z0);
    return m;
  }
  function centro(p, id) { var o = (p.d.lugares || []).filter(function (x) { return x.id === id; })[0]; return o ? [o.x + o.w / 2, o.y + o.h * 0.42] : [p.X / 2, p.Y / 2]; }
  function noMapa(l) { return H.mapa[l] || l; }

  /* ---------------- Rua e praça desenhadas em linhas: nítidas em qualquer tela ---------------- */
  function r(x, y, w, h, c, q) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"' + (q ? ' rx="' + q + '"' : "") + "/>"; }
  function placa(x, y, w, h, t, c, f) { return r(x, y, w, h, c || VERM, 6) + '<text x="' + (x + w / 2) + '" y="' + (y + h * 0.77) + '" font-family="Anton,Impact,Arial Narrow,sans-serif" font-size="' + h * 0.72 + '" text-anchor="middle" stroke="none" fill="' + (f || "#fff") + '"' + (t.length * h * 0.36 > w ? ' textLength="' + (w - 16) + '" lengthAdjust="spacingAndGlyphs"' : "") + ">" + t + "</text>"; }
  function janela(x, y, w, h, acesa) { return r(x, y, w, h, acesa ? "#ffdf8a" : "#a9d8f4", 4) + '<path d="M' + (x + w / 2) + " " + y + "v" + h + "M" + x + " " + (y + h / 2) + "h" + w + '" fill="none" stroke-width="4"/>' + r(x - 7, y + h, w + 14, 9, CREME, 3); }
  function toldo(x, y, w, a, b) { var n = Math.round(w / 34), k = w / n, o = ""; for (var i = 0; i < n; i++) o += '<path d="M' + (x + i * k) + " " + y + "h" + k + "v40a" + k / 2 + " " + k / 2 + " 0 0 1 " + -k + ' 0z" fill="' + (i % 2 ? b : a) + '"/>'; return o; }
  /* cada fachada: largura e desenho com o chão em y = 420 */
  var FACHADAS = {
    padaria: [330, function (n) { return r(10, 70, 310, 350, "#ffe0a3") + r(0, 52, 330, 26, "#9b1228", 4) + placa(80, 92, 170, 46, "PADARIA", "#9b1228", CREME) + janela(34, 165, 62, 66, n) + janela(134, 165, 62, 66, n) + janela(234, 165, 62, 66, n) + r(30, 292, 150, 104, n ? "#ffdf8a" : "#bfe6f7", 4) + '<ellipse cx="62" cy="372" rx="22" ry="13" fill="#c98434"/><ellipse cx="106" cy="372" rx="22" ry="13" fill="#e0a04a"/><ellipse cx="150" cy="372" rx="22" ry="13" fill="#c98434"/>' + r(210, 292, 86, 128, "#7a4428", 4) + '<circle cx="280" cy="360" r="5" fill="#f5c400"/>' + toldo(16, 252, 298, "#d92135", "#fff"); }],
    escola: [420, function (n) { return r(10, 110, 400, 310, "#8fc9ee") + '<path d="M0 112L210 34l210 78z" fill="#1c4f9c"/><circle cx="210" cy="82" r="20" fill="#fff"/><path d="M210 70v12l9 6" fill="none" stroke-width="4"/>' + placa(140, 126, 140, 42, "ESCOLA", "#1c4f9c") + janela(36, 190, 66, 78, n) + janela(128, 190, 66, 78, n) + janela(226, 190, 66, 78, n) + janela(318, 190, 66, 78, n) + r(160, 300, 100, 120, "#7a4428", 4) + '<path d="M210 300v120" />' + janela(48, 306, 72, 70, n) + janela(300, 306, 72, 70, n); }],
    casinhaA: [250, function (n) { return r(16, 200, 218, 220, "#f9a7b4") + '<path d="M0 204L125 112l125 92z" fill="#a8322c"/>' + janela(44, 256, 62, 66, n) + r(146, 270, 62, 150, "#5a1f82", 4) + '<circle cx="196" cy="350" r="5" fill="#f5c400"/>' + r(38, 336, 74, 18, "#8a4a24", 3) + '<circle cx="54" cy="332" r="11" fill="#1a8d4f"/><circle cx="76" cy="328" r="12" fill="#52c27f"/><circle cx="96" cy="332" r="11" fill="#d92135"/>'; }],
    farmacia: [300, function (n) { return r(10, 120, 280, 300, "#e8f3f0") + r(0, 102, 300, 26, "#1a8d4f", 4) + placa(56, 140, 188, 42, "FARMÁCIA", "#1a8d4f") + janela(36, 206, 58, 62, n) + janela(206, 206, 58, 62, n) + '<path d="M138 202h24v22h22v24h-22v22h-24v-22h-22v-24h22z" fill="#1a8d4f"/>' + r(32, 316, 120, 80, n ? "#ffdf8a" : "#bfe6f7", 4) + r(182, 304, 84, 116, "#d8efe8", 4) + '<path d="M224 304v116"/>'; }],
    mercado: [440, function (n) { return r(10, 130, 420, 290, "#ffd34d") + r(0, 108, 440, 30, "#11663a", 4) + placa(120, 150, 200, 50, "MERCADO", "#11663a", "#fff") + janela(34, 226, 70, 46, n) + janela(336, 226, 70, 46, n) + r(28, 322, 130, 76, n ? "#ffdf8a" : "#bfe6f7", 4) + r(180, 312, 84, 108, "#bfe6f7", 4) + '<path d="M222 312v108"/>' + r(286, 322, 126, 76, n ? "#ffdf8a" : "#bfe6f7", 4) + toldo(18, 276, 404, "#11663a", "#fff3bd"); }],
    biblioteca: [370, function (n) { return r(10, 130, 350, 290, "#e9d3ff") + '<path d="M0 132L185 46l185 86z" fill="#5a1f82"/>' + placa(86, 146, 198, 40, "BIBLIOTECA", "#5a1f82") + r(40, 206, 30, 200, "#fff") + r(118, 206, 30, 200, "#fff") + r(222, 206, 30, 200, "#fff") + r(300, 206, 30, 200, "#fff") + janela(80, 236, 28, 90, n) + janela(262, 236, 28, 90, n) + r(156, 270, 58, 150, "#7a4428", 4) + r(0, 404, 370, 18, "#fff3bd", 3); }],
    casinhaB: [260, function (n) { return r(14, 96, 232, 324, "#bfe0a8") + r(4, 80, 252, 24, "#6b3f22", 4) + janela(40, 134, 60, 70, n) + janela(160, 134, 60, 70, n) + r(30, 222, 200, 14, "#fff3bd", 3) + '<path d="M36 222v-34M66 222v-34M96 222v-34M126 222v-34M156 222v-34M186 222v-34M222 222v-34M30 188h198" fill="none" stroke-width="5"/>' + r(40, 286, 70, 134, "#c2453a", 4) + janela(150, 290, 66, 66, n); }]
  };
  function fileira(nomes, noite) {
    var x = 0, o = ""; nomes.forEach(function (n) { var f = FACHADAS[n]; o += '<g transform="translate(' + x + ' 0)">' + f[1](noite) + "</g>"; x += f[0] + 26; });
    return { w: x, svg: "<svg " + NS + ' viewBox="0 0 ' + x + ' 430" width="' + x + '" height="430"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">' + o + "</g></svg>" };
  }
  function morros() {
    var o = '<svg ' + NS + ' viewBox="0 0 1600 260" width="1600" height="260"><g stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"><path d="M-10 270V150Q180 20 420 130T860 110T1300 120T1610 150V270z" fill="#8a45c8"/><path d="M-10 270V200Q240 90 520 190T1080 170T1610 200V270z" fill="#d6455c"/>', cor = ["#f7b7a0", "#ffe58a", "#e9d3ff", "#bfe0ee", "#cfe8c9"], tel = ["#a8465a", "#9b1228", "#5a1f82", "#1f5f9e", "#2c7a4a"], x = -10;
    for (var i = 0; x < 1600; i++) { var w = 58 + (i * 37) % 34, h = 44 + (i * 53) % 62; o += r(x, 262 - h, w, h, cor[i % 5]) + (h < 72 ? '<path d="M' + (x - 5) + " " + (262 - h) + "l" + (w / 2 + 5) + " -26l" + (w / 2 + 5) + ' 26z" fill="' + tel[i % 5] + '"/>' : r(x - 4, 256 - h, w + 8, 8, tel[i % 5])) + r(x + 12, 262 - h + 14, 13, 15, "#fff3bd") + r(x + w - 25, 262 - h + 14, 13, 15, "#fff3bd"); x += w + (i % 3) * 9; }
    return o + "</g></svg>";
  }
  function ceu(p, de, ate, ms) {                                              /* noite, madrugada, dia, tarde */
    var C = { noite: "linear-gradient(#0f0a2c,#2a1f6b 60%,#4b2f86)", alva: "linear-gradient(#3a2a86,#c2577f 55%,#ffb45e)", dia: "linear-gradient(#f5c400,#ffe58a 60%,#fff3bd)", tarde: "linear-gradient(#ef6b3a,#ffb45e 60%,#ffe0a3)", chuva: "linear-gradient(#4c4a68,#7d7b98 60%,#a7a5bd)" };
    p.onde.appendChild(el("div", { class: "f-ceu", css: "background:" + C[de] })); if (ate) { var e = el("div", { class: "f-ceu", css: "background:" + C[ate] }); p.onde.appendChild(e); p.anima(e, [{ opacity: 0 }, { opacity: 1 }], { duration: ms || 4500, delay: 400 }); }
  }
  function sol(p, x, y0, y1, ms) { var t = 190 * p.u, e = el("div", { class: "f-sol", css: "width:" + t + "px;height:" + t + "px;left:" + (x - t / 2) + "px;top:0" }); p.onde.appendChild(e); p.anima(e, [{ transform: "translateY(" + y0 * p.u + "px)" }, { transform: "translateY(" + y1 * p.u + "px)" }], { duration: ms, easing: "ease-out" }); }
  function camada(p, svg, w, h, y, vel, k) {                                /* desenho que se repete de lado; vel: quanto anda por segundo */
    var u = p.u, larg = w * u, e = el("div", { class: "f-cam " + (k || ""), css: "height:" + h * u + "px;top:" + y * u + "px;width:" + (p.vw + larg * 2) + "px;left:" + -larg / 2 + "px;background:" + url(svg) + " 0 0/" + larg + "px 100% repeat-x" });
    p.onde.appendChild(e); if (vel) { var d = vel * u * p.dur / 1000; p.anima(e, [{ transform: "none" }, { transform: "translateX(" + -Math.min(d, larg * 1.4) + "px)" }], { duration: p.dur, easing: "linear" }); } return e;
  }
  function chao(p, y, vel) {
    var u = p.u; p.onde.appendChild(el("div", { class: "f-chao", css: "top:" + y * u + "px" }));
    camada(p, "<svg " + NS + ' viewBox="0 0 240 400" width="240" height="400" preserveAspectRatio="none">' + r(0, 0, 240, 44, "#e4dbe6") + '<path d="M0 3H240M0 44H240M120 3v41" stroke="' + INK + '" stroke-width="5" fill="none"/>' + r(0, 47, 240, 353, "#4b3a6b") + r(30, 190, 130, 13, AM, 4) + "</svg>", 240, 400, y, vel);
  }
  function rua(p, op) { ceu(p, op.ceu || "dia"); if (op.sol) sol(p, p.vw * 0.78, 90, 60, p.dur); camada(p, morros(), 1600, 260, 330, (op.vel || 0) * 0.18); var f = fileira(op.casas || ["padaria", "escola", "casinhaA", "farmacia", "mercado", "casinhaB", "biblioteca"], op.noite); camada(p, f.svg, f.w, 430, 226, op.vel); chao(p, 650, op.vel); return f; }

  /* a marcha: quem está na frente anda de verdade; quem vem atrás balança com cartazes e bandeiras */
  function marcha(p, faixas) {
    var u = p.u, vel = 120, g = el("div", { class: "f-grupo" }), larg = p.vw, i; rua(p, { vel: vel, sol: 1 }); p.onde.appendChild(g);
    var gen = povo(40), k = 0, cores = [AM, "#fff", "#ff9d5c", "#9be0b0"], w = larg / u;
    function linha(y, alt, passo, desl, f) { for (var x = desl; x < w + 60; x += passo) f(gen[k++ % gen.length], x * u, y * u, alt * u, k); }
    linha(716, 196, 84, 10, function (c, x, y, a, n) { var b = gente(p, g, c, x, y, a, { bob: 2 }); if (n % 3 === 0) bandeirola(b); else if (n % 3 === 1) cartaz(b, um(T().filme.cartazes), cores[n % 4]); });
    linha(752, 214, 92, -20, function (c, x, y, a, n) { var b = gente(p, g, c, x, y, a, { bob: 2 }); if (n % 4 === 0) bandeirola(b); });
    var frente = Math.min(9, Math.ceil(w / 112)), passo = w / frente; for (i = 0; i < frente; i++) { var b = gente(p, g, i === Math.floor(frente / 2) ? eu() : gen[(k + i * 3) % gen.length], (passo * (i + 0.5)) * u, 806 * u, 236 * u, { g: "anda" }); b.corpo.style.setProperty("--rit", 1.55); if (p.calmo) b.faz("parado"); }
    var n = p.larga ? 3 : 1, L1 = p.larga ? larg / 3.35 : larg * 0.94; for (i = 0; i < n; i++) (function (i) { var e = faixa(g, faixas[i % faixas.length], larg * (i + 0.5) / n, 688 * u, L1, 1000, "vento"); if (faixas.length > n) for (var j = 1; j < 3; j++) (function (j) { p.em(p.dur * j / 3, function () { if (p.calmo) return; p.anima(e, [{ transform: "scaleY(1)" }, { transform: "scaleY(.04)" }, { transform: "scaleY(1)" }], { duration: 460, fill: "none" }); setTimeout(function () { var t = faixas[(i + j * n) % faixas.length]; e.textContent = t; e.style.fontSize = Math.min(L1 / t.length * 1.9, L1 * 0.13) + "px"; }, 230); }); })(j); })(i);
    p.anima(g, [{ transform: "translateX(" + -larg * 0.5 + "px)" }, { transform: "none" }], { duration: 2300, easing: "ease-out" });
  }

  /* a praça: prefeitura ao fundo, palco no meio, mastro com a bandeira do grupo e a cidade em volta */
  function praca(p) {
    var u = p.u, m = p.vw / 2, V = L().filme, i; ceu(p, "alva", "dia", 5000); sol(p, m + 150 * u, 330, 70, 6500); camada(p, morros(), 1600, 260, 300, 0);
    var pref = '<svg ' + NS + ' viewBox="0 0 620 400" width="' + 620 * u + '"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round">' + r(20, 130, 580, 260, "#fff0d2") + '<path d="M150 134L310 46l160 88z" fill="#1c4f9c"/><circle cx="310" cy="104" r="19" fill="#fff"/><path d="M310 93v11l8 6" fill="none" stroke-width="4"/>' + r(8, 122, 604, 18, "#1c4f9c", 3) + [46, 126, 446, 526].map(function (x) { return janela(x, 172, 48, 70); }).join("") + [196, 252, 340, 396].map(function (x) { return r(x, 142, 26, 236, "#fff"); }).join("") + r(284, 220, 52, 160, "#7a4428", 3) + [46, 126, 446, 526].map(function (x) { return janela(x, 286, 48, 60); }).join("") + r(0, 378, 620, 16, "#e4dbe6", 3) + "</g></svg>"; coisa(p.onde, pref, m - 310 * u, 196 * u, 2);
    var f = fileira(["casinhaA", "padaria", "escola"], false), g = fileira(["mercado", "casinhaB", "biblioteca"], false); if (p.larga) { coisa(p.onde, f.svg.replace(/width="[\d.]+" height="430"/, 'width="' + f.w * 0.86 * u + '"'), m - 330 * u - f.w * 0.86 * u, 219 * u, 1); coisa(p.onde, g.svg.replace(/width="[\d.]+" height="430"/, 'width="' + g.w * 0.86 * u + '"'), m + 340 * u, 219 * u, 1); }
    p.onde.appendChild(el("div", { class: "f-praca", css: "top:" + 584 * u + "px" }));
    var palco = el("div", { class: "f-palco", css: "left:" + (m - 230 * u) + "px;top:" + 606 * u + "px;width:" + 460 * u + "px;height:" + 62 * u + "px" }, [el("span", { txt: V.placa })]); p.onde.appendChild(palco); if (s().modelo === "leninista") { var es = palco.firstChild; es.style.cssText = "position:absolute;left:0;right:0;text-align:center;top:" + -8 * u + "px;z-index:1"; palco.style.zIndex = 651; palco.style.background = "none"; palco.style.border = "0"; palco.style.boxShadow = "none"; }
    palco.style.fontSize = Math.min(30, 460 / V.placa.length * 1.7) * u + "px";
    /* mastro: a bandeira sobe com o sol */
    var mt = p.larga ? 205 : 212, bx = m - (p.larga ? 300 : 196) * u, mastro = el("div", { class: "f-mastro", css: "left:" + bx + "px;top:" + mt * u + "px;height:" + (650 - mt) * u + "px" }), tela = el("canvas", { class: "f-tremula" }), pn = el("div", { class: "f-sobe", css: "width:" + (p.larga ? 270 : 214) * u + "px" }, tela); mastro.appendChild(pn); p.onde.appendChild(mastro); window.Bandeira.tremular(tela, s().bandeira, p.calmo);
    p.anima(pn, [{ transform: "translateY(" + (480 - mt) * u + "px)" }, { transform: "none" }], { duration: 3400, delay: 700, easing: "ease-in-out" });
    /* a cidade em volta, de frente para quem assiste */
    var w = p.vw / u, gen = povo(40), k = 0; [[846, 192, 78, 12], [918, 224, 96, -24]].forEach(function (q, j) { var n = Math.ceil((w + 40) / q[2]), vivos = 0; for (i = 0; i < n; i++) { var x = q[3] + i * q[2], vivo = j === 1 && vivos < 5 && (n < 7 || i % Math.ceil(n / 5) === 1); if (vivo) vivos++; var b = gente(p, p.onde, gen[k++ % 40], x * u, q[0] * u, q[1] * u, vivo ? { g: um(["punho", "palmas", "pula", "acena"]), lado: x < w / 2 ? 1 : -1 } : { bob: 1, lado: x < w / 2 ? 1 : -1 }); if (!vivo && k % 4 === 0 && Math.abs(x - w / 2) > 190) bandeirola(b); } });
    p.em(3900, function () { confete(p, 60); if (!p.calmo) H.fogos(p.onde, 7); }); return { m: m, u: u, y: 636, z: 640 };
  }

  /* ---------------- Os planos ---------------- */
  var CENAS = {
    vespera: function (p) {                                                /* sede de noite, o relógio corre até as cinco */
      var a = p.larga ? 0.3 : 0.2; cenario(p, "partido", [1000, 620, a * 0.92], [1010, 660, a * 1.12], [1, 1]); p.onde.appendChild(el("div", { class: "f-quente" }));
      p.poe(p1("partido", 0), 890, 552, {}); p.poe(p1("partido", 1), 1080, 552, { lado: -1, g: "fala" }); p.poe(eu(), 730, 715, { g: "fala" }); p.poe(porto("operador"), 1290, 660, { lado: -1 }); p.poe(p1("universidade", 0), 1330, 850, { lado: -1, g: "olha" }); p.poe(p1("padaria", 0), 1120, 890, { lado: -1 }); p.poe(p1("partido", 2), 975, 890, { g: "olha" });
      var rel = el("div", { class: "f-rel", txt: "22:00" }); p.onde.appendChild(rel); [[22, 0], [23, 30], [1, 0], [2, 30], [4, 0], [5, 0]].forEach(function (h, i) { p.em(600 + i * 760, function () { rel.textContent = ("0" + h[0]).slice(-2) + ":" + ("0" + h[1]).slice(-2); if (i === 5) rel.classList.add("fim"); }); });
    },
    porto: function (p) {                                                  /* o portão do porto ao amanhecer; o guindaste para */
      var u = p.u, m = p.vw / 2, A = T().filme.avisos; ceu(p, "noite", "alva", 5000); sol(p, m + 120 * u, 520, 250, p.dur);
      p.onde.appendChild(el("div", { class: "f-mar", css: "top:" + 440 * u + "px;height:" + 180 * u + "px" }));
      var navio = coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 620 230" width="' + 620 * u + '"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"><path d="M10 130h600l-46 92H60z" fill="#1c4f9c"/><path d="M20 152h580" fill="none"/>' + [[60, "#d92135"], [142, "#f5c400"], [224, "#1a8d4f"], [306, "#e8721c"]].map(function (c, i) { return r(c[0], 84, 78, 44, c[1]) + (i % 2 ? r(c[0], 40, 78, 44, ["", "#8a45c8", "", "#5bb3e0"][i]) : ""); }).join("") + r(430, 40, 96, 90, "#fff") + janela(444, 56, 26, 26, 1) + janela(486, 56, 26, 26, 1) + r(460, 6, 34, 36, "#9b1228") + "</g></svg>", m - 420 * u, 330 * u, 2, "f-boia");
      var gx = m + (p.larga ? 330 : 96) * u, guin = coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 330 470" width="' + 330 * u + '"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M190 120L150 460M230 120l40 340M176 240h68M168 330h86M160 420h100M176 240l78 90M244 240l-76 90" fill="none" stroke-width="13" stroke="' + INK + '"/><path d="M190 120L150 460M230 120l40 340M176 240h68M168 330h86M160 420h100M176 240l78 90M244 240l-76 90" fill="none" stroke-width="6" stroke="#f5c400"/>' + r(170, 70, 90, 54, "#d92135", 4) + janela(182, 80, 30, 26, 1) + '<path d="M14 60h306v18H14z" fill="#f5c400"/><path d="M210 12L30 60M210 12l100 48M210 12v48" fill="none" stroke-width="5"/><g class="f-gancho"><path d="M60 78v110" fill="none" stroke-width="5"/>' + r(18, 188, 86, 50, "#1a8d4f") + "</g></g></svg>", gx, 168 * u, 3);
      p.em(2500, function () { guin.classList.add("para"); }); navio.style.zIndex = 2;
      var portao = coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 900 260" width="' + 900 * u + '"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round">' + r(0, 96, 250, 164, "#d98a5c") + r(650, 96, 250, 164, "#d98a5c") + r(0, 84, 250, 18, CREME) + r(650, 84, 250, 18, CREME) + r(238, 40, 34, 220, "#8f1024") + r(628, 40, 34, 220, "#8f1024") + placa(222, 4, 456, 54, A.porto, "#8f1024", CREME) + '<path d="' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { return "M" + (286 + i * 30) + " 92v168"; }).join("") + 'M274 120h352M274 226h352" fill="none" stroke-width="7" stroke="#4a4650"/></g></svg>', m - 450 * u, 402 * u, 5); portao.style.zIndex = 5;
      if (p.larga) [-1, 1].forEach(function (l) { p.onde.appendChild(el("div", { class: "f-muro", css: "top:" + 498 * u + "px;height:" + 164 * u + "px;" + (l < 0 ? "left:0;right:" + (m + 448 * u) + "px" : "right:0;left:" + (m + 448 * u) + "px") })); });
      chao(p, 656, 0); var f = faixa(p.onde, A.greve, m, 470 * u, 330 * u, 600, "grande"); p.anima(f, [{ transform: "scaleY(0)", transformOrigin: "50% 0" }, { transform: "scaleY(1.1)", transformOrigin: "50% 0", offset: 0.8 }, { transform: "scaleY(1)", transformOrigin: "50% 0" }], { duration: 700, delay: 3300 });
      var q = [["estivadora", -150, 760], ["operador", 10, 744], ["conferente", 160, 764], ["motorista", -290, 750], ["cozinheira", 300, 750]]; if (!p.larga) q = q.slice(0, 3);
      q.forEach(function (x, i) { var de = i % 2 ? 1 : -1, dx = p.vw * 0.62, b = gente(p, p.onde, porto(x[0]), m + x[1] * u + de * dx, x[2] * u, 224 * u, {}); b.vai(-de * dx, 0, 2100, 300 + i * 160, "punho"); });
      var eu_ = gente(p, p.onde, eu(), m - 70 * u, 1000 * u, 250 * u, {}); eu_.vai(0, -150 * u, 1500, 1500, "punho"); eu_.el.style.zIndex = 900;
      gente(p, p.onde, porto("analista"), m + (p.larga ? 420 : 176) * u, 842 * u, 214 * u, { lado: -1 }).el.style.zIndex = 880;
    },
    cidade: function (p) {                                                 /* o mapa: a bandeira sobe em um lugar de cada vez */
      var l = ["padaria", "mercado", "farmacia", "escola", "universidade", "escritorios", "fabrica-1", "fabrica-2", "campo", "biblioteca", "prefeitura"], a = p.larga ? [[1150, 700, 1.5], [860, 540, 1.02]] : [[500, 1300, 1.6], [540, 900, 1.02]];
      cenario(p, "mapa", a[0], a[1], [0, 0]); var n = 0, conta = el("div", { class: "f-conta" }, [el("b", { txt: "0" }), " de " + l.length + " lugares"]); p.onde.appendChild(conta);
      l.forEach(function (id, i) { p.em(700 + i * 420, function () { sobe(p, id); conta.firstChild.textContent = ++n; }); });
    },
    marcha: function (p) { marcha(p, H.voto() ? T().filme.faixas_campanha : T().filme.faixas); },
    padaria: function (p) {
      var a = p.larga ? 0.3 : 0.23; cenario(p, "padaria", [840, p.larga ? 500 : 560, a * 0.9], [880, p.larga ? 640 : 700, a * 1.05], [1, 0, 3600]); bola(p.poe(H.pessoa("padaria", "dono").conf, 700, 640, { g: "fala" }), "🍞");
      p.poe(p1("padaria", 0), 970, 508, { g: "mexe" }); p.poe(p1("padaria", 1), 1290, 650, { lado: -1, g: "acena" });
      [["estivadora", 1060], ["motorista", 880], ["operador", 700]].forEach(function (x, i) { p.traz(porto(x[0]), [[470, 1092], [x[1], 1092]], 1700 + (2 - i) * 500, 300 + i * 650, ["acena", "palmas", "acena"][i]); });
      if (!p.calmo) for (var i = 0; i < 5; i++) p.mundo.appendChild(el("i", { class: "f-fumo", css: "left:" + (740 + i * 9) * p.Z + "px;top:" + 60 * p.Z + "px;animation-delay:" + i * 0.7 + "s" }));
    },
    mercado: function (p) {
      var a = p.larga ? 0.3 : 0.23; cenario(p, "mercado", [850, 1420, a * 0.95], [830, 1480, a * 1.12], [0, 0]); bola(p.poe(H.pessoa("mercado", "dono").conf, 800, 1500, { g: "fala" }), "🧺");
      p.poe(p1("mercado", 0), 680, 1545, { g: "acena" }); p.poe(p1("mercado", 4), 990, 1640, { lado: -1, g: "palmas" }); p.poe(p1("mercado", 1), 930, 1420, { lado: -1, g: "mexe" });
      for (var i = 0; i < 6; i++) (function (i) { var e = coisa(p.mundo, cesta(1.05 * p.Z, ["#d92135", "#1a8d4f", "#5a1f82"][i % 3]), (690 + i % 3 * 118 - (i > 2 ? 30 : 0)) * p.Z, (1545 + Math.floor(i / 3) * 80) * p.Z, 9500 + i); p.anima(e, [{ transform: "translateY(-140px)", opacity: 0 }, { transform: "translateY(8px)", opacity: 1, offset: 0.8 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 700 + i * 480 }); })(i);
    },
    farmacia: function (p) {
      var a = p.larga ? 0.3 : 0.23; cenario(p, "farmacia", [700, 1380, a * 0.92], [680, 1480, a * 1.12], [0.2, 1, 2200]); p.onde.appendChild(el("div", { class: "f-quente" }));
      p.poe(H.pessoa("farmacia", "dono").conf, 760, 1412, { g: "fala" }); p.poe(p1("farmacia", 0), 560, 1540, { g: "acena" }); p.poe(p1("farmacia", 4), 925, 1430, { lado: -1 });
      p.traz(p1("escola", 1), [[600, 2050], [660, 1690]], 2600, 500, "acena"); p.traz(p1("partido", 2), [[440, 2060], [600, 1980], [625, 1860]], 2900, 900);
    },
    acordo: function (p) {                                                 /* escritórios, de noite e com chuva: a proposta chega dividida */
      var a = p.larga ? 0.32 : 0.23, T2 = { calca: "social", calcaCor: "#2a2430", tenis: "social", tenisCor: "#2a2430", blusa: "camisa", paleto: "social" }; cenario(p, "escritorios", [920, 640, a * 0.9], [920, 700, a * 1.08], [1, 1]); chuva(p);
      p.poe(H.junta({ genero: "masculino", pele: "p3", cabelo: "curto", cabeloCor: "#8e8690", blusaCor: "#ffffff", paletoCor: "#2a2430", acessorios: { pescoco: "gravata" } }, T2), 800, 552, { g: "fala" }); p.poe(H.junta({ genero: "feminino", pele: "p2", cabelo: "coque", blusaCor: "#dfe6f2", paletoCor: "#4a4650" }, T2), 1090, 552, { lado: -1 });
      p.poe(eu(), 720, 905, { g: "olha" }); p.poe(porto("estivadora"), 900, 912, { lado: 1 }); p.poe(p1("escola", 0), 1090, 905, { lado: -1 });
      var c = el("div", { class: "f-carta" }, [el("i"), el("i"), el("i"), el("b", { txt: T().filme.avisos.acordo }), el("i"), el("i")]); p.onde.appendChild(c); p.anima(c, [{ transform: "translate(-50%,-40%) rotate(-14deg) scale(.2)", opacity: 0 }, { transform: "translate(-50%,-50%) rotate(-4deg) scale(1)", opacity: 1, offset: 0.16 }, { transform: "translate(-50%,-50%) rotate(-3deg) scale(1)", opacity: 1, offset: 0.78 }, { transform: "translate(-50%,-64%) rotate(-3deg) scale(.34)", opacity: 1 }], { duration: 3600, delay: 1500, easing: "ease-in-out" });
    },
    decide: function (p) {                                                 /* cada linha decide do seu jeito, em volta da mesma mesa */
      var m = s().modelo, roda = m === "zapatista" || m === "maoista", a = p.larga ? 0.3 : 0.2, c = [["partido", 3, 740, 560], ["padaria", 0, 885, 548], ["escola", 0, 1040, 548], ["mercado", 0, 1195, 560], ["farmacia", 0, 1300, 730], ["universidade", 0, 1160, 892], ["escritorios", 1, 975, 892], ["metalurgica", 1, 710, 760]], n = c.length;
      cenario(p, "partido", [1010, p.larga ? 590 : 680, a * 1.12], [1010, p.larga ? 590 : 660, a * 0.96], [1, 1]); chuva(p); p.onde.appendChild(el("div", { class: "f-quente" }));
      c.forEach(function (q, i) {
        var b = p.poe(p1(q[0], q[1]), q[2], q[3], { lado: q[2] > 1010 ? -1 : 1 }); if (m === "anarquista") cartaz(b, H.nome(q[0]).toUpperCase(), [AM, "#fff"][i % 2]); if (p.calmo) return;
        if (roda) { p.em(400 + i * 560, function () { b.faz("fala"); bola(b, "…"); }); p.em(1100 + i * 560, function () { b.faz("parado"); var x = b.el.querySelector(".f-balao"); if (x) x.remove(); }); p.em(700 + n * 560 + i * 50, function () { b.faz(m === "maoista" ? "punho" : "palmas"); }); }
        else p.em(m === "anarquista" ? 700 + i * 430 : 1900 + (i % 3) * 90, function () { b.faz("punho"); });
      });
    },
    contas: function (p) { mural(p, "partido", H.T().filme.avisos.contas); },
    debate: function (p) {
      var a = p.larga ? 0.3 : 0.2, f = povo(5); cenario(p, "prefeitura", [860, p.larga ? 640 : 620, a * 1.15], [920, p.larga ? 790 : 800, a], [0, 0]); p.poe(eu(), 590, 700, { g: "fala" }); p.poe(p1("universidade", 2), 960, 560, { lado: -1 }); p.poe(p1("escola", 0), 1180, 560, { lado: -1, g: "olha" });
      [[600, 1200], [765, 1245], [925, 1200], [1085, 1250], [1240, 1195]].forEach(function (x, i) { var b = p.poe(f[i], x[0], x[1], { lado: i > 2 ? -1 : 1 }); p.em(1200 + i * 700, function () { if (!p.calmo) b.faz(i % 2 ? "acena" : "palmas"); }); });
    },
    cooperativa: function (p) {
      var a = p.larga ? 0.3 : 0.22; cenario(p, "metalurgica", [860, 860, a * 0.95], [960, 1160, a * 1.08], [0, 0]); [[700, 1120, "mexe"], [885, 1170, "mexe"], [1040, 1100, "fala"], [1130, 1290, "acena"]].forEach(function (x, i) { p.poe(p1("metalurgica", i), x[0], x[1], { g: x[2], lado: i > 1 ? -1 : 1 }); });
      [["fazenda", 0, 1060, 1430], ["madeireira", 1, 1170, 1480], ["escola", 3, 1075, 1580]].forEach(function (x, i) { p.traz(p1(x[0], x[1]), [[x[2] + 60, x[3] + 230], [x[2], x[3]]], 1900, 400 + (2 - i) * 100 + i * 300, ["acena", "palmas", "palmas"][i], { lado: -1 }); });
    },
    vesperaVoto: function (p) {                                            /* mapa de noite: caronas cruzam a cidade */
      var a = p.larga ? [[960, 540, 1.02], [1100, 600, 1.35]] : [[540, 980, 1.02], [600, 1150, 1.4]]; cenario(p, "mapa", a[0], a[1], [0, 1, 2400, 200]); comboio(p, 7, [1, 2, 3, 4]);
    },
    casas: function (p) {                                                  /* de porta em porta */
      var u = p.u, w = p.vw / u; rua(p, { casas: ["casinhaA", "casinhaB"], sol: 1 }); var passo = 512, m = w / 2;
      [-1, 0, 1, 2].forEach(function (i) { var x = m + (i - 0.5) * passo * 0.92; if (x < -80 || x > w + 80) return; var b = gente(p, p.onde, p1(LUG[i + 1], i + 1), (x + 74) * u, 700 * u, 210 * u, { lado: -1, g: i % 2 ? "acena" : "fala" }), d = gente(p, p.onde, i === 0 ? eu() : p1("partido", (i + 4) % 4), (x - 300) * u, 742 * u, 222 * u, {}); d.vai(280 * u, 0, 2200, 200 + Math.abs(i) * 500, "fala"); folha(d); });
    },
    voto: function (p) {                                                   /* a fila na prefeitura: cada um dá um passo quando a pessoa da frente vota */
      var a = p.larga ? 0.3 : 0.21, c = povo(6), F = [[800, 1935], [960, 1790], [915, 1665], [865, 1545], [820, 1425], [845, 1300], [890, 1180], [935, 1060]], i; cenario(p, "prefeitura", [900, 1480, a * 0.92], [890, 1640, a * 1.06], [0, 0]);
      p.poe(p1("prefeitura", 0), 1030, 1935, { lado: -1, g: "olha" }); urna(p, 895, 1950); for (i = 1; i < F.length; i++) (function (i) { p.traz(i === 1 ? eu() : c[i - 2], [F[i], F[i - 1]], 1300, 1500 + i * 130, i === 1 ? "mexe" : "parado", { lado: i % 2 ? 1 : -1 }); })(i);
      var v = el("div", { class: "f-voto" }); p.mundo.appendChild(v); v.style.cssText = "left:" + 888 * p.Z + "px;top:" + 1800 * p.Z + "px;z-index:9999"; p.anima(v, [{ transform: "translateY(-40px)", opacity: 0 }, { transform: "translateY(-10px)", opacity: 1, offset: 0.4 }, { transform: "translateY(" + 40 * p.Z + "px)", opacity: 1, offset: 0.9 }, { transform: "translateY(" + 50 * p.Z + "px)", opacity: 0 }], { duration: 1300, delay: 3300, fill: "none" });
    },
    contagem: function (p) {
      var a = p.larga ? 0.3 : 0.21, g = povo(4); cenario(p, "prefeitura", [930, 960, a], [930, 1000, a * 1.12], [0, 1, 2600]); urna(p, 930, 1250); p.poe(p1("prefeitura", 0), 795, 1240, { g: "mexe" }); p.poe(p1("prefeitura", 3), 1060, 1240, { lado: -1, g: "olha" }); [[640, 1265], [1215, 1255], [580, 1080], [1290, 1060]].forEach(function (x, i) { var b = p.poe(g[i], x[0], x[1], { lado: i % 2 ? -1 : 1 }); p.em(5200, function () { if (!p.calmo) b.faz("pula"); }); });
      var Q = el("div", { class: "f-placar" }, [[L().filme.placa, 0.92, VERM], [T().filme.avisos.outras, 0.44, "#6b5a78"]].map(function (x) { var b = el("u", { css: "background:" + x[2] }); p.anima(b, [{ transform: "scaleX(.02)" }, { transform: "scaleX(" + x[1] * 0.4 + ")", offset: 0.5 }, { transform: "scaleX(" + x[1] + ")" }], { duration: 4400, delay: 700, easing: "ease-in-out" }); return el("div", {}, [el("span", { txt: x[0] }), el("i", {}, b)]); })); p.onde.appendChild(Q);
    },
    sol: function (p) { var a = p.larga ? [[960, 200, 1.35], [960, 560, 1.02]] : [[620, 200, 1.5], [540, 960, 1.02]]; cenario(p, "mapa", a[0], a[1], [1, 0, 4200, 300]); ["padaria", "mercado", "farmacia", "escola", "universidade", "escritorios", "fabrica-1", "fabrica-2", "campo", "biblioteca", "prefeitura", "partido"].forEach(function (id) { sobe(p, id, true); }); comboio(p, 5, [1, 2, 3, 4], 2600); },
    /* ---- a virada, uma para cada linha ---- */
    leninista1: function (p) {
      var a = p.larga ? 0.3 : 0.21; cenario(p, "escritorios", [860, 1150, a * 0.95], [720, 1620, a * 1.06], [1, 1]); [0, 1, 2].forEach(function (i) { var b = p.traz({ genero: i === 1 ? "feminino" : "masculino", pele: ["p1", "p2", "p3"][i], cabelo: ["curto", "coque", "raspado"][i], cabeloCor: "#8e8690", peso: 0.4 + i * 0.2, blusa: "camisa", blusaCor: "#ffffff", paleto: "social", paletoCor: ["#2a2430", "#4a4650", "#27334d"][i], calca: "social", calcaCor: "#2a2430", tenis: "social", tenisCor: "#2a2430", acessorios: i === 1 ? {} : { pescoco: "gravata" } }, [[940 - i * 10, 960 - i * 60], [800, 1420], [640, 1720], [500 + i * 40, 2050]], 5600, 200 + i * 850); b.el.appendChild(el("div", { class: "f-caixa" })); });
      p.poe(p1("escritorios", 2), 800, 1770, { lado: -1, g: "acena" }); p.poe(p1("escritorios", 1), 570, 1620, { g: "olha" }); p.poe(p1("escritorios", 0), 745, 1990, { lado: -1 });
    },
    leninista2: function (p) { rede(p, "partido"); },
    anarquista1: function (p) {
      var a = p.larga ? 0.3 : 0.22; cenario(p, "mercado", [840, 1560, a * 0.95], [830, 1520, a * 1.08], [0, 0]); [[p1("escola", 1), 880, 1440], [p1("universidade", 3), 735, 1470], [porto("operador"), 830, 1560], [eu(), 700, 1590]].forEach(function (x, i) { p.traz(x[0], [[660, 2050], [815, 1900], [835, 1680], [x[1], x[2]]], 3300, 150 + i * 620, i ? "acena" : "palmas").el.appendChild(el("div", { class: "f-caixa mad" })); }); p.poe(p1("mercado", 4), 1110, 1580, { lado: -1, g: "acena" }); p.poe(p1("mercado", 1), 1010, 1420, { lado: -1, g: "palmas" });
    },
    anarquista2: function (p) { rede(p); },
    trotskista1: function (p) { mural(p, "escritorios", L().filme.folha); },
    trotskista2: function (p) {                                            /* um navio traz o recado de outro porto */
      var u = p.u, m = p.vw / 2; ceu(p, "tarde"); sol(p, m, 300, 340, p.dur); p.onde.appendChild(el("div", { class: "f-mar", css: "top:" + 440 * u + "px;bottom:0" })); p.onde.appendChild(el("div", { class: "f-cais", css: "top:" + 690 * u + "px" }));
      var b = coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 340 210" width="' + 340 * u + '"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"><path d="M10 120h320l-44 78H58z" fill="#d92135"/>' + r(190, 56, 84, 64, "#fff") + janela(204, 70, 22, 22) + janela(238, 70, 22, 22) + '<path d="M100 120V14" stroke-width="8"/><path d="M104 16h74v44h-74z" fill="' + AM + '"/><path d="M104 18l37 24 37-24" fill="none"/></g></svg>', m - 170 * u, 400 * u, 3, "f-boia"), c = el("div", { class: "f-grupo", css: "z-index:3" }); p.onde.appendChild(c); c.appendChild(b); p.anima(c, [{ transform: "translate(" + -p.vw * 0.75 + "px," + -70 * u + "px) scale(.8)" }, { transform: "none" }], { duration: 3400, easing: "ease-out" });
      [["escritorios", 5, -150], ["farmacia", 4, 20], ["partido", 1, 170]].forEach(function (x, i) { gente(p, p.onde, p1(x[0], x[1]), m + x[2] * u, (770 + i % 2 * 20) * u, 226 * u, { g: i === 1 ? "acena" : null, lado: i === 2 ? -1 : 1 }); }); if (p.larga) [[porto("analista"), 360], [porto("motorista"), -340], [eu(), 540]].forEach(function (x) { gente(p, p.onde, x[0], m + x[1] * u, 780 * u, 226 * u, { lado: x[1] > 0 ? -1 : 1, g: x[0].cadeirante ? null : "acena" }); });
      var e = el("div", { class: "f-envelope" }); p.onde.appendChild(e); p.anima(e, [{ transform: "translate(-50%," + -250 * u + "px) scale(.3)", opacity: 0 }, { transform: "translate(-50%,-60px) scale(1)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,0) scale(1)", opacity: 1 }], { duration: 1200, delay: 3300, easing: "ease-in-out" });
    },
    maoista1: function (p) { var a = p.larga ? [[420, 260, 1.55], [900, 560, 1.25]] : [[380, 520, 1.6], [640, 900, 1.35]]; cenario(p, "mapa", a[0], a[1], [0, 0]); ["campo", "casa-do-campo", "padaria", "mercado"].forEach(function (i) { sobe(p, i, true); }); comboio(p, 8, [3], 0, true); },
    maoista2: function (p) {                                               /* a roda no terreno da fazenda, com a colheita no meio */
      var a = p.larga ? 0.3 : 0.2, C = p.larga ? [980, 835, 400, 62] : [600, 1560, 315, 120], c = [["fazenda", 0], ["escola", 2], ["fazenda", 3], ["metalurgica", 1], ["fazenda", 2], ["padaria", 1]]; cenario(p, "fazenda", [C[0], C[1] - 160, a], [C[0], C[1] - 130, a * 1.12], [0, 0]);
      c.forEach(function (q, i) { var t = i / 6 * Math.PI * 2 + 0.5, x = C[0] + Math.cos(t) * C[2], b = p.poe(p1(q[0], q[1]), x, C[1] + Math.sin(t) * C[3], { lado: x > C[0] ? -1 : 1 }); if (p.calmo) return; p.em(400 + i * 700, function () { b.faz("fala"); bola(b, "…"); }); p.em(1300 + i * 700, function () { b.faz("palmas"); b.el.querySelector(".f-balao").remove(); }); });
      for (var i = 0; i < 3; i++) coisa(p.mundo, cesta(1.1 * p.Z, ["#1a8d4f", "#d92135", "#f5c400"][i]), (C[0] - 170 + i * 115) * p.Z, (C[1] - 75 + i % 2 * 22) * p.Z, Math.round(C[1] * p.Z));
    },
    zapatista1: function (p) {                                             /* o cargo roda: a faixa amarela passa de mão em mão */
      var a = p.larga ? 0.3 : 0.23, c = [["escola", 3], ["mercado", 5], ["padaria", 4], ["farmacia", 2]]; cenario(p, "escola", [800, 1640, a * 0.92], [810, 1690, a * 1.05], [0, 0]);
      var b = c.map(function (q, i) { return p.poe(p1(q[0], q[1]), 560 + i * 165, 1840 + (i % 2) * 75, { lado: i > 1 ? -1 : 1 }); }), l = el("div", { class: "f-livro" }); p.mundo.appendChild(l); function em(i) { return "translate(" + (b[i].x - 0.02 * p.alt) + "px," + (b[i].y - 0.56 * p.alt) + "px)"; }
      p.anima(l, [0, 1, 2, 3].reduce(function (r, i) { r.push({ transform: em(i), offset: i / 3.4 }, { transform: em(i), offset: Math.min(1, i / 3.4 + 0.12) }); return r; }, []).concat([{ transform: em(3), offset: 1 }]), { duration: p.dur - 1200, delay: 500, easing: "ease-in-out" }); b.forEach(function (x, i) { p.em(500 + (p.dur - 1200) * i / 3.4, function () { if (!p.calmo) x.faz(i % 2 ? "acena" : "palmas"); }); });
    },
    zapatista2: function (p) { rede(p); },
    praca: function (p) {
      var q = praca(p), u = q.u, m = q.m, y = q.y * u, A = 196 * u, k = s().modelo; function poe(c, dx, o) { var b = gente(p, p.onde, c, m + dx * u, y, A, o); b.el.style.zIndex = 645; return b; }
      if (k === "leninista") { [["padaria", 0], ["escritorios", 2], ["metalurgica", 1], ["universidade", 1], ["escola", 0]].forEach(function (x, i) { poe(p1(x[0], x[1]), -168 + i * 84, { g: i === 2 ? "punho" : i % 2 ? "acena" : "palmas", lado: i > 2 ? -1 : 1 }); }); coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 440 80" width="' + 440 * u + '"><g stroke="' + INK + '" stroke-width="5" stroke-linejoin="round">' + r(6, 6, 428, 20, "#b5762e", 4) + r(16, 26, 408, 50, VERM) + [40, 130, 220, 310].map(function (x) { return r(x + 14, 0, 44, 12, "#fff"); }).join("") + "</g></svg>", m - 220 * u, 574 * u, 650); }
      else if (k === "anarquista") { L().filme.grupos.forEach(function (g, i) { [0, 1].forEach(function (j) { var b = poe(p1(["mercado", "padaria", "escola"][i], j * 2), -178 + i * 142 + j * 62, { g: j ? "punho" : null, lado: j ? -1 : 1 }); if (!j) cartaz(b, g, [AM, "#fff", "#ff9d5c"][i]); }); }); coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 440 60" width="' + 440 * u + '"><path d="M10 14Q80 56 148 16Q220 56 292 16Q360 56 430 14" fill="none" stroke="' + INK + '" stroke-width="13" stroke-linecap="round"/><path d="M10 14Q80 56 148 16Q220 56 292 16Q360 56 430 14" fill="none" stroke="' + AM + '" stroke-width="6" stroke-linecap="round" pathLength="1" class="f-traca"/></svg>', m - 220 * u, 560 * u, 650); }
      else if (k === "trotskista") { [["escritorios", 3], ["farmacia", 4], ["metalurgica", 0]].forEach(function (x, i) { poe(p1(x[0], x[1]), -170 + i * 80, { g: ["fala", "palmas", "punho"][i] }); }); var cam = coisa(p.onde, '<svg ' + NS + ' viewBox="0 0 300 160" width="' + 260 * u + '"><g stroke="' + INK + '" stroke-width="6" stroke-linejoin="round">' + r(8, 58, 186, 68, "#1a8d4f", 4) + '<circle cx="42" cy="50" r="16" fill="#e0a04a"/><circle cx="78" cy="44" r="18" fill="#d92135"/><circle cx="118" cy="46" r="17" fill="#f5c400"/><circle cx="156" cy="48" r="16" fill="#52c27f"/>' + '<path d="M198 126V48h50l40 42v36z" fill="#d92135"/>' + '<path d="M212 60h32l24 28h-56z" fill="#a9d8f4"/><circle cx="52" cy="130" r="22" fill="#2b1a33"/><circle cx="52" cy="130" r="9" fill="#fff"/><circle cx="238" cy="130" r="22" fill="#2b1a33"/><circle cx="238" cy="130" r="9" fill="#fff"/></g></svg>', m - 10 * u, 510 * u, 650, "f-trem"); p.anima(cam, [{ transform: "translateX(0)" }, { transform: "translateX(0)", offset: 0.55 }, { transform: "translateX(" + (p.vw / 2 + 280 * u) + "px)" }], { duration: p.dur + 500, easing: "ease-in" }); }
      else if (k === "maoista") { [["fazenda", 0], ["padaria", 1], ["fazenda", 3], ["escola", 2], ["fazenda", 2]].forEach(function (x, i) { poe(p1(x[0], x[1]), -168 + i * 84, { g: ["acena", "palmas", "punho", "palmas", "acena"][i], lado: i > 2 ? -1 : 1 }); }); [-200, -110, 30, 130].forEach(function (x, i) { coisa(p.onde, cesta(0.8 * u, ["#d92135", "#1a8d4f", "#5a1f82", "#ff9d5c"][i]), m + x * u, 560 * u, 652); }); }
      else if (k === "zapatista") { var voce = poe(eu(), -60, {}), ela = poe(p1("escritorios", 0), 66, { lado: -1 }); poe(p1("escola", 3), -180, { g: "palmas" }); poe(p1("mercado", 5), 180, { g: "palmas", lado: -1 }); var li = el("div", { class: "f-livro", css: "z-index:655;--t:" + 46 * u + "px" }); p.onde.appendChild(li); var yy = y - A * 0.5; p.anima(li, [{ transform: "translate(" + (m - 58 * u) + "px," + yy + "px)" }, { transform: "translate(" + (m - 4 * u) + "px," + (yy - 26 * u) + "px)", offset: 0.5 }, { transform: "translate(" + (m + 50 * u) + "px," + yy + "px)" }], { duration: 1500, delay: 1700, easing: "ease-in-out" }); p.em(1300, function () { if (!p.calmo) voce.faz("abraco"); }); p.em(3500, function () { if (!p.calmo) ela.faz("acena"); }); voce.el.dataset.voce = 1; p.em(4300, function () { voce.vai(-70 * u, 60 * u, 1300, p.t, "palmas"); }); }
      else { poe(eu(), -170, { g: "punho" }); poe(p1("escritorios", 4), 168, { g: "palmas", lado: -1 }); var fo = el("div", { class: "f-lei", css: "left:" + m + "px;top:" + 404 * u + "px;width:" + 196 * u + "px;font-size:" + 21 * u + "px" }, [el("b", { txt: T().filme.avisos.programa })].concat(L().filme.itens.map(function (t, i) { var v = el("i", { txt: "✓" }); p.anima(v, [{ transform: "scale(0)" }, { transform: "scale(1.5)", offset: 0.6 }, { transform: "scale(1)" }], { duration: 380, delay: 1500 + i * 700 }); return el("span", {}, [v, t]); }))); p.onde.appendChild(fo); }
      var tt = el("div", { class: "f-titulo" }, [el("h2", { txt: L().final.titulo }), el("p", { txt: s().nome || "" })]); p.onde.appendChild(tt); p.anima(tt, [{ transform: "translate(-50%,0) scale(.5)", opacity: 0 }, { transform: "translate(-50%,0) scale(1.06)", opacity: 1, offset: 0.7 }, { transform: "translate(-50%,0) scale(1)", opacity: 1 }], { duration: 620, delay: 4300 });
    }
  };
  /* ---- pedaços que se repetem nos planos do mapa ---- */
  function sobe(p, id, ja) {                                                /* a bandeira do grupo aparece em cima do prédio */
    var c = centro(p, id), t = (p.larga ? 78 : 74) * p.Z, e = el("div", { class: "f-ban", html: pano(), css: "left:" + c[0] * p.Z + "px;top:" + c[1] * p.Z + "px;width:" + t + "px" }); p.mundo.appendChild(e);
    if (!ja) { p.anima(e, [{ transform: "translate(0,-20%) scale(0)" }, { transform: "translate(0,-100%) scale(1.25)", offset: 0.6 }, { transform: "translate(0,-100%) scale(1)" }], { duration: 420 }); if (!p.calmo) H.som("toque"); } else e.style.transform = "translate(0,-100%)"; return e;
  }
  function comboio(p, n, modelos, atraso, carga) {                          /* veículos pelas ruas do mapa */
    if (p.calmo) return; var V = p.d.vida.carros, ks = V.caminhos, desce = carga ? ks.filter(function (k) { return k.s === "c"; }).concat(ks.filter(function (k) { return k.s === "a"; }).slice(0, 1)) : ks;
    for (var i = 0; i < n; i++) (function (i) { var k = desce[carga ? (i % 3 === 2 ? desce.length - 1 : 0) : i % desce.length], mo = modelos[i % modelos.length], e = el("div", { class: "f-carro", css: "width:" + V.w * (carga ? 1.15 : 1) * p.Z + "px" }, ["dia", "noite"].map(function (q) { return el("img", { alt: "", class: q === "noite" && p.onde.querySelector(".f-noite") ? "f-nc" : "", src: H.arte("carro-" + mo + "-" + k.s + "-" + q) }); })); if (!p.onde.querySelector(".f-noite")) e.lastChild.remove(); if (carga) { e.appendChild(el("div", { class: "f-carga", html: cesta(0.34 * p.Z) })); }
      p.mundo.appendChild(e); var l = 0, d = [0], j; for (j = 1; j < k.p.length; j++) d.push(l += Math.hypot(k.p[j][0] - k.p[j - 1][0], k.p[j][1] - k.p[j - 1][1]));
      p.anima(e, k.p.map(function (q, j) { return { offset: d[j] / l, transform: "translate(" + q[0] * p.Z + "px," + q[1] * p.Z + "px) translate(-50%,-50%)", opacity: 1 }; }), { duration: l * (carga ? 6.2 : 6.6), delay: (atraso || 0) + i * (carga ? 700 : 480) }); })(i);
  }
  function rede(p, meio) {                                                  /* linhas entre os lugares: com centro (conselho) ou de um para o outro (federação) */
    var a = p.larga ? [[960, 520, 1.2], [960, 540, 1.02]] : [[560, 960, 1.22], [540, 940, 1.02]]; cenario(p, "mapa", a[0], a[1], [0, 0]); p.mundo.classList.add("f-apaga");
    var ids = ["padaria", "mercado", "farmacia", "biblioteca", "universidade", "campo", "fabrica-1", "fabrica-2", "escola", "escritorios", "prefeitura", "porto"], pts = ids.map(function (i) { return centro(p, i); }), pares = [], svg = "", k; if (meio) { var c = centro(p, meio); pts.forEach(function (q) { pares.push([q, c]); }); }
    else for (k = 0; k < ids.length; k++) { pares.push([pts[k], pts[(k + 1) % ids.length]]); if (k % 3 === 0) pares.push([pts[k], pts[(k + 5) % ids.length]]); }
    pares.forEach(function (q, i) { var A = q[0], B = q[1], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2 - Math.hypot(A[0] - B[0], A[1] - B[1]) * 0.16, d = "M" + A[0].toFixed(0) + " " + A[1].toFixed(0) + "Q" + mx.toFixed(0) + " " + my.toFixed(0) + " " + B[0].toFixed(0) + " " + B[1].toFixed(0), at = (0.4 + i * 0.26).toFixed(2); svg += '<path d="' + d + '" stroke="' + INK + '" stroke-width="13" pathLength="1" class="f-traca" style="animation-delay:' + at + 's"/><path d="' + d + '" stroke="' + AM + '" stroke-width="6.5" pathLength="1" class="f-traca" style="animation-delay:' + at + 's"/>' + (p.calmo ? "" : '<circle r="11" fill="#fff" stroke="' + INK + '" stroke-width="4" opacity="0"><animateMotion dur="1.9s" repeatCount="indefinite" begin="' + (+at + 0.7 + i % 4 * 0.2) + 's" path="' + d + '"/><set attributeName="opacity" to="1" begin="' + (+at + 0.7) + 's"/></circle>'); });
    var g = el("div", { class: "f-rede", html: "<svg " + NS + ' viewBox="0 0 ' + p.X + " " + p.Y + '" fill="none" stroke-linecap="round">' + svg + "</svg>" }); p.mundo.appendChild(g); ids.forEach(function (i) { var e = sobe(p, i, true); e.style.zIndex = 5; }); if (meio) { var e = sobe(p, meio, true); e.classList.add("maior"); e.style.zIndex = 6; }
  }
  function folha(b) { b.el.appendChild(el("div", { class: "f-folha" })); }
  function urna(p, x, y) { coisa(p.mundo, '<svg ' + NS + ' viewBox="0 0 120 120" width="' + 150 * p.Z + '"><g stroke="' + INK + '" stroke-width="5" stroke-linejoin="round"><path d="M10 34h100v80H10z" fill="#e9f4fb"/><path d="M10 34l16-22h68l16 22z" fill="#1c4f9c"/>' + r(42, 19, 36, 7, INK) + '<path d="M44 74l13 14 24-28" fill="none" stroke="#1a8d4f" stroke-width="10" stroke-linecap="round"/></g></svg>', (x - 40) * p.Z, (y - 120) * p.Z, 9990); }
  function mural(p, lugar, titulo) {                                        /* contas coladas na parede, folha por folha, e gente lendo */
    var a = p.larga ? 0.3 : 0.21, X = lugar === "partido" ? 1090 : 930, Y = lugar === "partido" ? 892 : 908, CX = p.larga ? X - 330 : X; cenario(p, lugar, [CX, 640, a], [CX, 660, a * 1.1], [0, 0]); [-210, -70, 80, 215].forEach(function (x, i) { var b = p.poe(i === 1 ? eu() : p1(["escritorios", "padaria", "mercado", "escola"][i], 3 - i), X + x, Y - (i === 3 ? 25 : i % 2 * 6), { lado: i > 1 ? -1 : 1 }); p.em(1500 + i * 800, function () { if (!p.calmo) b.faz(["olha", "fala", "acena", "palmas"][i]); }); });
    var m = el("div", { class: "f-mural" }, [el("b", { txt: titulo })]); for (var i = 0; i < 6; i++) { var f = el("div", { class: "f-planilha", css: "--r:" + [-3, 2, -1, 3, -2, 1][i] + "deg", html: "<svg " + NS + ' viewBox="0 0 60 76"><path d="M8 12h30M8 22h44M8 32h44M8 42h44M8 52h44M8 62h26" stroke="#9aa3b5" stroke-width="3"/><path d="M' + (i % 2 ? "10 60l12-14 12 6 16-24" : "12 62V44M24 62V34M36 62V48M48 62V26") + '" stroke="' + ["#d92135", "#1c4f9c", "#1a8d4f"][i % 3] + '" stroke-width="' + (i % 2 ? 4 : 7) + '" fill="none"/></svg>' }); m.appendChild(f); p.anima(f, [{ transform: "translateY(60px) rotate(30deg) scale(.4)", opacity: 0 }, { transform: "rotate(var(--r)) scale(1.15)", opacity: 1, offset: 0.7 }, { transform: "rotate(var(--r)) scale(1)", opacity: 1 }], { duration: 480, delay: 700 + i * 520 }); } p.onde.appendChild(m);
  }

  /* ---------------- A ordem dos planos e o som de cada um ---------------- */
  function bumbo(p) { if (p.calmo) return; for (var t = 0.1; t < p.dur / 1000 - 0.3; t += 1.24) (function (t) { p.em(t * 1000, function () { H.tambor(0, 0.5); H.tambor(0.62, 0.42); H.tambor(0.93, 0.3); }); })(t); }
  function apito() { H.notas([[196, 0, 1.5, 0.16, "sawtooth"], [147, 0, 1.5, 0.16, "sawtooth"], [196, 1.9, 0.9, 0.13, "sawtooth"], [147, 1.9, 0.9, 0.13, "sawtooth"]]); }
  function festa() { H.premio("mitica"); }
  function toca(n) { return function () { H.som(n); }; }
  function plano(k, x, som, mais) { return { d: x[0], t: x[1], f: CENAS[k], som: som, k: "p-" + k, mais: mais || 0 }; }
  function roteiro() {
    var F = T().filme, V = L().filme, m = s().modelo, g = F.greve, c = F.campanha;
    if (H.voto()) return [plano("casas", c.casas, toca("manha")), plano("contas", c.contas, toca("certo")), plano("debate", c.debate, toca("gente")), plano("cooperativa", c.cooperativa, toca("melhoria")), plano("marcha", c.marcha, bumbo, 1200), plano("vesperaVoto", c.vespera, toca("noite")), plano("voto", c.voto, toca("manha")), plano("contagem", c.contagem, bumbo), plano("praca", V.praca, festa, 3600)];
    return [plano("vespera", g.vespera, toca("noite")), plano("porto", g.porto, apito, 1200), plano("cidade", g.cidade, toca("melhoria")), plano("marcha", g.marcha, bumbo, 1600), plano("padaria", g.padaria, toca("manha")), plano("mercado", g.mercado, toca("gente")), plano("farmacia", g.farmacia, toca("noite")), plano("acordo", g.acordo, toca("cheio")), plano("decide", V.decide, toca("gente")), plano(m + "1", V.virada, toca("melhoria")), plano(m + "2", V.virada2, toca("certo")), plano("sol", g.sol, toca("manha")), plano("praca", V.praca, festa, 3600)];
  }
  return { ver: function (depois) { if (!T().filme || !L().filme) return depois(); tocar(roteiro(), depois); }, roteiro: roteiro, tocar: tocar };
};
if (typeof module !== "undefined" && module.exports) module.exports = Filme;

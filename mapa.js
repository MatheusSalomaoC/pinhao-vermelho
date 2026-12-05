/* Mapa interativo do Espírito Santo (Pinhão-Vermelho).
   Dados: content/mapa-es.json (malha municipal do IBGE, já projetada e simplificada).
   Uso: var m = criarMapa(elemento, dados, { contagem: {slug: n}, aoEscolher: function(slug|null){} });
        m.selecionar("vitoria", true);  m.mostrarTudo();                              */
function criarMapa(el, dados, op) {
  var NS = "http://www.w3.org/2000/svg", W = dados.w, H = dados.h;
  var cont = op.contagem || {}, cid = dados.cidades, sel = -1;
  var v = { x: 0, y: 0, w: W, h: H }, MINW = W / 14;
  var reduz = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function mk(tag, at) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); return e; }

  /* ---------- montar o SVG ---------- */
  el.innerHTML = "";
  el.classList.add("mapa");
  var svg = mk("svg", { viewBox: "0 0 " + W + " " + H, "class": "mapa-svg", role: "img",
    "aria-label": "Mapa do Espírito Santo dividido por municípios. Toque numa cidade para ver as notícias dela." });
  var gMun = mk("g", { "class": "mun" }), gRot = mk("g", { "class": "rot", "aria-hidden": "true" });
  var paths = cid.map(function (c, i) {
    var p = mk("path", { d: c.d, "data-i": i, "vector-effect": "non-scaling-stroke" });
    if (cont[c.slug]) p.setAttribute("class", "tem");
    gMun.appendChild(p); return p;
  });
  var contorno = mk("path", { d: dados.contorno, "class": "contorno", "vector-effect": "non-scaling-stroke" });
  var destaque = mk("path", { "class": "destaque", "vector-effect": "non-scaling-stroke", d: "" });
  var rots = cid.map(function (c) {
    var t = mk("text", { x: c.lx, y: c.ly, "text-anchor": "middle", "dominant-baseline": "central" });
    t.textContent = c.nome + (cont[c.slug] ? " (" + cont[c.slug] + ")" : "");
    gRot.appendChild(t); return t;
  });
  svg.appendChild(gMun); svg.appendChild(contorno); svg.appendChild(destaque); svg.appendChild(gRot);

  var ctl = document.createElement("div"); ctl.className = "mapa-ctl";
  ctl.innerHTML = '<button type="button" data-z="in" aria-label="Aproximar o mapa">+</button>' +
    '<button type="button" data-z="out" aria-label="Afastar o mapa">−</button>' +
    '<button type="button" data-z="all" aria-label="Ver o estado inteiro">Estado</button>';
  var dica = document.createElement("div"); dica.className = "mapa-dica"; dica.hidden = true;
  el.appendChild(svg); el.appendChild(ctl); el.appendChild(dica);

  /* ---------- visão (zoom e posição) ---------- */
  function escala() { var r = svg.getBoundingClientRect(); return Math.min(r.width / v.w, r.height / v.h) || 1; }
  function limita(n) {
    n.w = Math.max(MINW, Math.min(W, n.w)); n.h = n.w * H / W;
    if (n.w >= W) { n.x = 0; n.y = 0; }
    else {
      n.x = Math.max(-n.w * 0.3, Math.min(W - n.w * 0.7, n.x));
      n.y = Math.max(-n.h * 0.3, Math.min(H - n.h * 0.7, n.y));
    }
    return n;
  }
  var pend = false;
  function aplica() {
    svg.setAttribute("viewBox", v.x + " " + v.y + " " + v.w + " " + v.h);
    el.classList.toggle("zoom", v.w < W - 1);
    ctl.querySelector('[data-z="in"]').disabled = v.w <= MINW + 1;
    ctl.querySelector('[data-z="out"]').disabled = ctl.querySelector('[data-z="all"]').disabled = v.w >= W - 1;
    if (!pend) { pend = true; requestAnimationFrame(function () { pend = false; rotulos(); }); }
  }
  function define(n) { v = limita(n); aplica(); }
  function zoomEm(px, py, f) {
    var nw = v.w / f, k = nw / v.w;
    define({ x: px - (px - v.x) * k, y: py - (py - v.y) * k, w: nw });
  }
  var anim = 0;
  function anima(alvo) {
    alvo = limita(alvo); cancelAnimationFrame(anim);
    if (reduz) { v = alvo; aplica(); return; }
    var de = { x: v.x, y: v.y, w: v.w }, t0 = performance.now(), dur = 380;
    (function passo(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      v = { x: de.x + (alvo.x - de.x) * e, y: de.y + (alvo.y - de.y) * e, w: de.w + (alvo.w - de.w) * e };
      v.h = v.w * H / W; aplica();
      if (p < 1) anim = requestAnimationFrame(passo);
    })(t0);
  }
  function enquadra(i) {
    var b = cid[i].bb, bw = b[2] - b[0], bh = b[3] - b[1];
    var w = Math.max(bw, bh * W / H) * 2.2; w = Math.max(w, W / 7);
    var cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, h = w * H / W;
    anima({ x: cx - w / 2, y: cy - h / 2, w: w });
  }

  /* ---------- nomes das cidades: só os que cabem sem se sobrepor ---------- */
  var ordem = cid.map(function (c, i) { return i; }).sort(function (a, b) {
    var ca = cont[cid[a].slug] || 0, cb = cont[cid[b].slug] || 0;
    return (cb > 0) - (ca > 0) || cid[b].a - cid[a].a;
  });
  function rotulos() {
    var s = escala(), base = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
    var fs = 12.5 * Math.min(base, 1.3) / s, pad = 3 / s, caixas = [];
    gRot.style.fontSize = fs + "px"; gRot.style.strokeWidth = (fs * 0.3) + "px";
    try {
      var cr = ctl.getBoundingClientRect(), inv = svg.getScreenCTM().inverse(), p1 = svg.createSVGPoint(), p2 = svg.createSVGPoint();
      p1.x = cr.left - 4; p1.y = cr.top - 4; p2.x = cr.right + 4; p2.y = cr.bottom + 4;
      p1 = p1.matrixTransform(inv); p2 = p2.matrixTransform(inv);
      if (cr.width) caixas.push([p1.x, p1.y, p2.x, p2.y]);
    } catch (x) {}
    var lista = sel > -1 ? [sel].concat(ordem.filter(function (i) { return i !== sel; })) : ordem;
    lista.forEach(function (i) {
      var c = cid[i], t = rots[i], txt = t.textContent;
      var bw = txt.length * fs * 0.55, bh = fs * 1.15;
      var bx = [c.lx - bw / 2 - pad, c.ly - bh / 2 - pad, c.lx + bw / 2 + pad, c.ly + bh / 2 + pad];
      var dentro = bx[0] >= v.x && bx[2] <= v.x + v.w && bx[1] >= v.y && bx[3] <= v.y + v.h;
      var livre = i === sel || caixas.every(function (o) { return bx[2] < o[0] || bx[0] > o[2] || bx[3] < o[1] || bx[1] > o[3]; });
      var mostra = dentro && livre;
      t.style.display = mostra ? "" : "none";
      t.setAttribute("class", (i === sel ? "s" : "") + (cont[c.slug] ? " t" : ""));
      if (mostra) caixas.push(bx);
    });
  }

  /* ---------- seleção ---------- */
  function marca(i) {
    if (sel > -1) paths[sel].classList.remove("sel");
    sel = i;
    if (i > -1) { paths[i].classList.add("sel"); destaque.setAttribute("d", cid[i].d); }
    else destaque.setAttribute("d", "");
    rotulos();
  }
  function porSlug(s) { for (var i = 0; i < cid.length; i++) if (cid[i].slug === s) return i; return -1; }

  /* ---------- toque, mouse e pinça ---------- */
  var pts = new Map(), toque = null, ult = null;
  function svgPt(x, y) { var p = svg.createSVGPoint(); p.x = x; p.y = y; return p.matrixTransform(svg.getScreenCTM().inverse()); }
  svg.addEventListener("pointerdown", function (e) {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      var alvo = e.target.closest && e.target.closest("[data-i]");
      toque = { x: e.clientX, y: e.clientY, i: alvo ? +alvo.getAttribute("data-i") : -1, mov: false };
      if (e.pointerType === "mouse" || v.w < W - 1) { try { svg.setPointerCapture(e.pointerId); } catch (x) {} }
    } else { toque = null; ult = null; }
  });
  svg.addEventListener("pointermove", function (e) {
    if (e.pointerType === "mouse" && !pts.size) {
      var a = e.target.closest && e.target.closest("[data-i]");
      if (a) {
        var r = el.getBoundingClientRect(), c = cid[+a.getAttribute("data-i")];
        dica.textContent = c.nome + (cont[c.slug] ? ": " + cont[c.slug] + (cont[c.slug] > 1 ? " notícias" : " notícia") : "");
        dica.style.left = (e.clientX - r.left) + "px"; dica.style.top = (e.clientY - r.top) + "px"; dica.hidden = false;
      } else dica.hidden = true;
    }
    if (!pts.has(e.pointerId)) return;
    var ant = pts.get(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      var arr = Array.from(pts.values()), d = Math.hypot(arr[0].x - arr[1].x, arr[0].y - arr[1].y);
      var mx = (arr[0].x + arr[1].x) / 2, my = (arr[0].y + arr[1].y) / 2;
      if (ult) {
        var s = escala(), m = svgPt(mx, my);
        v.x -= (mx - ult.mx) / s; v.y -= (my - ult.my) / s;
        if (ult.d > 0) zoomEm(m.x, m.y, d / ult.d); else define(v);
      }
      ult = { d: d, mx: mx, my: my }; e.preventDefault(); return;
    }
    if (toque && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 6) toque.mov = true;
    if (toque && toque.mov && v.w < W - 1) {
      var s2 = escala(); define({ x: v.x - (e.clientX - ant.x) / s2, y: v.y - (e.clientY - ant.y) / s2, w: v.w });
      dica.hidden = true;
    }
  });
  function fim(e) {
    var era = pts.has(e.pointerId); pts.delete(e.pointerId);
    if (pts.size < 2) ult = null;
    if (e.type === "pointerup" && era && toque && !toque.mov && pts.size === 0) {
      if (toque.i > -1) { marca(toque.i); enquadra(toque.i); op.aoEscolher && op.aoEscolher(cid[toque.i].slug); }
    }
    if (pts.size === 0) toque = null;
  }
  svg.addEventListener("pointerup", fim); svg.addEventListener("pointercancel", fim);
  svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") dica.hidden = true; });
  svg.addEventListener("wheel", function (e) {
    if (!(e.ctrlKey || v.w < W - 1)) return;
    e.preventDefault(); var p = svgPt(e.clientX, e.clientY);
    zoomEm(p.x, p.y, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)));
  }, { passive: false });
  ctl.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var z = b.getAttribute("data-z"), cx = v.x + v.w / 2, cy = v.y + v.h / 2;
    if (z === "all") { anima({ x: 0, y: 0, w: W }); return; }
    var nw = v.w / (z === "in" ? 1.6 : 1 / 1.6), nh = nw * H / W;
    anima({ x: cx - nw / 2, y: cy - nh / 2, w: nw });
  });
  window.addEventListener("resize", function () { if (document.body.contains(svg)) rotulos(); });

  aplica();
  return {
    selecionar: function (slug, mover) {
      var i = porSlug(slug); marca(i);
      if (i > -1 && mover) enquadra(i);
      if (i < 0 && mover) anima({ x: 0, y: 0, w: W });
      return i > -1;
    },
    mostrarTudo: function () { marca(-1); anima({ x: 0, y: 0, w: W }); },
    nome: function (slug) { var i = porSlug(slug); return i > -1 ? cid[i].nome : ""; }
  };
}

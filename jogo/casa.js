/* Luta de Classes: a casa do jogador. Fachada em camadas, móveis que mudam de lugar e de cor, e o editor.
   Recebe de telas.js as ferramentas de que precisa (H). É só aparência: nada aqui muda as contas do jogo. */
var Casa = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ARTE = "arte/";
  /* cada parte: [nome, [[opção, nome]...], só na vitrine da loja] */
  var FORA = {
    parede: ["Parede", [["amarela", "Amarela"], ["azul", "Azul"], ["tijolo", "Tijolo"], ["madeira", "Madeira"]], [["pedra", "Pedra"], ["azulejo", "Azulejo"]]],
    telhado: ["Telhado", [["barro", "Telha de barro"], ["laje", "Laje"], ["telha", "Telha cinza"], ["frontao", "De frente"]], [["palha", "Palha"], ["jardim", "Jardim"]]],
    porta: ["Porta", [["vermelha", "Vermelha"], ["madeira", "Madeira"], ["azul", "Azul"], ["dupla", "Dupla"]], [["arco", "Arco"], ["vitral", "Vitral"]]],
    janela: ["Janela", [["cruz", "Quadrada"], ["veneziana", "Veneziana"], ["arco", "Arco"], ["larga", "Larga"]], [["redonda", "Redonda"], ["flor", "Florida"]]]
  };
  var MOVEL = { cama: "Cama", criado: "Criado-mudo", mesa: "Mesa de estudo", estante: "Estante", guardaroupa: "Guarda-roupa", mesinha: "Mesinha", planta: "Planta", tapete: "Tapete", sofa: "Sofá", vaso: "Vaso", caixa: "Caixa" };
  var COR = { roxa: ["Roxa", "#5a1f82"], roxo: ["Roxo", "#5a1f82"], azul: ["Azul", "#2d6cae"], verde: ["Verde", "#1a8d4f"], vermelha: ["Vermelha", "#b3162f"], vermelho: ["Vermelho", "#b3162f"], dourada: ["Dourada", "#d9a514"], dourado: ["Dourado", "#d9a514"], preta: ["Preta", "#262029"], preto: ["Preto", "#262029"], madeira: ["Madeira", "#a8672f"], branca: ["Branca", "#f3efe6"], escura: ["Escura", "#573220"], vinho: ["Vinho", "#6d1430"], normal: ["Normal", "#6b9c4a"] };
  /* na vitrine, o verde e o vinho são tintas dos móveis de madeira */
  var LUGAR = { cama: "cama", caderno: "mesa", livros: "estante", guardaroupa: "guardaroupa" };
  var editando = null;

  function dados() {
    var s = H.s(); if (!s.casa) s.casa = { fora: {}, cor: {}, pos: { alta: {}, larga: {} } };
    return s.casa;
  }
  function forma() { return H.sufixo() ? "larga" : "alta"; }
  function fora() { var f = dados().fora, o = {}; Object.keys(FORA).forEach(function (k) { o[k] = f[k] || FORA[k][1][0][0]; }); return o; }
  function duas(nome) { return ["dia", "noite"].map(function (q, i) { return el("img", { src: ARTE + nome + "-" + q + H.v(), alt: "", class: i ? "noite" : "", draggable: "false" }); }); }

  /* ---- Fachada: parede, oitão (o triângulo do telhado), janela, porta, telhado e cerca ---- */
  function camadas(f, suf) {
    var oitao = f.telhado === "frontao" ? "oitaob-" : f.telhado === "laje" || f.telhado === "jardim" ? null : "oitaoa-";
    return ["parede-" + f.parede, oitao && oitao + f.parede, "janela-" + f.janela, "porta-" + f.porta, "telhado-" + f.telhado, "frente-cerca"].filter(Boolean).map(function (n) { return "casinha-" + n + suf; });
  }
  function fachada(css, suf, f, soDia) {
    var e = el("div", { class: "fachada", css: css, "aria-hidden": "true" });
    camadas(f || fora(), suf).forEach(function (n) { duas(n).slice(0, soDia ? 1 : 2).forEach(function (i) { e.appendChild(i); }); }); return e;
  }

  /* ---- Móveis ---- */
  function lugarDe(d, m, dono) { var p = dono ? null : dados().pos[forma()][m.id]; return p || [0, 0]; }
  function corDe(m, dono) { var c = dono ? null : dados().cor[m.id]; return c && m.cores.indexOf(c) >= 0 ? c : m.cores[0]; }
  function passo(sala, p) { return [sala.k * (p[0] * sala.A[0] + p[1] * sala.B[0]), sala.k * (p[0] * sala.A[1] + p[1] * sala.B[1])]; }      /* do chão para a tela */
  function caixa(m, p) { return [m.caixa[0] + p[0], m.caixa[1] + p[1], m.caixa[2] + p[0], m.caixa[3] + p[1]]; }
  function atras(x, y) { return x[3] <= y[1] + 2 || x[2] <= y[0] + 2; }
  function ordem(d, dono) {                                           /* quem está atrás é pintado primeiro; o tapete, antes de todos */
    var falta = d.moveis.map(function (m) { return { m: m, c: caixa(m, lugarDe(d, m, dono)) }; }), r = [];
    falta = falta.filter(function (x) { if (x.m.id !== "tapete") return true; r.push(x.m); return false; });
    while (falta.length) {
      var i = falta.findIndex(function (x) { return !falta.some(function (y) { return y !== x && atras(y.c, x.c) && !atras(x.c, y.c); }); });
      if (i < 0) i = 0; r.push(falta[i].m); falta.splice(i, 1);
    }
    return r;
  }
  function poligono(l, dx, dy) { return l.map(function (p) { return [p[0] + dx, p[1] + dy]; }); }
  /* devolve a cena com lugares e obstáculos no lugar em que os móveis estão agora. dono: casa de outra pessoa, com tudo no padrão */
  function cena(d, dono) {
    if (!d.moveis) return d;
    var n = {}; Object.keys(d).forEach(function (k) { n[k] = d[k]; });
    var de = {}; d.moveis.forEach(function (m) { de[m.id] = passo(d.sala, lugarDe(d, m, dono)); });
    n.andar = { chao: d.andar.chao, inicio: d.andar.inicio, altura: d.andar.altura, obstaculos: d.andar.obstaculos.concat.apply(d.andar.obstaculos, d.moveis.map(function (m) { return m.id === "tapete" ? [] : (m.sil || []).map(function (l) { return poligono(l, de[m.id][0], de[m.id][1]); }); })) };
    n.lugares = d.lugares.map(function (l) {
      var q = de[LUGAR[l.id]]; if (!q || (!q[0] && !q[1])) return l;
      var o = {}; Object.keys(l).forEach(function (k) { o[k] = l[k]; }); o.x += q[0]; o.y += q[1]; if (o.ex) { o.ex += q[0]; o.ey += q[1]; } return o;
    });
    return n;
  }
  function moveis(d, W, Hh, dono) {
    var g = el("div", { class: "moveis", "aria-hidden": "true" });
    function pc(v, t) { return (v / t * 100).toFixed(3) + "%"; }
    ordem(d, dono).forEach(function (m) {
      var q = passo(d.sala, lugarDe(d, m, dono));
      var e = el("div", { class: "movel", "data-movel": m.id, css: "left:" + pc(m.x + q[0], W) + ";top:" + pc(m.y + q[1], Hh) + ";width:" + pc(m.w, W) + ";height:" + pc(m.h, Hh) }, duas("movel-" + m.id + "-" + corDe(m, dono) + H.sufixo()));
      if (m.luz) e.appendChild(el("i", { class: "luzinha noite", css: "left:" + pc(m.luz[0], m.w) + ";top:" + pc(m.luz[1], m.h) + ";width:" + pc(m.luz[2] * 1.3, m.w) }));
      g.appendChild(e);
    });
    return g;
  }

  /* ---- Editor de dentro: arrastar no chão, sem atravessar nada, e trocar a cor ---- */
  function sobra(a, b) { var x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return x > 1 && y > 1 ? x * y : 0; }
  function pode(d, m, de, ate) {
    var s = d.sala, n = caixa(m, ate), v = caixa(m, de), o = m.caixa;
    if (n[0] < Math.min(0, o[0]) || n[1] < Math.min(0, o[1]) || n[2] > Math.max(s.a, o[2]) || n[3] > Math.max(s.b, o[3])) return false;
    if (m.id === "tapete") return true;
    return s.fixos.concat(d.moveis.filter(function (x) { return x !== m && x.id !== "tapete"; }).map(function (x) { return caixa(x, lugarDe(d, x)); })).every(function (c) { var q = sobra(n, c); return !q || q <= sobra(v, c); });
  }
  function dentro(p, x, y) { var d = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; }
  function pega(d, x, y) {
    var l = ordem(d).reverse();
    return l.filter(function (m) { var q = passo(d.sala, lugarDe(d, m)); return (m.sil && m.sil.length ? m.sil : [[[m.x, m.y], [m.x + m.w, m.y], [m.x + m.w, m.y + m.h], [m.x, m.y + m.h]]]).some(function (s) { return dentro(s, x - q[0], y - q[1]); }); })[0];
  }
  function escolha() {
    H.abrirPainel("Arrumar a casa", function (c) {
      c.appendChild(el("p", { class: "grande", txt: "Mudar é de graça, quantas vezes você quiser." }));
      c.appendChild(btn("Por fora: parede, telhado, porta e janela", editorFora, "am", "casa"));
      c.appendChild(btn("Por dentro: mover e pintar os móveis", editorDentro, "am", "canto"));
    }, "arrumar");
  }
  function editorDentro() {
    if (H.lugar() !== "casa") H.irPara("casa");
    var d = H.peca("casa"), palco = document.querySelector("#palco .cena"), T = H.tamanho(), sel = editando = "cama";
    H.modo("arruma");
    var barra = el("section", { class: "arruma", role: "dialog", "aria-label": "Arrumar a casa por dentro" }), camada = document.getElementById("camada"); camada.textContent = ""; camada.appendChild(barra);
    var vidro = el("div", { class: "vidro" }); palco.appendChild(vidro);
    function achado(id) { return d.moveis.filter(function (m) { return m.id === id; })[0]; }
    function refaz() { var v = palco.querySelector(".moveis"), n = moveis(d, T[0], T[1]); v.replaceWith(n); var e = n.querySelector('[data-movel="' + sel + '"]'); if (e) e.classList.add("sel"); }
    function pinta() {
      var m = achado(sel) || d.moveis[0], livres = m.cores.filter(function (k) { return m.vitrine.indexOf(k) < 0; }); barra.textContent = "";
      barra.appendChild(el("div", { class: "cab" }, [el("h2", { txt: MOVEL[m.id] }), el("p", { txt: "Arraste na sala. Toque em outro móvel para trocar." })]));
      if (livres.length > 1) barra.appendChild(el("div", { class: "cores-m" }, livres.map(function (k) { return el("button", { type: "button", "aria-pressed": String(corDe(m) === k), "aria-label": "Cor: " + COR[k][0], css: "background:" + COR[k][1], clique: function () { dados().cor[m.id] = k; H.mudou(); refaz(); pinta(); } }); })));
      barra.appendChild(el("div", { class: "dois" }, [btn("Voltar tudo ao padrão", function () { H.confirmar("Voltar ao padrão?", "Os móveis voltam ao lugar e à cor de antes.", "Voltar ao padrão", function () { dados().pos[forma()] = {}; dados().cor = {}; H.mudou(); refaz(); pinta(); }); }, "cl"), btn("Pronto", function () { editando = null; H.modo(""); H.irPara("casa"); }, "am", "certo")]));
    }
    function em(e) { var r = palco.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * T[0], (e.clientY - r.top) / r.height * T[1]]; }
    vidro.addEventListener("pointerdown", function (e) {
      e.preventDefault(); var p = em(e), m = pega(d, p[0], p[1]); if (!m) return;
      sel = m.id; refaz(); pinta(); vidro.setPointerCapture(e.pointerId);
      var de = lugarDe(d, m).slice(), s = d.sala, mexeu = false;
      vidro.onpointermove = function (v) {
        var q = em(v), y = (q[1] - p[1]) / s.k, db = y / s.B[1], da = (q[0] - p[0]) / s.k - db * s.B[0], agora = lugarDe(d, m), alvo = [Math.round(de[0] + da), Math.round(de[1] + db)];
        /* anda em passos curtos até o dedo: encostou em algo, desliza pelo lado que ainda dá */
        var n = Math.max(1, Math.ceil(Math.max(Math.abs(alvo[0] - agora[0]), Math.abs(alvo[1] - agora[1])) / 6)), x = agora.slice();
        for (var i = 0; i < n; i++) [0, 1].forEach(function (e) { var y = x.slice(), f = (alvo[e] - x[e]) / (n - i); if (!f) return; y[e] = x[e] + f; if (pode(d, m, x, y)) x = y; });
        x = x.map(Math.round); if ((x[0] !== agora[0] || x[1] !== agora[1]) && pode(d, m, agora, x)) { dados().pos[forma()][m.id] = x; mexeu = true; }
        if (mexeu) refaz();
      };
      vidro.onpointerup = vidro.onpointercancel = function () { vidro.onpointermove = vidro.onpointerup = vidro.onpointercancel = null; if (mexeu) H.mudou(); };
    });
    refaz(); pinta();
  }

  /* ---- Editor de fora ---- */
  function editorFora() {
    var aba = "parede";
    H.abrirPainel("A casa por fora", function (c) {
      var f = fora();
      c.appendChild(el("div", { class: "frente" }, fachada("", "-grande")));
      c.appendChild(el("div", { class: "abas", role: "tablist" }, Object.keys(FORA).map(function (k) { return el("button", { type: "button", role: "tab", "aria-selected": String(aba === k), txt: FORA[k][0], clique: function () { aba = k; H.refaz(); } }); })));
      c.appendChild(el("div", { class: "opcoes-c" }, FORA[aba][1].map(function (o) {
        var g = {}; Object.keys(f).forEach(function (k) { g[k] = f[k]; }); g[aba] = o[0];
        return el("button", { type: "button", "aria-pressed": String(f[aba] === o[0]), clique: function () { dados().fora[aba] = o[0]; H.mudou(); H.refaz(); } }, [el("span", { class: "mini-c" }, fachada("", "-grande", g, true)), el("b", { txt: o[1] })]);
      })));
      c.appendChild(btn("Pronto", H.fechar, "am", "certo"));
    });
  }

  /* ---- Vitrine da loja: mostra, mas não vende ---- */
  function vitrine() {
    var g = el("div", { class: "opcoes-c" });
    Object.keys(FORA).forEach(function (k) { FORA[k][2].forEach(function (o) { var f = fora(); f[k] = o[0]; g.appendChild(el("div", {}, [el("span", { class: "mini-c" }, fachada("", "-grande", f, true)), el("b", { txt: FORA[k][0] + ": " + o[1].toLowerCase() })])); }); });
    (H.peca("casa").moveis || []).forEach(function (m) { m.vitrine.forEach(function (c) { g.appendChild(el("div", {}, [el("span", { class: "mini-c movelzinho" }, el("img", { src: ARTE + "movel-" + m.id + "-" + c + H.sufixo() + "-dia" + H.v(), alt: "", loading: "lazy" })), el("b", { txt: MOVEL[m.id] + ": " + COR[c][0].toLowerCase() })])); }); });
    return g;
  }
  return { fachada: function (d, css, suf) { return fachada(css, suf); }, moveis: moveis, cena: cena, escolha: escolha, editorFora: editorFora, editorDentro: editorDentro, vitrine: vitrine, editando: function () { return editando; }, esquece: function () { editando = null; }, _pode: pode, _ordem: ordem };
};
if (typeof module !== "undefined" && module.exports) module.exports = Casa;

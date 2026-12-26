/* Luta de Classes: a casa do jogador. Fachada em camadas, móveis que mudam de lugar e de cor, peças compradas na loja e o editor.
   Recebe de telas.js as ferramentas de que precisa (H). É só aparência: nada aqui muda as contas do jogo. */
var Casa = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ARTE = "arte/";
  /* cada parte: [nome, [[opção, nome]...], só na vitrine da loja] */
  var FORA = {
    parede: ["Parede", [["amarela", "Amarela"], ["azul", "Azul"], ["tijolo", "Tijolo"], ["madeira", "Madeira"]], [["pedra", "Pedra"], ["azulejo", "Azulejo"]]],
    telhado: ["Telhado", [["barro", "Telha de barro"], ["laje", "Laje"], ["telha", "Telha cinza"], ["frontao", "De frente"]], [["palha", "Palha"], ["jardim", "Jardim"]]],
    porta: ["Porta", [["vermelha", "Vermelha"], ["madeira", "Madeira"], ["azul", "Azul"], ["dupla", "Dupla"]], [["arco", "Arco"], ["vitral", "Vitral"]]],
    janela: ["Janela", [["cruz", "Quadrada"], ["veneziana", "Veneziana"], ["arco", "Arco"], ["larga", "Larga"]], [["redonda", "Redonda"], ["flor", "Florida"]]],
    quintal: ["Quintal", [["cerca", "Cerca"]], []]
  };
  var TEMA = { sov: "Soviética", vie: "Vietnamita", cor: "Coreana", chi: "Chinesa", bur: "Burquinense", cub: "Cubana", alb: "Albanesa" };
  Object.keys(FORA).forEach(function (k) { Object.keys(TEMA).forEach(function (t) { FORA[k][2].push([t, TEMA[t]]); }); });
  /* as peças da loja são maiores que o quadro da casa (torre, varanda, bambu): posição em % do quadro, e quanto sobe o que fica acima de uma parede alta */
  var QUADRO = { "": [-25.749, -20.29, 132.934, 133.816], "-grande": [-25.911, -22.593, 132.794, 137.778], "-larga": [-26.027, -20.994, 133.562, 134.807] };
  var SOBE = { "": { vie: 7.15, cor: 2.145 }, "-grande": { vie: 8.222, cor: 2.467 }, "-larga": { vie: 7.072, cor: 2.122 } };
  var SEM_OITAO = { laje: 1, jardim: 1, sov: 1, bur: 1 };
  var MOVEL = { cama: "Cama", criado: "Criado-mudo", mesa: "Mesa de estudo", estante: "Estante", guardaroupa: "Guarda-roupa", mesinha: "Mesinha", planta: "Planta", tapete: "Tapete", sofa: "Sofá", vaso: "Vaso", caixa: "Caixa" };
  var COR = { roxa: ["Roxa", "#5a1f82"], roxo: ["Roxo", "#5a1f82"], azul: ["Azul", "#2d6cae"], verde: ["Verde", "#1a8d4f"], vermelha: ["Vermelha", "#b3162f"], vermelho: ["Vermelho", "#b3162f"], dourada: ["Dourada", "#d9a514"], dourado: ["Dourado", "#d9a514"], preta: ["Preta", "#262029"], preto: ["Preto", "#262029"], madeira: ["Madeira", "#a8672f"], branca: ["Branca", "#f3efe6"], escura: ["Escura", "#573220"], vinho: ["Vinho", "#6d1430"], normal: ["Normal", "#6b9c4a"] };
  /* na vitrine, o verde e o vinho são tintas dos móveis de madeira */
  var LUGAR = { cama: "cama", caderno: "mesa", livros: "estante", guardaroupa: "guardaroupa" };
  var FAZ = { cama: 1, mesa: 1, estante: 1, guardaroupa: 1 };              /* móveis que servem para alguma coisa: só saem se houver outro igual na sala */
  var ALTO = 400, editando = null, qual = null;                            /* altura da parede; "qual" escolhe a tela (alta ou larga) ao arrumar as duas de uma vez */

  function dados() {
    var s = H.s(); if (!s.casa) s.casa = { fora: {}, cor: {}, pos: { alta: {}, larga: {} } };
    if (!s.casa.posta) { s.casa.posta = {}; s.casa.guardado = {}; }         /* peças da loja que estão na sala; móveis da casa que foram guardados */
    return s.casa;
  }
  function forma() { return qual || (H.sufixo() ? "larga" : "alta"); }
  function fora() { var f = dados().fora, o = {}; Object.keys(FORA).forEach(function (k) { o[k] = f[k] || FORA[k][1][0][0]; }); return o; }
  function duas(nome) { return ["dia", "noite"].map(function (q, i) { return el("img", { src: ARTE + nome + "-" + q + H.v(), alt: "", class: i ? "noite" : "", draggable: "false" }); }); }

  /* ---- Fachada: parede, oitão (o triângulo do telhado), janela, porta, telhado e quintal ---- */
  function camadas(f, suf) {
    var sobe = SOBE[suf][f.parede] || 0, l = [["parede", f.parede, 0]];
    if (!SEM_OITAO[f.telhado]) l.push([f.telhado === "frontao" ? "oitaob" : "oitaoa", f.parede, sobe]);
    ["janela", "porta", "telhado"].forEach(function (k) { l.push([k, f[k], sobe]); });
    l.push(TEMA[f.quintal] ? ["quintal", f.quintal, 0] : ["frente", "cerca", 0]);
    if (TEMA[f.quintal] && suf !== "-grande") l.push(["placa", "casa", 0]);      /* a placa "Sua casa" do mapa; na cerca comum ela já vem no desenho */
    return l.map(function (x) {
      var q = (TEMA[x[1]] || x[0] === "placa") && QUADRO[suf];
      return { nome: "casinha-" + x[0] + "-" + x[1] + suf, css: q ? "left:" + q[0] + "%;top:" + (q[1] - x[2]) + "%;width:" + q[2] + "%;height:" + q[3] + "%" : x[2] ? "top:" + -x[2] + "%" : null };
    });
  }
  function fachada(css, suf, f, soDia) {
    var e = el("div", { class: "fachada", css: css, "aria-hidden": "true" });
    camadas(f || fora(), suf).forEach(function (n) { duas(n.nome).slice(0, soDia ? 1 : 2).forEach(function (i) { if (n.css) i.style.cssText = n.css; e.appendChild(i); }); }); return e;
  }
  /* fachada em um quadrinho. muda: peças trocadas; com peça da loja, a casa fica menor para caber inteira */
  function mostra(muda, soDia) {
    var f = fora(); Object.keys(muda || {}).forEach(function (k) { f[k] = muda[k]; });
    return fachada(Object.keys(f).some(function (k) { return TEMA[f[k]]; }) ? "inset:17% 6% 9% 20%" : null, "-grande", f, soDia);
  }

  /* ---- Móveis ---- */
  function lugarDe(d, m, dono) { var p = dono ? null : dados().pos[forma()][m.id]; return p || [0, 0]; }
  function corDe(m, dono) { if (m.tipo) return "loja"; var c = dono ? null : dados().cor[m.id]; return c && m.cores.indexOf(c) >= 0 ? c : m.cores[0]; }
  function passo(sala, p) { return [sala.k * (p[0] * sala.A[0] + p[1] * sala.B[0]), sala.k * (p[0] * sala.A[1] + p[1] * sala.B[1])]; }      /* do chão para a tela */
  function naTela(sala, m, p) { return m.tipo === "parede" ? [sala.k * p[0], -sala.k * p[1]] : passo(sala, p); }                                 /* na parede, o segundo número é a altura */
  function tapete(m) { return m.id === "tapete" || m.tipo === "tapete"; }
  function noChao(m) { return !tapete(m) && (!m.tipo || m.tipo === "chao"); }
  function anda(c, p) { return [c[0] + p[0], c[1] + p[1], c[2] + p[0], c[3] + p[1]]; }
  function caixas(m, p) { return (m.caixas || [m.caixa]).map(function (c) { return anda(c, p); }); }
  /* o que está na sala agora: os móveis da casa, menos os guardados, e as peças da loja que foram postas */
  function todos(d, dono) {
    if (dono || !d.moveis) return d.moveis || [];
    var c = dados(), P = c.pos[forma()], loja = (d.loja || []).filter(function (m) { return c.posta[m.id] && P[m.id]; }), faz = {};
    loja.forEach(function (m) { if (m.faz) faz[m.faz] = m; });
    return d.moveis.filter(function (m) { return !c.guardado[m.id] || (FAZ[m.id] && !faz[m.id]); }).concat(loja);
  }
  function quemFaz(l, id) { return l.filter(function (m) { return m.id === id; })[0] || l.filter(function (m) { return m.faz === id; })[0]; }
  function atras(x, y) { return x.every(function (a) { return y.every(function (b) { return a[3] <= b[1] + 2 || a[2] <= b[0] + 2; }); }); }
  function ordem(d, dono) {                                           /* tapetes, depois o que está na parede, depois o chão (quem está atrás primeiro) e, por fim, o que pende do teto */
    var l = todos(d, dono), falta = l.filter(noChao).map(function (m) { return { m: m, c: caixas(m, lugarDe(d, m, dono)) }; }), r = l.filter(tapete).concat(l.filter(function (m) { return m.tipo === "parede"; }));
    while (falta.length) {
      var i = falta.findIndex(function (x) { return !falta.some(function (y) { return y !== x && atras(y.c, x.c) && !atras(x.c, y.c); }); });
      if (i < 0) i = 0; r.push(falta[i].m); falta.splice(i, 1);
    }
    return r.concat(l.filter(function (m) { return m.tipo === "teto"; }));
  }
  function poligono(l, dx, dy) { return l.map(function (p) { return [p[0] + dx, p[1] + dy]; }); }
  /* devolve a cena com lugares e obstáculos no lugar em que os móveis estão agora. dono: casa de outra pessoa, com tudo no padrão */
  function cena(d, dono) {
    if (!d.moveis) return d;
    var n = {}, l = todos(d, dono); Object.keys(d).forEach(function (k) { n[k] = d[k]; });
    n.andar = { chao: d.andar.chao, inicio: d.andar.inicio, altura: d.andar.altura, obstaculos: d.andar.obstaculos.concat.apply(d.andar.obstaculos, l.filter(noChao).map(function (m) { var q = passo(d.sala, lugarDe(d, m, dono)); return (m.sil || []).map(function (l) { return poligono(l, q[0], q[1]); }); })) };
    n.lugares = d.lugares.map(function (x) {
      var m = LUGAR[x.id] && quemFaz(l, LUGAR[x.id]); if (!m) return x;
      var q = passo(d.sala, lugarDe(d, m, dono)); if (!m.tipo && !q[0] && !q[1]) return x;
      var o = {}; Object.keys(x).forEach(function (k) { o[k] = x[k]; });
      if (m.tipo) { o.x = m.x + q[0]; o.y = m.y + q[1]; o.w = m.w; o.h = m.h; o.ex = o.x + m.w / 2; o.ey = o.y + 6; }
      else { o.x += q[0]; o.y += q[1]; if (o.ex) { o.ex += q[0]; o.ey += q[1]; } }
      return o;
    });
    return n;
  }
  /* parede e piso comprados: cobrem os da casa */
  function forro(suf, papel, piso, soDia) {
    var g = el("div", { class: "forro", "aria-hidden": "true" });
    [piso && "piso-" + piso, papel && "parede-" + papel].forEach(function (n) { if (n) duas(n + suf).slice(0, soDia ? 1 : 2).forEach(function (i) { g.appendChild(i); }); });
    return g;
  }
  function meuForro(dono) { var c = dados(); return forro(H.sufixo(), !dono && c.papel, !dono && c.piso); }
  function moveis(d, W, Hh, dono) {
    var g = el("div", { class: "moveis", "aria-hidden": "true" });
    function pc(v, t) { return (v / t * 100).toFixed(3) + "%"; }
    ordem(d, dono).forEach(function (m) {
      var q = naTela(d.sala, m, lugarDe(d, m, dono));
      var e = el("div", { class: "movel", "data-movel": m.id, css: "left:" + pc(m.x + q[0], W) + ";top:" + pc(m.y + q[1], Hh) + ";width:" + pc(m.w, W) + ";height:" + pc(m.h, Hh) }, duas("movel-" + m.id + "-" + corDe(m, dono) + H.sufixo()));
      if (m.luz) e.appendChild(el("i", { class: "luzinha noite", css: "left:" + pc(m.luz[0], m.w) + ";top:" + pc(m.luz[1], m.h) + ";width:" + pc(m.luz[2] * 1.3, m.w) }));
      g.appendChild(e);
    });
    return g;
  }

  /* ---- Editor de dentro: arrastar no chão, sem atravessar nada, e trocar a cor ---- */
  function sobra(a, b) { var x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return x > 1 && y > 1 ? x * y : 0; }
  function cabe(d, m, p) {                                             /* dentro da sala */
    var s = d.sala, o = m.caixa, n = anda(o, p);
    if (m.tipo === "parede") return n[0] >= Math.min(0, o[0]) && n[2] <= Math.max(s.a, o[2]) && m.z[0] + p[1] >= Math.min(8, m.z[0]) && m.z[1] + p[1] <= Math.max(ALTO, m.z[1]) && m.x + s.k * p[0] + m.w <= (forma() === "alta" ? 1080 : 1920) - 8;
    return !(n[0] < Math.min(0, o[0]) || n[1] < Math.min(0, o[1]) || n[2] > Math.max(s.a, o[2]) || n[3] > Math.max(s.b, o[3]) || ((m.preso || m.tipo === "teto") && p[1]));
  }
  function outros(d, m) { return d.sala.fixos.concat.apply(d.sala.fixos, todos(d).filter(function (x) { return x !== m && noChao(x); }).map(function (x) { return caixas(x, lugarDe(d, x)); })); }
  function pode(d, m, de, ate) {
    if (!cabe(d, m, ate)) return false; if (!noChao(m)) return true;
    var v = caixas(m, de), l = outros(d, m);
    return caixas(m, ate).every(function (n, i) { return l.every(function (c) { var q = sobra(n, c); return !q || q <= sobra(v[i], c); }); });
  }

  /* ---- Pôr e guardar peças ---- */
  function movelDe(d, id) { return d.moveis.concat(d.loja || []).filter(function (m) { return m.id === id; })[0]; }
  /* procura o lugar livre mais perto de onde a peça foi desenhada. Devolve null se não couber. */
  function acha(d, m, perto) {
    var s = d.sala, c = m.caixa, l = outros(d, m), na = m.tipo === "parede", cand = [], i, j, passoA = 12; perto = perto || .06;
    if (!noChao(m) && !na) return [0, 0];
    var j0 = na ? Math.min(8, m.z[0]) - m.z[0] : -c[1], j1 = na ? Math.max(ALTO, m.z[1]) - m.z[1] : m.preso ? -1 : s.b - c[3];
    cand.push([0, 0]);
    for (i = -c[0]; i <= s.a - c[2]; i += passoA) { cand.push([Math.round(i), 0]); for (j = j0; j <= j1; j += passoA) cand.push([Math.round(i), Math.round(j)]); }
    cand = cand.filter(function (p) { return cabe(d, m, p); }).map(function (p) { return [p, Math.hypot(p[0], p[1])]; }).sort(function (a, b) { return a[1] - b[1]; });
    if (na) {                                                            /* na parede: onde menos cobre a janela, a bandeira, outros quadros e os móveis */
      var ruins = (d.janelas || []).map(function (r) { return [r, 1.6]; }).concat(d.lugares.filter(function (x) { return x.id === "bandeira"; }).map(function (x) { return [[x.x, x.y, x.w, x.h], 3]; }), todos(d).filter(function (x) { return x !== m && !tapete(x); }).map(function (x) { var q = naTela(s, x, lugarDe(d, x)); return [[x.x + q[0], x.y + q[1], x.w, x.h], x.tipo === "parede" ? 3 : 2.5]; }));
      var melhor = null, nota = 1e9;
      cand.forEach(function (p) {
        var q = naTela(s, m, p[0]), e = [m.x + q[0], m.y + q[1], m.x + q[0] + m.w, m.y + q[1] + m.h], n = p[1] * 0.05;
        ruins.forEach(function (r) { n += sobra(e, [r[0][0], r[0][1], r[0][0] + r[0][2], r[0][1] + r[0][3]]) / (m.w * m.h) * 100 * r[1]; });
        if (n < nota) { nota = n; melhor = p[0]; }
      });
      return melhor;
    }
    /* no chão: primeiro com folga em volta, depois encostado; entre os lugares livres, o que menos esconde os outros móveis */
    var vizinhos = todos(d).filter(function (x) { return x !== m && x.tipo !== "teto"; }).map(function (x) { var q = naTela(s, x, lugarDe(d, x)); return [x.x + q[0], x.y + q[1], x.x + q[0] + x.w, x.y + q[1] + x.h, x.w * x.h, tapete(x) ? 25 : 100]; });
    for (j = 0; j < 2; j++) {
      var folga = j ? 0 : 10, bom = null, custo = 1e9;
      cand.forEach(function (p) {
        if (p[1] * perto >= custo || !caixas(m, p[0]).every(function (n) { return l.every(function (c) { return !sobra([n[0] - folga, n[1] - folga, n[2] + folga, n[3] + folga], c); }); })) return;
        var q = naTela(s, m, p[0]), e = [m.x + q[0], m.y + q[1], m.x + q[0] + m.w, m.y + q[1] + m.h], n = p[1] * perto;
        vizinhos.forEach(function (v) { n += sobra(e, v) / Math.min(v[4], m.w * m.h) * v[5]; });
        if (n < custo) { custo = n; bom = p[0]; }
      });
      if (bom) return bom;
    }
    return null;
  }
  function nasDuas(f) { var t = H.telas(); ["alta", "larga"].forEach(function (k) { qual = k; try { f(t[k].casa, dados().pos[k]); } finally { qual = null; } }); }
  /* põe uma peça da loja nas duas telas; devolve se coube na tela atual */
  function poe(id) {
    var c = dados(), coube = false, aqui = forma();
    c.posta[id] = 1;
    nasDuas(function (d, P) {
      var m = movelDe(d, id); if (P[id]) { if (qual === aqui) coube = true; return; }
      if (m.faz && !todos(d).some(function (x) { return x.tipo && x.faz === m.faz; })) c.guardado[m.faz] = 1;      /* entra no lugar do móvel que faz a mesma coisa */
      P[id] = [0, 0]; var p = acha(d, m); if (p) { P[id] = p; if (qual === aqui) coube = true; } else delete P[id];
    });
    if (!c.pos.alta[id] && !c.pos.larga[id]) delete c.posta[id];
    return coube;
  }
  function podeGuardar(d, m) { var f = m.faz || (FAZ[m.id] && m.id); return !f || todos(d).some(function (x) { return x !== m && (x.id === f || x.faz === f); }) || !!m.tipo; }
  function guarda(id) {
    var c = dados(), m = movelDe(H.peca("casa"), id);
    if (!m.tipo) { c.guardado[id] = 1; return; }
    delete c.posta[id]; delete c.pos.alta[id]; delete c.pos.larga[id]; if (m.faz && !todos(H.peca("casa")).some(function (x) { return x.faz === m.faz; })) volta(m.faz);
  }
  /* móvel da casa volta para a sala, em um lugar livre */
  function volta(id) {
    var c = dados(), coube = {}, ok; delete c.guardado[id];
    nasDuas(function (d, P) {
      var m = movelDe(d, id); if (!m) return; var p = lugarDe(d, m), l = outros(d, m);
      if (noChao(m) && caixas(m, p).some(function (n) { return l.some(function (x) { return sobra(n, x); }); })) { delete P[id]; p = acha(d, m); if (p) P[id] = p; }
      coube[qual] = !!p;
    });
    ok = forma() in coube ? coube[forma()] : coube.alta || coube.larga;      /* o sofá só existe na tela larga */
    if (!ok && (!FAZ[id] || todos(H.peca("casa")).some(function (x) { return x.faz === id; }))) c.guardado[id] = 1;      /* sem lugar livre: continua guardado */
    return ok;
  }
  /* em que ordem os móveis da casa entram na sala montada (0 = o maior), na tela alta e na larga, para sobrar passagem para andar */
  var ENTRA = { sov: ["0213", "1203"], vie: ["2103", "1023"], cor: ["3012", "2310"], bur: ["1203", "3102"], cub: ["0213", "0123"], alb: ["0213", "2301"], rosa: ["1023", "0123"], bakunin: ["0123", "3102"] };
  /* sala inteira de um tema: cada peça onde foi desenhada; cama, estante e o que mais serve para algo vão para o espaço que sobra */
  function montar(tema, ids, piso) {
    var c = dados(); c.posta = {}; c.guardado = {}; c.papel = tema; if (piso) c.piso = piso; else delete c.piso;
    nasDuas(function (d, P) {
      (d.loja || []).forEach(function (m) { delete P[m.id]; });
      var l = d.loja.filter(function (m) { return ids.indexOf("movel:" + m.id) >= 0; });
      d.moveis.forEach(function (m) { if (!FAZ[m.id] || l.some(function (x) { return x.faz === m.id; })) c.guardado[m.id] = 1; });
      var ficam = d.moveis.filter(function (m) { return !c.guardado[m.id]; }); ficam.forEach(function (m) { c.guardado[m.id] = 1; });   /* saem um instante, para as peças novas entrarem primeiro */
      var soFaz = FAZ; FAZ = {};
      l.filter(function (m) { return m.tipo !== "parede"; }).forEach(function (m) { c.posta[m.id] = 1; P[m.id] = [d.sala.recuo, 0]; });
      ficam.sort(function (a, b) { return area(b) - area(a); });
      var o = (ENTRA[tema] || [])[qual === "larga" ? 1 : 0]; if (o) ficam = o.split("").map(function (i) { return ficam[i]; }).filter(Boolean);
      ficam.forEach(function (m) { delete c.guardado[m.id]; delete P[m.id]; var p = acha(d, m, .015); if (p && (p[0] || p[1])) P[m.id] = p; });
      FAZ = soFaz;
      l.filter(function (m) { return m.tipo === "parede"; }).sort(function (a, b) { return b.w * b.h - a.w * a.h; }).forEach(function (m) { c.posta[m.id] = 1; P[m.id] = [0, 0]; P[m.id] = acha(d, m) || [0, 0]; });
    });
  }
  function area(m) { return (m.caixa[2] - m.caixa[0]) * (m.caixa[3] - m.caixa[1]); }
  function dentro(p, x, y) { var d = false; for (var i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; }
  function pega(d, x, y) {
    var l = ordem(d).reverse();
    return l.filter(function (m) { var q = naTela(d.sala, m, lugarDe(d, m)); return (m.sil && m.sil.length ? m.sil : [[[m.x, m.y], [m.x + m.w, m.y], [m.x + m.w, m.y + m.h], [m.x, m.y + m.h]]]).some(function (s) { return dentro(s, x - q[0], y - q[1]); }); })[0];
  }
  function escolha() {
    H.abrirPainel("Arrumar a casa", function (c) {
      c.appendChild(el("p", { class: "grande", txt: "Mudar é de graça, quantas vezes você quiser." }));
      c.appendChild(btn("Por fora: parede, telhado, porta e janela", editorFora, "am", "casa"));
      c.appendChild(btn("Por dentro: mover e pintar os móveis", editorDentro, "am", "canto"));
    }, "arrumar");
  }
  /* nome e miniatura de um móvel */
  function nomeDe(m) { return m.tipo ? H.loja.nome("movel:" + m.id) : MOVEL[m.id]; }
  function foto(m) { return el("img", { src: ARTE + "movel-" + m.id + "-" + corDe(m) + H.sufixo() + "-dia" + H.v(), alt: "", loading: "lazy", draggable: "false" }); }
  function editorDentro(comeca) {
    if (H.lugar() !== "casa") H.irPara("casa");
    var d = H.peca("casa"), palco = document.querySelector("#palco .cena"), T = H.tamanho(), vista = "mover", sel = editando = (todos(d).filter(function (m) { return m.id === comeca; })[0] || todos(d).filter(noChao)[0] || todos(d)[0]).id;
    H.modo("arruma");
    var barra = el("section", { class: "arruma", role: "dialog", "aria-label": "Arrumar a casa por dentro" }), camada = document.getElementById("camada"); camada.textContent = ""; camada.appendChild(barra);
    var vidro = el("div", { class: "vidro" }); palco.appendChild(vidro);
    function achado(id) { return todos(d).filter(function (m) { return m.id === id; })[0]; }
    function refaz() { var v = palco.querySelector(".moveis"), n = moveis(d, T[0], T[1]); v.replaceWith(n); var e = n.querySelector('[data-movel="' + sel + '"]'); if (e && vista === "mover") e.classList.add("sel"); }
    function muda(tudo) { H.mudou(); if (tudo) palco.querySelector(".forro").replaceWith(meuForro()); if (!achado(sel)) sel = (todos(d).filter(noChao)[0] || todos(d)[0]).id; refaz(); pinta(); }
    function tira(l) { return el("div", { class: "tira-m" }, l); }
    function guardados() {
      var c = dados(), aqui = todos(d), l = d.moveis.concat(d.loja || []).filter(function (m) { return aqui.indexOf(m) < 0 && (!m.tipo || H.loja.tem("movel:" + m.id)); });
      if (!l.length) return barra.appendChild(el("p", { class: "nota", txt: "Nada guardado. O que você comprar na loja aparece aqui." }));
      barra.appendChild(tira(l.map(function (m) { return el("button", { type: "button", clique: function () {
        var ok = m.tipo ? poe(m.id) : volta(m.id);
        if (!ok) return H.aviso("Não coube. Guarde ou afaste algum móvel e tente de novo.", "canto");
        sel = m.id; vista = "mover"; muda(); H.aviso(nomeDe(m) + ": na sala. Arraste para o lugar que quiser.", "certo");
      } }, [el("span", {}, foto(m)), el("b", { txt: nomeDe(m) })]); })));
    }
    function forros() {
      var c = dados(), L = H.loja, papeis = [["", "Da casa"]].concat(L.meus("papel").map(function (k) { return [k, L.curto(k)]; })), pisos = [["", "Da casa"]].concat(L.meus("piso").map(function (k) { return [k, L.nome("piso:" + k).replace(/^Piso de (.)/, function (_, a) { return a.toUpperCase(); })]; }));
      if (papeis.length + pisos.length === 2) return barra.appendChild(el("p", { class: "nota", txt: "Paredes e pisos novos estão na loja, na sede do Pinhão." }));
      [["Parede", papeis, "papel"], ["Piso", pisos, "piso"]].forEach(function (x) {
        if (x[1].length > 1) barra.appendChild(el("div", { class: "partes corre" }, [el("b", { txt: x[0] })].concat(x[1].map(function (o) { return el("button", { type: "button", "aria-pressed": String((c[x[2]] || "") === o[0]), txt: o[1], clique: function () { if (o[0]) c[x[2]] = o[0]; else delete c[x[2]]; muda(true); } }); }))));
      });
    }
    function pinta() {
      var m = achado(sel) || todos(d)[0], cores = m.tipo ? [] : m.cores.filter(function (k) { return m.vitrine.indexOf(k) < 0 || H.loja.tem("tinta:" + m.id + "-" + k); }); barra.textContent = "";
      barra.appendChild(el("div", { class: "abas a3", role: "tablist" }, [["mover", "Mover"], ["guardados", "Guardados"], ["forro", "Parede e piso"]].map(function (a) { return el("button", { type: "button", role: "tab", "aria-selected": String(vista === a[0]), txt: a[1], clique: function () { vista = a[0]; refaz(); pinta(); } }); })));
      if (vista === "guardados") guardados(); else if (vista === "forro") forros();
      else {
        barra.appendChild(el("div", { class: "cab" }, [el("h2", { txt: nomeDe(m) }), el("p", { txt: m.tipo === "parede" ? "Arraste na parede. Toque em outro móvel para trocar." : "Arraste na sala. Toque em outro móvel para trocar." })]));
        if (cores.length > 1) barra.appendChild(el("div", { class: "cores-m" }, cores.map(function (k) { return el("button", { type: "button", "aria-pressed": String(corDe(m) === k), "aria-label": "Cor: " + COR[k][0], css: "background:" + COR[k][1], clique: function () { dados().cor[m.id] = k; H.mudou(); refaz(); pinta(); } }); })));
        if (podeGuardar(d, m)) barra.appendChild(el("button", { type: "button", class: "guardar", txt: "Guardar este móvel", clique: function () { guarda(m.id); muda(); } }));
      }
      barra.appendChild(el("div", { class: "dois" }, [btn("Voltar tudo ao padrão", function () { H.confirmar("Voltar ao padrão?", "Os móveis da casa voltam ao lugar e à cor de antes. As peças da loja ficam guardadas.", "Voltar ao padrão", function () { var c = dados(); c.pos = { alta: {}, larga: {} }; c.cor = {}; c.posta = {}; c.guardado = {}; delete c.papel; delete c.piso; muda(true); }); }, "cl"), btn("Pronto", function () { editando = null; H.modo(""); H.irPara("casa"); }, "am", "certo")]));
      encolhe();
    }
    /* no celular, a sala encolhe para caber inteira acima do painel */
    function encolhe() {
      ["--sala", "--desce"].forEach(function (v) { palco.style.removeProperty(v); }); if (H.sufixo()) return;
      var y = palco.getBoundingClientRect().top, desce = Math.max(0, 8 - y), livre = barra.getBoundingClientRect().top - y - desce - 6;
      palco.style.setProperty("--sala", Math.max(.45, Math.min(.79, livre / palco.offsetHeight)).toFixed(3)); palco.style.setProperty("--desce", desce + "px");
    }
    function em(e) { var r = palco.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * T[0], (e.clientY - r.top) / r.height * T[1]]; }
    vidro.addEventListener("pointerdown", function (e) {
      e.preventDefault(); var p = em(e), m = pega(d, p[0], p[1]); if (!m) return;
      sel = m.id; vista = "mover"; refaz(); pinta(); vidro.setPointerCapture(e.pointerId);
      var de = lugarDe(d, m).slice(), s = d.sala, mexeu = false, na = m.tipo === "parede";
      vidro.onpointermove = function (v) {
        var q = em(v), y = (q[1] - p[1]) / s.k, db = na ? -y : m.preso || m.tipo === "teto" ? 0 : y / s.B[1], da = (q[0] - p[0]) / s.k - (na ? 0 : db * s.B[0]), agora = lugarDe(d, m), alvo = [Math.round(de[0] + da), Math.round(de[1] + db)];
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
      c.appendChild(el("div", { class: "frente" }, mostra()));
      c.appendChild(el("div", { class: "abas a5", role: "tablist" }, Object.keys(FORA).map(function (k) { return el("button", { type: "button", role: "tab", "aria-selected": String(aba === k), txt: FORA[k][0], clique: function () { aba = k; H.refaz(); } }); })));
      c.appendChild(el("div", { class: "opcoes-c" }, FORA[aba][1].concat(FORA[aba][2].filter(function (o) { return o[0] === f[aba] || H.loja.tem("f" + aba + ":" + o[0]); })).map(function (o) {
        var g = {}; g[aba] = o[0];
        return el("button", { type: "button", "aria-pressed": String(f[aba] === o[0]), clique: function () { dados().fora[aba] = o[0]; H.mudou(); H.refaz(); } }, [el("span", { class: "mini-c" }, mostra(g, true)), el("b", { txt: o[1] })]);
      })));
      c.appendChild(btn("Pronto", H.fechar, "am", "certo"));
    });
  }

  /* ---- Prévia de uma sala, para a loja. ids: peças do tema; nada aqui muda a casa ---- */
  function previa(ids) {
    var suf = "", d = H.telas().alta.casa, papel, piso, l = [], W = 1080, A = 1920, v = { tapete: 0, parede: 1, chao: 2, teto: 3 };
    ids.forEach(function (i) { var p = i.split(":"); if (p[0] === "papel") papel = p[1]; if (p[0] === "piso") piso = p[1]; if (p[0] === "movel") l.push(movelDe(d, p[1])); });
    l.sort(function (a, b) { return v[a.tipo] - v[b.tipo] || a.caixa[3] - b.caixa[3]; }); l = l.map(function (m) { return [m, [0, 0]]; });
    if (papel && l.length) {                                             /* sala inteira: mostra como ela fica montada de verdade, sem mexer na casa da pessoa */
      var s = H.s(), minha = s.casa; s.casa = { fora: {}, cor: {}, pos: { alta: {}, larga: {} } };
      try { montar(papel, ids, piso); qual = "alta"; l = ordem(d).map(function (m) { return [m, naTela(d.sala, m, lugarDe(d, m))]; }); } finally { qual = null; s.casa = minha; }
    }
    var g = el("div", { class: "previa", "aria-hidden": "true" }, [el("img", { src: ARTE + "casa" + suf + "-dia" + H.v(), alt: "" }), forro(suf, papel, piso, true)]);
    l.forEach(function (x) { var m = x[0]; g.appendChild(el("img", { src: ARTE + "movel-" + m.id + "-" + (m.tipo ? "loja" : m.cores[0]) + suf + "-dia" + H.v(), alt: "", css: "inset:auto;left:" + (m.x + x[1][0]) / W * 100 + "%;top:" + (m.y + x[1][1]) / A * 100 + "%;width:" + m.w / W * 100 + "%;height:" + m.h / A * 100 + "%" })); });
    return el("div", { class: "previa-q" }, g);
  }
  function pintaMovel(id, cor) {                                      /* "fora": este móvel não existe nesta tela; "cheia": pintado, mas sem lugar na sala */
    var c = dados(); c.cor[id] = cor; var ok = !c.guardado[id] || volta(id);
    return !movelDe(H.peca("casa"), id) ? "fora" : ok ? "" : "cheia";
  }
  return { fachada: function (d, css, suf) { return fachada(css, suf); }, moveis: moveis, cena: cena, escolha: escolha, editorFora: editorFora, editorDentro: editorDentro, mostra: mostra, previa: previa, forro: meuForro, dados: dados, poe: poe, volta: volta, guarda: guarda, montar: montar, pintaMovel: pintaMovel, _todos: todos, editando: function () { return editando; }, esquece: function () { editando = null; }, _pode: pode, _ordem: ordem };
};
if (typeof module !== "undefined" && module.exports) module.exports = Casa;

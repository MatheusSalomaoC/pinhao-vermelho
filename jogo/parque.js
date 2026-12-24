/* Luta de Classes: parque e feira. Frases prontas, gestos, amizade e visita, por enquanto só com bots (nada passa pela internet).
   Recebe de telas.js as ferramentas de que precisa (H). Os textos ficam no banco (H.C().parque). */
var Parque = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ic = H.ic, SEG = 1000;
  var GESTOS = [["acena", "Acenar"], ["palmas", "Bater palmas"], ["punho", "Erguer o punho"], ["danca", "Dançar"], ["pula", "Comemorar"], ["abraco", "Abrir os braços"]];
  /* aparência fixa de cada bot, na ordem em que aparecem no texto */
  var CARAS = [
    { genero: "feminino", peso: 0.55, musculos: 0.3, altura: 0.45, pele: "p8", rosto: "redondo", cabelo: "black", cabeloCor: "#1c1214", blusa: "listrada", blusaCor: "#f5c400", calca: "jeans", tenis: "tenis", tenisCor: "#9b1228", acessorios: { orelha: "argolas" } },
    { genero: "masculino", peso: 0.4, musculos: 0.6, altura: 0.75, pele: "p3", rosto: "quadrado", cabelo: "curto", cabeloCor: "#6b3f25", barba: "curta", blusa: "moletom", blusaCor: "#2d6cae", calca: "cargo", calcaCor: "#5c6b45", tenis: "bota", tenisCor: "#7a4a28" },
    { genero: "feminino", peso: 0.35, musculos: 0.2, altura: 0.6, pele: "p5", rosto: "oval", cabelo: "cacheadoLongo", cabeloCor: "#3b2219", blusa: "regata", blusaCor: "#1a8d4f", calca: "saiaLonga", calcaCor: "#9b1228", tenis: "chinelo", tenisCor: "#7a4a28", acessorios: { olhos: "oculosRedondo" } },
    { genero: "feminino", peso: 0.5, musculos: 0.5, altura: 0.35, pele: "p2", rosto: "coracao", cabelo: "chanel", cabeloCor: "#b5491f", blusa: "camiseta", blusaCor: "#5a1f82", calca: "jardineira", calcaCor: "#2f4f7f", tenis: "canoAlto", tenisCor: "#f5c400", acessorios: { pescoco: "lenco" } },
    { genero: "masculino", peso: 0.8, musculos: 0.3, altura: 0.5, pele: "p7", rosto: "redondo", cabelo: "raspado", cabeloCor: "#1c1214", barba: "bigode", blusa: "camisa", blusaCor: "#fff3bd", calca: "social", calcaCor: "#27334d", tenis: "social", tenisCor: "#2a2430", acessorios: { cabeca: "boina" } },
    { genero: "feminino", peso: 0.8, musculos: 0.25, altura: 0.35, pele: "p7", rosto: "redondo", cabelo: "coque", cabeloCor: "#d9d3cf", blusa: "camisa", blusaCor: "#5a1f82", calca: "saiaLonga", calcaCor: "#27334d", tenis: "sapatilha", tenisCor: "#9b1228", acessorios: { orelha: "argolas" } }
  ];
  var PANOS = [
    { m: "h2", c: ["amarelo", "verde"], o: [{ i: "trigo", c: "preto", x: 50, y: 50, t: 3 }] }, { m: "diag", c: ["azul", "branco"], o: [{ i: "engrenagem", c: "vermelho", x: 50, y: 50, t: 3 }] }, { m: "lisa", c: ["vermelho"], o: [{ i: "livro", c: "amarelo", x: 50, y: 50, t: 4 }] },
    { m: "v2", c: ["preto", "vermelho"], o: [{ i: "punho", c: "branco", x: 50, y: 50, t: 4 }] }, { m: "tri", c: ["roxo", "rosa", "amarelo"], o: [{ i: "estrela", c: "vermelho", x: 18, y: 50, t: 2 }] }, { m: "sol", c: ["laranja", "creme"], o: [{ i: "ancora", c: "azul", x: 50, y: 50, t: 4 }] }
  ];
  var cena = null, eu = null, bots = [], timers = [], lugar = "", dono = null, visita = null;

  function T() { return H.C().parque; }
  function dados() { var s = H.s(); if (!s.convivio) s.convivio = { amigos: {}, pedidos: {}, spam: { l: [], ate: 0, vezes: 0, quando: 0 } }; return s.convivio; }
  function um(l) { return l[Math.floor(Math.random() * l.length)]; }
  function amigo(id) { return !!dados().amigos[id]; }
  function depois(ms, f) { var t = setTimeout(function () { timers = timers.filter(function (x) { return x !== t; }); if (cena) f(); }, ms); timers.push(t); }
  function boneco(conf) { return H.boneco(conf, { pose: "diagonal" }); }
  function ficha(id) { return T().bots.filter(function (b) { return b.id === id; })[0]; }
  function cara(id) { return CARAS[T().bots.map(function (b) { return b.id; }).indexOf(id) % CARAS.length]; }

  /* ---- Entrar e sair das cenas em que o boneco anda ---- */
  function sair() { timers.forEach(clearTimeout); timers = []; if (cena) cena.fim(); cena = eu = null; bots = []; }
  /* onde: { lugar: "casa"|"parque"|"visita", dados: a cena, el: elemento do tamanho da cena, W, H, tela: elemento que recebe os toques, camera } */
  function entrar(o) {
    sair(); lugar = o.lugar; var s = H.s(); if (!o.dados.andar || !s.boneco) return;
    cena = Andar.cena({ onde: o.el, W: o.W, H: o.H, andar: o.dados.andar, camera: o.camera && function (dt) { o.camera(eu, dt); }, visivel: o.visivel });
    eu = cena.novo({ svg: boneco(s.boneco), rapidez: o.lugar === "parque" ? 1.05 : 0.85 }); eu.el.classList.add("eu-b");
    if (o.camera) o.camera(eu, 0);
    o.tela.addEventListener("contextmenu", function (e) { e.preventDefault(); if (cena) andar(cena.ponto(e)); });
    /* no celular, um toque no chão; no computador o clique comum continua servindo só para os objetos */
    o.tela.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("button"), feira = b && b.dataset.lug === "feira"; if (!feira && (b || e.pointerType === "mouse")) return; if (cena) andar(cena.ponto(e)); });
    if (o.lugar === "parque") turma(o.dados);
    else if (o.lugar === "visita") recebe(dono, o.dados);
    else if (visita && o.lugar === "casa") recebe(visita, o.dados);
    else if (H.povo) H.povo({ cena: cena, eu: eu, dados: o.dados, lugar: o.lugar, depois: depois });
  }
  function andar(p) {
    if (!eu) return; var m = document.createElement("i"); m.className = "alvo"; var c = eu.el.parentNode;
    eu.vai(p[0], p[1]);
    var f = eu.rota.length ? eu.rota[eu.rota.length - 1] : [eu.x, eu.y], W = H.tamanho(); m.style.left = f[0] / W[0] * 100 + "%"; m.style.top = f[1] / W[1] * 100 + "%"; c.appendChild(m); setTimeout(function () { m.remove(); }, 700);
  }

  /* ---- Bots ---- */
  function poeBot(f, em) {
    var b = cena.novo({ id: f.id, svg: boneco(cara(f.id)), em: em, nome: f.nome, bot: true, rotulo: f.nome + ", bot. Abrir opções", lado: Math.random() < 0.5 ? -1 : 1, rapidez: 0.6 + Math.random() * 0.25, toque: function () { b.para(); b.vira(eu.x); eu.vira(b.x); cartao(f.id); } });
    b.ficha = f; bots.push(b); return b;
  }
  function turma(d) {
    var pts = H.mistura(d.pontos || [d.andar.inicio]);
    T().bots.forEach(function (f, i) { if (f.id !== visita) vidaDe(poeBot(f, pts[i % pts.length]), d); });
    /* quem gosta de fazer amizade pede primeiro, um tempinho depois que você chega */
    var q = T().bots.filter(function (f) { return f.pede; })[0], c = dados();
    if (q && !amigo(q.id) && !c.pedidos[q.id]) depois(14000, function () { if (amigo(q.id) || c.pedidos[q.id]) return; c.pedidos[q.id] = "recebido"; H.mudou(); H.pinta(); H.aviso(q.nome + " (bot) pediu sua amizade. Veja em Amigos.", "gente"); var b = acha(q.id); if (b) { b.vira(eu.x); b.faz("acena"); b.diz(um(T().resposta_amizade.pediu)); } });
    T().bots.forEach(function (f) { if (c.pedidos[f.id] === "enviado") depois(1500, function () { conclui(f); }); });      /* saiu do parque antes da resposta */
  }
  function acha(id) { return bots.filter(function (b) { return b.id === id; })[0]; }
  function vidaDe(b, d) {
    depois(3000 + Math.random() * 9000, function () {
      var x = Math.random(), p = d.pontos;
      if (!b.rota.length && !b.gesto && !(b.ocupado > Date.now())) {
        if (x < 0.5 && p) { var a = p[Math.floor(Math.random() * p.length)]; b.vai(a[0] + (Math.random() - 0.5) * 160, a[1] + (Math.random() - 0.5) * 110); }
        else if (x < 0.68) b.faz(H.mistura(GESTOS)[0][0]);
        else if (x < 0.82) b.diz(H.mistura(b.ficha.falas)[0]);
      }
      vidaDe(b, d);
    });
  }
  function recebe(id, d) {                                           /* anfitrião ou visita, dentro de uma casa */
    var f = ficha(id); if (!f) return; var i = d.andar.inicio, b = poeBot(f, [i[0] + d.andar.altura * 0.45, i[1] - d.andar.altura * 0.12]);
    b.vira(eu.x); eu.vira(b.x); depois(700, function () { b.faz("acena"); b.diz(lugar === "visita" ? "Oi! Que bom que você veio." : "Que casa bonita! Valeu pelo convite."); });
    (function anda() { depois(6000 + Math.random() * 8000, function () { if (!b.rota.length && !(b.ocupado > Date.now())) b.vai(i[0] + (Math.random() - 0.5) * d.andar.altura * 2.2, i[1] + (Math.random() - 0.5) * d.andar.altura * 1.4); anda(); }); })();
  }

  /* ---- Falar por frases prontas e gestos, com limite contra spam ---- */
  function manda(chave, f) {
    var c = dados(), agora = H.agora(), r = Parque.spam(c.spam, chave, agora);
    if (r) { H.mudou(); H.fechar(); return H.aviso("Muitas mensagens seguidas. Você volta a falar em " + Math.ceil((r - agora) / SEG) + " segundos.", "relogio"); }
    f();
  }
  function perto() { return bots.filter(function (b) { return Math.hypot(b.x - eu.x, b.y - eu.y) < H.alcance(); }).sort(function (a, b) { return Math.hypot(a.x - eu.x, a.y - eu.y) - Math.hypot(b.x - eu.x, b.y - eu.y); }); }
  function responde(txts, gesto) {
    var b = perto()[0]; if (!b) return; b.para(); b.vira(eu.x); eu.vira(b.x); b.ocupado = Date.now() + 6000;
    depois(1100 + Math.random() * 1300, function () { if (gesto) b.faz(gesto); if (txts && txts.length) b.diz(H.mistura(txts)[0]); });
  }
  function dizer(txt) { manda("f:" + txt, function () { H.fechar(); eu.para(); eu.diz(txt); H.voz(txt); responde(T().respostas[txt], Math.random() < 0.35 ? "acena" : null); }); }
  function gesto(g) { manda("g:" + g, function () { H.fechar(); eu.faz(g); responde(null, g); }); }
  function bloqueio(c, ate) { c.appendChild(el("p", { class: "lembrete ruim" }, ["Muitas mensagens seguidas. Você volta a falar em ", el("b", { "data-ate": ate + (H.s().salto || 0) }), "."])); H.quando(ate + (H.s().salto || 0)); }
  function preso() { var a = dados().spam.ate; return a > H.agora() ? a : 0; }
  function frases() {
    H.abrirPainel("Frases", function (c) {
      var a = preso(); if (a) bloqueio(c, a);
      T().frases.forEach(function (g) { c.appendChild(el("h3", { class: "sec", txt: g.grupo })); c.appendChild(el("div", { class: "frases" }, g.itens.map(function (t) { var b = el("button", { type: "button", txt: t, clique: function () { dizer(t); } }); b.disabled = !!a; return b; }))); });
    }); H.pinta();
  }
  function gestos() {
    H.abrirPainel("Gestos", function (c) {
      var a = preso(); if (a) bloqueio(c, a);
      c.appendChild(el("div", { class: "gestos" }, GESTOS.map(function (g) { var b = el("button", { type: "button", clique: function () { gesto(g[0]); } }, [el("span", { class: "bd " + g[0] + " mostra", html: boneco(H.s().boneco) }), el("b", { txt: g[1] })]); b.disabled = !!a; return b; })));
    }); H.pinta();
  }

  /* ---- Amizade e visita ---- */
  function pedir(f) {
    var c = dados(); c.pedidos[f.id] = "enviado"; H.mudou(); H.aviso("Pedido enviado para " + f.nome + ".", "gente"); H.fechar();
    depois(2600, function () { conclui(f); });
  }
  function conclui(f) {
    var c = dados(), b = acha(f.id); if (c.pedidos[f.id] !== "enviado") return; if (b) b.vira(eu.x);
    if (f.aceita) { delete c.pedidos[f.id]; c.amigos[f.id] = H.agora(); if (b) { b.faz("pula"); b.diz(um(T().resposta_amizade.aceitou)); } H.destaque({ ic: "gente", titulo: f.nome + " aceitou a amizade!", txt: "Agora vocês podem visitar a casa um do outro.", som: "gente", tipo: "festa" }); }
    else { c.pedidos[f.id] = "recusado"; if (b) b.diz(um(T().resposta_amizade.recusou)); H.aviso(f.nome + " não aceitou o pedido desta vez.", "gente"); }
    H.mudou(); H.pinta();
  }
  function aceitar(f) { var c = dados(); delete c.pedidos[f.id]; c.amigos[f.id] = H.agora(); H.mudou(); H.fechar(); var b = acha(f.id); if (b) { b.vira(eu.x); b.faz("pula"); } H.destaque({ ic: "gente", titulo: "Você e " + f.nome + " agora são amigos!", txt: "Vocês podem visitar a casa um do outro.", som: "gente", tipo: "festa" }); H.pinta(); }
  function recusar(f) { dados().pedidos[f.id] = "voce"; H.mudou(); H.fechar(); H.pinta(); H.aviso("Pedido recusado. " + f.nome + " não recebe aviso.", "certo"); }
  function desfazer(f) { H.confirmar("Desfazer a amizade?", "Você e " + f.nome + " deixam de poder visitar a casa um do outro. Dá para pedir amizade de novo.", "Desfazer", function () { delete dados().amigos[f.id]; if (visita === f.id) visita = null; H.mudou(); H.fechar(); H.pinta(); }); }
  function visitar(f) { dono = f.id; H.irPara("visita"); }
  function chamar(f) { visita = f.id; H.irPara("casa"); }
  function acoes(f) {
    var c = dados(), p = c.pedidos[f.id];
    if (amigo(f.id)) {
      var l = [lugar === "visita" && dono === f.id ? btn("Voltar ao parque", function () { H.irPara("parque"); }, "am", "mapa") : btn("Visitar a casa", function () { visitar(f); }, "am", "casa")];
      l.push(visita === f.id ? btn("Encerrar a visita", function () { visita = null; H.irPara(lugar === "casa" ? "casa" : lugar); H.aviso(f.nome + " foi embora.", "casa"); }, "cl", "volta") : btn("Chamar para a minha casa", function () { chamar(f); }, "cl", "porto"));
      l.push(btn("Desfazer amizade", function () { desfazer(f); }, "cl")); return l;
    }
    if (p === "recebido") return [btn("Aceitar amizade", function () { aceitar(f); }, "am", "certo"), btn("Recusar", function () { recusar(f); }, "cl", "fecha")];
    if (p === "enviado") { var b = btn("Pedido enviado", function () {}, "cl"); b.disabled = true; return [b]; }
    return [btn(p === "recusado" ? "Pedir amizade de novo" : "Pedir amizade", function () { pedir(f); }, "am", "gente")];
  }
  function pessoa(f) { return el("div", { class: "pessoa" }, [el("span", { class: "rosto", html: H.boneco(cara(f.id), { busto: true }) }), el("div", {}, [el("h3", {}, [f.nome + " ", el("i", { class: "bot", txt: "bot" })]), el("p", { txt: f.jeito }), el("p", { class: "nota", txt: f.grupo + (f.linha ? " · linha " + f.linha : "") })])]); }
  function cartao(id) { var f = ficha(id); H.abrirPainel(f.nome, function (c) { c.appendChild(pessoa(f)); acoes(f).forEach(function (b) { c.appendChild(b); }); c.appendChild(el("p", { class: "nota", css: "margin-top:12px", txt: "Bot é um boneco controlado pelo jogo, para testar o parque. Ainda não há outras pessoas aqui." })); }); }
  function amigos() {
    H.abrirPainel("Amigos", function (c) {
      var d = dados(), r = T().bots.filter(function (f) { return d.pedidos[f.id] === "recebido"; }), a = T().bots.filter(function (f) { return amigo(f.id); });
      if (r.length) { c.appendChild(el("h3", { class: "sec", txt: "Pedidos de amizade" })); r.forEach(function (f) { c.appendChild(el("article", { class: "amigo" }, [pessoa(f)].concat(acoes(f)))); }); }
      c.appendChild(el("h3", { class: "sec", txt: "Seus amigos" }));
      if (!a.length) c.appendChild(el("p", { class: "lembrete", txt: "Ainda ninguém. No parque, toque em alguém e peça amizade." }));
      a.forEach(function (f) { c.appendChild(el("article", { class: "amigo" }, [pessoa(f)].concat(acoes(f)))); });
    });
  }
  function novos() { var p = dados().pedidos; return Object.keys(p).filter(function (k) { return p[k] === "recebido"; }).length; }
  return { entrar: entrar, sair: sair, frases: frases, gestos: gestos, amigos: amigos, novos: novos, eu: function () { return eu; }, refaz: function () { if (cena) cena.refaz(); }, vestir: function () { if (eu) eu.veste(boneco(H.s().boneco)); },
    dono: function () { return ficha(dono); }, pano: function () { return PANOS[T().bots.map(function (b) { return b.id; }).indexOf(dono) % PANOS.length]; }, esquece: function () { visita = dono = null; }, visitante: function () { return visita; }, bots: function () { return bots; } };
};
/* Limite contra spam: a mesma frase ou gesto 3 vezes em 10 segundos, ou 8 mensagens em 30 segundos, bloqueia por 30 segundos.
   Se acontecer de novo em até 10 minutos, bloqueia por 2 minutos. Devolve até quando está bloqueado, ou 0. */
Parque.spam = function (e, chave, agora) {
  if (e.ate > agora) return e.ate;
  e.l = e.l.filter(function (x) { return agora - x[0] < 30000 && x[0] <= agora; }); e.l.push([agora, chave]);
  var iguais = e.l.filter(function (x) { return x[1] === chave && agora - x[0] < 10000; }).length;
  if (iguais < 3 && e.l.length < 8) return 0;
  e.vezes = agora - e.quando < 600000 ? e.vezes + 1 : 1; e.quando = agora; e.l = [];
  return (e.ate = agora + (e.vezes > 1 ? 120000 : 30000));
};
if (typeof module !== "undefined" && module.exports) module.exports = Parque;

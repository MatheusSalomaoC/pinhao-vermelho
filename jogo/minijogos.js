/* Luta de Classes: minijogos do Capítulo 1. Todos são trabalho de militância, uma vez por dia do jogo em cada lugar.
   Os textos ficam no banco (H.C().cap1.mini); o prêmio, em motor1.js (X.mini). Cada jogo monta a própria tela com "tela" e termina com J.acabou(estrelas). */
var Minijogos = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ic = H.ic, num = H.num, X = H.X;

  function D(id) { return H.C().cap1.mini[id]; }
  function inteiro(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function mistura(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = inteiro(0, i), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function um(l) { return l[inteiro(0, l.length - 1)]; }
  function folga(seg) { var s = H.s(); return seg * (s.calmo || s.letra > 1 ? 1.6 : 1); }          /* letra grande ou menos animação: mais tempo */
  function dinheiro(v) { return "R$ " + num(v); }
  function lista(l, classe) { return el("ul", { class: "linhas " + (classe || "") }, l); }
  function linha(a, b, k) { return el("li", { class: k || "" }, [el("span", { txt: a }), el("b", { txt: b })]); }

  /* ---- Convite, dentro do painel do lugar ---- */
  function cartao(id, l) {
    var d = D(id), pode = X.podeMini(H.s(), id, l, H.tempo()), noite = H.noite();
    var b = btn(!pode ? "Feito hoje. Volte amanhã" : noite ? "Só de dia" : "Jogar", H.comOGrupo(function () { JOGOS[id](id, l); }), "", pode && !noite ? d.icone : null); if (!pode || noite) b.disabled = true;
    var c = H.cartao(d.icone, d.nome, d.regra, { acao: b }); c.classList.add("mj-cartao"); return c;
  }

  /* ---- Moldura comum: título, tempo, corpo e resultado ---- */
  function tela(id, l, seg, monta) {
    var d = D(id), fim = false, corpo = el("div", { class: "mj-corpo" }), fio = el("i"), barra = el("div", { class: "barrinha mj-tempo", hidden: !seg }, fio), recado = el("p", { class: "mj-recado", role: "status" });
    var cx = el("section", { class: "mj mj-" + id, role: "dialog", "aria-modal": "true", "aria-label": d.nome }, [el("div", { class: "cab" }, [el("h2", { txt: d.nome }), el("button", { type: "button", class: "x", "aria-label": "Sair do jogo", html: ic("fecha"), clique: H.fechar })]), el("p", { class: "nota mj-regra", txt: d.regra }), barra, corpo, recado]);
    var J = { corpo: corpo, falta: 0, total: 0, quando: null,
      vivo: function () { return !fim && cx.isConnected; },
      diz: function (txt, ruim) { recado.textContent = txt; recado.className = "mj-recado" + (ruim ? " ruim" : ""); H.som(ruim ? "errado" : "toque"); },
      relogio: function (s, f) { barra.hidden = false; J.total = J.falta = folga(s) * 1000; J.quando = f; },
      gasta: function (ms) { J.falta -= ms; },
      para: function () { J.quando = null; },
      acabou: function (nota, linhas) {
        if (fim) return; fim = true; nota = Math.max(0, Math.min(3, nota)); var ef = X.mini(H.s(), id, l, nota, H.tempo()) || {}; H.mudou();
        var g = [], dias = ef.dias ? " por " + ef.dias + " dias" : "", pc = function (v) { return "+" + Math.round(v * 100) + "%" + dias; };
        [["org", H.nomeDo(l) + " organizado", "%"], ["consc", "Consciência", ""], ["gente", "Gente nova no grupo", ""], ["alegria", "Felicidade", ""], ["mov", "Movimento secundarista", "%"], ["aprov", "Aprovação", ""], ["forca", "Força fora da eleição", "%"]].forEach(function (x) { if (ef[x[0]]) g.push(linha(x[1], "+" + H.dec(ef[x[0]]) + x[2], "ok")); });
        if (ef.producao) g.push(linha("Produção daqui", pc(ef.producao), "ok")); if (ef.recrutamento) g.push(linha("Panfletagem", pc(ef.recrutamento), "ok")); if (ef.cotizacao) g.push(linha("Cotização", pc(ef.cotizacao), "ok"));
        var est = el("div", { class: "mj-estrelas", role: "img", "aria-label": nota + " de 3 estrelas" }, [1, 2, 3].map(function (i) { return el("span", { class: i <= nota ? "s" : "", html: ic("exclusiva") }); }));
        corpo.textContent = ""; recado.textContent = ""; barra.hidden = true; cx.querySelector(".mj-regra").hidden = true; cx.querySelector(".x").hidden = true;
        corpo.appendChild(est); corpo.appendChild(el("h3", { class: "mj-fim", txt: ["Desta vez não deu", "Já é um começo", "Muito bom!", "Perfeito!"][nota] }));
        if (linhas && linhas.length) corpo.appendChild(lista(linhas)); if (g.length) corpo.appendChild(lista(g)); corpo.appendChild(el("p", { class: "lembrete", txt: d.fim }));
        var b = btn("Voltar", H.fechar, "am", "certo"); corpo.appendChild(b); cx.scrollTop = 0; b.focus({ preventScroll: true }); H.som(nota > 1 ? "melhoria" : nota ? "moeda" : "errado"); H.pinta();
      } };
    H.tela(cx); if (seg) J.relogio(seg);
    var antes = performance.now(), roda = setInterval(function () {
      if (!J.vivo()) return clearInterval(roda); var t = performance.now(), dt = Math.min(300, t - antes); antes = t; if (!J.total || !J.quando) return;
      J.falta -= dt; fio.style.width = Math.max(0, J.falta / J.total * 100) + "%"; barra.classList.toggle("fim", J.falta < J.total * 0.25); if (J.falta <= 0) { var f = J.quando; J.quando = null; f(); }
    }, 100);
    monta(J, d); return J;
  }
  function opcoes(l, f) { return el("div", { class: "mj-ops" }, l.map(function (x) { var b = el("button", { type: "button", class: "op", txt: x[0], clique: function () { f(x, b); } }); return b; })); }
  function trava(e) { e.querySelectorAll("button").forEach(function (b) { b.disabled = true; }); }

  var JOGOS = {
    /* Mercado e farmácia: achar os erros do contracheque */
    contracheque: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var c = um(d.casos), marca = {}, linhas = c.linhas.map(function (x, i) { return el("button", { type: "button", class: "mj-linha", "aria-pressed": "false", clique: function () { marca[i] = !marca[i]; this.setAttribute("aria-pressed", String(!!marca[i])); } }, [el("span", { txt: x[0] }), el("b", { txt: x[1] })]); });
        J.corpo.appendChild(el("div", { class: "mj-dois" }, [el("div", { class: "mj-papel" }, [el("h3", { txt: "Folha de ponto" }), el("small", { txt: c.quem }), el("ul", {}, c.ponto.map(function (p) { return el("li", { txt: p }); }))]), el("div", { class: "mj-papel" }, [el("h3", { txt: "Contracheque" }), el("small", { txt: "Toque no que está errado" })].concat(linhas))]));
        J.corpo.appendChild(el("details", { class: "ajuda" }, [el("summary", { txt: "O que a lei diz" })].concat(d.leis.map(function (x) { return el("p", { txt: x }); }))));
        var b = btn("Conferir", function () {
          var erros = 0, achou = 0, tem = 0;
          c.linhas.forEach(function (x, i) { var ruim = !!x[2]; if (ruim) { tem++; if (marca[i]) achou++; else erros++; } else if (marca[i]) erros++; linhas[i].disabled = true; linhas[i].classList.add(ruim ? "errada" : "certa"); if (ruim || marca[i]) linhas[i].appendChild(el("em", { txt: ruim ? x[2] : "Esta linha estava certa." })); });
          b.replaceWith(btn("Ver o resultado", function () { J.acabou(3 - erros, [linha("Erros da empresa encontrados", achou + " de " + tem)]); }, "am", "certo")); H.som(erros ? "errado" : "certo");
        }, "am", "certo"); J.corpo.appendChild(b);
      });
    },

    /* Metalúrgica e madeireira: cinco perigos no desenho da oficina */
    inspecao: function (id, l) {
      tela(id, l, 45, function (J, d) {
        var todos = Object.keys(d.perigos), ruins = mistura(todos).slice(0, 5), achou = [], placar = el("p", { class: "mj-placar", txt: "0 de 5 perigos" });
        var caixa = el("div", { class: "mj-cena", html: oficina(ruins) }); J.corpo.appendChild(placar); J.corpo.appendChild(caixa);
        function fim() { J.para(); J.acabou(achou.length === 5 ? 3 : achou.length >= 4 ? 2 : achou.length >= 2 ? 1 : 0, ruins.map(function (k) { return linha(d.perigos[k], achou.indexOf(k) >= 0 ? "achou" : "passou", achou.indexOf(k) >= 0 ? "ok" : ""); })); }
        J.quando = fim;
        function toca(g) {
          if (!J.vivo()) return; var k = g.getAttribute("data-p"); if (achou.indexOf(k) >= 0) return;
          if (ruins.indexOf(k) < 0) { J.gasta(4000); return J.diz("Aqui está tudo certo. Procure outro.", true); }
          achou.push(k); g.classList.add("achou"); placar.textContent = achou.length + " de 5 perigos"; J.diz(d.perigos[k] + "!"); if (achou.length === 5) setTimeout(fim, 700);
        }
        caixa.querySelectorAll("[data-p]").forEach(function (g) { g.addEventListener("click", function () { toca(g); }); g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toca(g); } }); });
      });
    },

    /* Rua: entregar a quem tem tempo, antes de o ônibus sair */
    panfletagem: function (id, l) {
      tela(id, l, 40, function (J, d) {
        var rua = el("div", { class: "mj-rua" }, [el("div", { class: "mj-fundo", html: RUA }), el("div", { class: "mj-onibus", html: ONIBUS })]), n = 0, placar = el("p", { class: "mj-placar", txt: "0 panfletos entregues" }), vivos = [], faltam = 300, ultimo = performance.now();
        J.corpo.appendChild(placar); J.corpo.appendChild(el("div", { class: "mj-legenda" }, [el("span", { class: "tempo", html: ic("ideia") + " com tempo" }), el("span", { class: "pressa", html: ic("raio") + " com pressa" })])); J.corpo.appendChild(rua);
        J.quando = function () { rua.classList.add("saiu"); setTimeout(function () { J.acabou(n >= 10 ? 3 : n >= 7 ? 2 : n >= 4 ? 1 : 0, [linha("Panfletos entregues", String(n))]); }, 700); };
        function nova() {
          var tempo = Math.random() < 0.6, dir = Math.random() < 0.5 ? 1 : -1, p = H.alguem(), corpo = el("div", { class: "bd anda" + (dir < 0 ? " esq" : ""), html: H.boneco(p.conf, { pose: "diagonal" }) }), sinal = el("span", { class: "mj-sinal " + (tempo ? "tempo" : "pressa"), html: ic(tempo ? "ideia" : "raio") });
          var b = el("button", { type: "button", class: "mj-gente", "aria-label": tempo ? "Pessoa com tempo" : "Pessoa com pressa", clique: function () { toca(o); } }, [corpo, sinal]);
          corpo.style.setProperty("--rit", tempo ? "1.15" : ".7"); b.style.bottom = inteiro(2, 26) + "%"; b.style.zIndex = 100 - parseInt(b.style.bottom, 10); var o = { b: b, corpo: corpo, x: dir > 0 ? -14 : 104, v: (tempo ? 11 : 21) * dir, tempo: tempo, para: 0, feito: false }; rua.appendChild(b); vivos.push(o);
        }
        function toca(o) {
          if (!J.vivo() || !J.quando || o.feito) return; o.feito = true; var s = o.b.querySelector(".mj-sinal");
          if (o.tempo) { n++; placar.textContent = n + (n === 1 ? " panfleto entregue" : " panfletos entregues"); o.para = 900; s.innerHTML = ic("panfleto"); s.className = "mj-sinal feito"; o.corpo.className = "bd parado" + (o.v < 0 ? " esq" : ""); J.diz("“" + um(d.falas) + "”"); }
          else { J.gasta(2500); s.remove(); J.diz("“" + um(d.pressa) + "”", true); }
        }
        (function anda() {
          if (!J.vivo()) return; var t = performance.now(), dt = Math.min(80, t - ultimo); ultimo = t; faltam -= dt; if (faltam <= 0 && J.quando) { if (vivos.length < 6) nova(); faltam = inteiro(650, 1200); }
          vivos = vivos.filter(function (o) { if (o.para > 0) { o.para -= dt; if (o.para <= 0) o.corpo.className = "bd anda" + (o.v < 0 ? " esq" : ""); } else o.x += o.v * dt / 1000; o.b.style.left = o.x + "%"; if (o.x < -16 || o.x > 106) { o.b.remove(); return false; } return true; });
          requestAnimationFrame(anda);
        })();
      });
    },

    /* Mesa da sede: quem responde a cada dúvida, cada pessoa uma vez só */
    assembleia: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var ps = mistura(d.pessoas).slice(0, 5).map(function (p) { return { n: p.n, sabe: p.sabe, d: p.d, ja: false }; }), ds = mistura(ps.map(function (p) { return { txt: um(p.d), p: p }; })), i = 0, certas = 0, res = [];
        (function passo() {
          if (i === 5) return J.acabou(certas === 5 ? 3 : certas >= 3 ? 2 : certas >= 1 ? 1 : 0, res);
          J.corpo.textContent = ""; var q = ds[i];
          J.corpo.appendChild(el("p", { class: "mj-fala", txt: "“" + q.txt + "”" })); if (i < 4) J.corpo.appendChild(el("details", { class: "ajuda", open: true }, [el("summary", { txt: "Quem ainda vai perguntar" })].concat(ds.slice(i + 1).map(function (x) { return el("p", { txt: x.txt }); }))));
          J.corpo.appendChild(el("div", { class: "mj-pessoas" }, ps.map(function (p) { var b = el("button", { type: "button", clique: function () { var ok = p === q.p; p.ja = true; if (ok) certas++; res.push(linha(q.txt, ok ? "✓ " + p.n : "era com " + q.p.n, ok ? "ok" : "")); J.diz(ok ? p.n + " respondeu, e todo mundo entendeu." : p.n + " enrolou um pouco. Quem sabia era " + q.p.n + ".", !ok); i++; passo(); } }, [el("b", { txt: p.n }), el("small", { txt: p.sabe })]); if (p.ja) { b.disabled = true; b.appendChild(el("em", { txt: "já falou" })); } return b; })));
        })();
      });
    },

    /* Mural da sede: manchete e pedidos do boletim */
    boletim: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var c = um(d.casos), nota = 0, folha = el("div", { class: "mj-folha" }, [el("small", { txt: H.nomeGrupo() }), el("h3", { txt: "…" }), el("p", { txt: c.caso })]); J.corpo.appendChild(folha);
        var quer = el("div", {}); J.corpo.appendChild(quer); quer.appendChild(el("h3", { class: "sec", txt: "Escolha a manchete" }));
        quer.appendChild(opcoes(mistura(c.titulos), function (x) { folha.querySelector("h3").textContent = x[0]; if (x[1]) nota++; J.diz(x[2], !x[1]); pedidos(); }));
        function pedidos() {
          quer.textContent = ""; quer.appendChild(el("h3", { class: "sec", txt: "Escolha dois pedidos" })); var n = 0, ul = el("ul"); folha.appendChild(ul);
          quer.appendChild(opcoes(mistura(c.pedidos), function (x, b) { b.disabled = true; n++; if (x[1]) nota++; ul.appendChild(el("li", { txt: x[0] })); J.diz(x[1] ? "Bom pedido: dá para cobrar." : "Esse não resolve o problema.", !x[1]); if (n === 2) { trava(quer); quer.appendChild(btn("Imprimir", function () { J.acabou(nota); }, "am", "panfleto")); } }));
        }
      });
    },

    /* Padaria: com quem conversar em um intervalo curto */
    base: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var nomes = mistura(H.gente(l)).slice(0, 6), ps = nomes.map(function (n) { var m = inteiro(1, 5) * 5; return { n: n[0], papel: n[1], m: m, c: Math.max(1, Math.round(m / 5 * (0.7 + Math.random() * 1.5))) }; }), total = 45, sim = {}, melhor = 0;
        for (var k = 0; k < 64; k++) { var a = 0, b = 0; ps.forEach(function (p, i) { if (k >> i & 1) { a += p.m; b += p.c; } }); if (a <= total && b > melhor) melhor = b; }
        var cabe = el("p", { class: "mj-placar" }), fio = el("i"), ir; J.corpo.appendChild(cabe); J.corpo.appendChild(el("div", { class: "barrinha" }, fio));
        function soma(q) { return ps.reduce(function (n, p, i) { return n + (sim[i] ? p[q] : 0); }, 0); }
        function mostra() { cabe.textContent = soma("m") + " de " + total + " minutos. A conversa chega a " + soma("c") + " colegas"; fio.style.width = Math.min(100, soma("m") / total * 100) + "%"; }
        J.corpo.appendChild(el("div", { class: "mj-pessoas" }, ps.map(function (p, i) { return el("button", { type: "button", "aria-pressed": "false", clique: function () { if (!sim[i] && soma("m") + p.m > total) return J.diz("Não cabe no intervalo.", true); sim[i] = !sim[i]; this.setAttribute("aria-pressed", String(!!sim[i])); mostra(); H.som("toque"); } }, [el("b", { txt: p.n }), el("small", { txt: p.papel }), el("em", { txt: p.m + " min, " + (p.c === 1 ? d.leva.replace("{n} colegas", "1 colega") : d.leva.replace("{n}", p.c)) })]); })));
        ir = btn("Começar as conversas", function () { var c = soma("c"), r = c / melhor; J.acabou(r >= 0.999 ? 3 : r >= 0.85 ? 2 : r >= 0.6 ? 1 : 0, [linha("Colegas alcançados", c + ""), linha("O máximo possível", melhor + "")]); }, "am", "gente"); J.corpo.appendChild(ir); mostra();
      });
    },

    /* Contas da sede: separar os papéis e fechar o caixa */
    contas: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var de = function (t, n) { return mistura(d.papeis.filter(function (p) { return p[1] === t; })).slice(0, n).map(function (p) { return { n: p[0], t: t, v: inteiro(p[2] / 10, p[3] / 10) * 10 }; }); };
        var ent = de("e", 3), sai = de("s", 3), ps = mistura(ent.concat(sai, [{ n: um(d.sem), t: "x", v: inteiro(3, 12) * 10 }])), i = 0, erros = 0, T = { e: "Entrada", s: "Saída", x: "Sem comprovante" };
        var saldo = function () { var f = function (l) { return l.reduce(function (n, p) { return n + p.v; }, 0); }; return f(ent) - f(sai); };
        if (saldo() < 30) ent[0].v += 30 - saldo();
        (function passo() {
          J.corpo.textContent = ""; if (i === ps.length) return fecha(); var p = ps[i++];
          J.corpo.appendChild(el("p", { class: "mj-placar", txt: "Papel " + i + " de " + ps.length })); J.corpo.appendChild(el("div", { class: "mj-papel solto" }, [el("h3", { txt: p.n }), el("strong", { txt: dinheiro(p.v) })]));
          J.corpo.appendChild(el("div", { class: "mj-tres" }, ["e", "s", "x"].map(function (t) { return btn(T[t], function () { var ok = t === p.t; if (!ok) erros++; J.diz(ok ? "Certo: " + T[p.t].toLowerCase() + "." : "Era: " + T[p.t].toLowerCase() + ".", !ok); passo(); }, t === "e" ? "" : "cl"); })));
        })();
        function fecha() {
          var v = saldo(), ops = mistura([v, v + inteiro(2, 6) * 10, Math.abs(v - inteiro(2, 6) * 10) + (v === 20 ? 10 : 0), v + inteiro(8, 14) * 10].filter(function (x, k, a) { return a.indexOf(x) === k; }));
          J.corpo.appendChild(lista(ent.map(function (p) { return linha(p.n, "+" + dinheiro(p.v), "ok"); }).concat(sai.map(function (p) { return linha(p.n, "−" + dinheiro(p.v)); })))); J.corpo.appendChild(el("h3", { class: "sec", txt: "Quanto sobrou no caixa?" }));
          J.corpo.appendChild(opcoes(ops.map(function (x) { return [dinheiro(x), x === v]; }), function (x) { J.acabou(x[1] ? (erros === 0 ? 3 : erros < 3 ? 2 : 1) : erros < 2 ? 1 : 0, [linha("Papéis no lugar certo", (ps.length - erros) + " de " + ps.length), linha("Sobrou no caixa", dinheiro(v), x[1] ? "ok" : "")]); }));
        }
      });
    },

    /* Escola: a ordem dos pedidos */
    pauta: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var certa = um(d.casos), ps = mistura(certa), ordem = [], bs = ps.map(function (p) { return el("button", { type: "button", class: "mj-linha", clique: function () { var k = ordem.indexOf(p); if (k >= 0) ordem.splice(k, 1); else ordem.push(p); H.som("toque"); mostra(); } }, [el("i", { txt: "" }), el("span", { txt: p[0] }), el("b", { class: p[2] ? "risco" : "", txt: p[2] ? "risco" : p[1] + " salas" })]); });
        J.corpo.appendChild(el("div", { class: "mj-papel" }, bs)); var b = btn("Fechar a pauta", function () { var n = ordem.filter(function (p, i) { return p === certa[i]; }).length; J.acabou(n === 5 ? 3 : n >= 3 ? 2 : n >= 1 ? 1 : 0, certa.map(function (p, i) { return linha((i + 1) + ". " + p[0], ordem[i] === p ? "✓" : "", ordem[i] === p ? "ok" : ""); })); }, "am", "pauta"); J.corpo.appendChild(b);
        function mostra() { ps.forEach(function (p, i) { var k = ordem.indexOf(p); bs[i].firstChild.textContent = k < 0 ? "" : k + 1; bs[i].setAttribute("aria-pressed", String(k >= 0)); }); b.disabled = ordem.length < 5; } mostra();
      });
    },

    /* Universidade: dar nome ao que se vê */
    estudo: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var qs = mistura(d.ideias).slice(0, 6), i = 0, certas = 0, res = [];
        (function passo() {
          if (i === 6) return J.acabou(certas === 6 ? 3 : certas >= 4 ? 2 : certas >= 2 ? 1 : 0, res);
          var q = qs[i++]; J.corpo.textContent = ""; J.corpo.appendChild(el("p", { class: "mj-placar", txt: "Cena " + i + " de 6" })); J.corpo.appendChild(el("p", { class: "mj-fala", txt: q[0] }));
          J.corpo.appendChild(opcoes(mistura([q[1]].concat(mistura(d.ideias.map(function (x) { return x[1]; }).filter(function (x) { return x !== q[1]; })).slice(0, 2))).map(function (x) { return [x, x === q[1]]; }), function (x) { if (x[1]) certas++; res.push(linha(q[1], x[1] ? "✓" : "não foi desta vez", x[1] ? "ok" : "")); J.diz(x[1] ? "Isso: " + q[1].toLowerCase() + "." : "Era " + q[1].toLowerCase() + ".", !x[1]); passo(); }));
        })();
      });
    },

    /* Prefeitura: responder antes de cortarem o microfone */
    audiencia: function (id, l) {
      tela(id, l, 14, function (J, d) {
        var qs = mistura(d.falas).slice(0, 5), i = 0, certas = 0, res = [];
        (function passo() {
          if (i === 5) { J.para(); return J.acabou(certas === 5 ? 3 : certas >= 3 ? 2 : certas >= 1 ? 1 : 0, res); }
          var q = qs[i++]; J.corpo.textContent = ""; J.corpo.appendChild(el("p", { class: "mj-placar", txt: "Fala " + i + " de 5" })); J.corpo.appendChild(el("p", { class: "mj-fala", txt: q[0] }));
          function foi(ok, txt) { if (ok) certas++; res.push(linha(q[0], ok ? "✓" : "faltou argumento", ok ? "ok" : "")); J.diz(txt, !ok); passo(); }
          J.corpo.appendChild(opcoes(mistura([[q[1], 1], [q[2], 0], [q[3], 0]]), function (x) { foi(!!x[1], x[1] ? "O plenário aplaudiu!" : "Ele respondeu fácil. Melhor era: " + q[1]); }));
          J.relogio(14, function () { foi(false, "Cortaram o microfone."); });
        })();
      });
    },

    /* Escritórios: olhar a prova antes de repassar */
    boato: function (id, l) {
      tela(id, l, 45, function (J, d) {
        var cs = mistura(d.cartas).slice(0, 8), i = 0, certas = 0, res = []; J.quando = fim;
        function fim() { J.para(); J.acabou(certas === 8 ? 3 : certas >= 6 ? 2 : certas >= 4 ? 1 : 0, [linha("Mensagens bem avaliadas", certas + " de 8")].concat(res)); }
        (function passo() {
          if (i === 8) return fim(); var c = cs[i++]; J.corpo.textContent = ""; J.corpo.appendChild(el("p", { class: "mj-placar", txt: "Mensagem " + i + " de 8" }));
          J.corpo.appendChild(el("div", { class: "mj-papel solto" }, [el("h3", { txt: c[0] }), el("p", {}, [el("b", { txt: "Prova: " }), c[1]])]));
          function diz(v) { return function () { var ok = v === c[2]; if (ok) certas++; else res.push(linha(c[0], c[2] ? "era fato" : "era boato")); J.diz(ok ? "Isso mesmo." : c[2] ? "Era fato: dava para conferir." : "Era boato: ninguém assina embaixo.", !ok); passo(); }; }
          J.corpo.appendChild(el("div", { class: "dois" }, [btn("Boato", diz(0), "cl", "fecha"), btn("Fato", diz(1), "", "certo")]));
        })();
      });
    },

    /* Fazenda: o menor caminho entre as casas */
    visitas: function (id, l) {
      tela(id, l, 0, function (J, d) {
        var emPe = innerWidth < innerHeight, W = emPe ? 420 : 640, A = emPe ? 520 : 400, casa = [W / 2, A / 2 - 15], ps = [], tenta = 0, rota = [], NSV = "http://www.w3.org/2000/svg";
        while (ps.length < 6 && tenta++ < 900) { var p = [inteiro(60, W - 60), inteiro(50, A - 118)]; if ([casa].concat(ps).every(function (q) { return Math.hypot(p[0] - q[0], p[1] - q[1]) > 105 - tenta / 15; })) ps.push(p); }
        function anda(r, volta) { var a = casa, n = 0; r.forEach(function (i) { n += Math.hypot(ps[i][0] - a[0], ps[i][1] - a[1]); a = ps[i]; }); return n + (volta ? Math.hypot(casa[0] - a[0], casa[1] - a[1]) : 0); }
        var menor = 1e9, boa = null; (function tudo(r, resto) { if (!resto.length) { var n = anda(r, true); if (n < menor) { menor = n; boa = r; } return; } resto.forEach(function (x, i) { tudo(r.concat(x), resto.filter(function (_, j) { return j !== i; })); }); })([], [0, 1, 2, 3, 4, 5]);
        var km = function (v) { return H.dec(Math.round(v / 10) / 10) + " km"; }, placar = el("p", { class: "mj-placar" }), caixa = el("div", { class: "mj-cena", html: campo(ps, casa, d.casas, W, A) }), svg = caixa.querySelector("svg"), fio = svg.querySelector(".rota"); J.corpo.appendChild(placar); J.corpo.appendChild(caixa);
        var ir = btn("Fazer este roteiro", function () { var n = anda(rota, true), r = n / menor; J.acabou(r <= 1.005 ? 3 : r <= 1.12 ? 2 : r <= 1.35 ? 1 : 0, [linha("O seu caminho", km(n)), linha("O menor caminho", km(menor))].concat(r > 1.005 ? [linha("Uma ordem melhor", boa.map(function (i) { return d.casas[i]; }).join(", "))] : [])); }, "am", "mapa"), limpa = btn("Começar de novo", function () { rota = []; mostra(); }, "cl", "volta"); J.corpo.appendChild(el("div", { class: "dois" }, [limpa, ir]));
        svg.querySelectorAll("[data-c]").forEach(function (g) { function toca() { var i = +g.getAttribute("data-c"), k = rota.indexOf(i); if (k >= 0) rota = rota.slice(0, k); else rota.push(i); H.som("toque"); mostra(); } g.addEventListener("click", toca); g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toca(); } }); });
        function mostra() {
          var cheia = rota.length === 6, pts = [casa].concat(rota.map(function (i) { return ps[i]; }), cheia ? [casa] : []); fio.setAttribute("points", pts.map(function (p) { return p.join(","); }).join(" ")); ir.disabled = !cheia; limpa.disabled = !rota.length;
          placar.textContent = rota.length + " de 6 casas. Caminho: " + km(anda(rota, cheia)); svg.querySelectorAll("[data-c]").forEach(function (g) { var k = rota.indexOf(+g.getAttribute("data-c")); g.classList.toggle("ja", k >= 0); g.querySelector(".ord").textContent = k >= 0 ? k + 1 : ""; });
        } mostra();
      });
    }
  };

  /* ---- Desenhos ---- */
  var K = 'stroke="#1b0a25" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
  var ONIBUS = '<svg viewBox="0 0 300 150" aria-hidden="true"><rect x="6" y="14" width="288" height="104" rx="16" fill="#b3162f" ' + K + '/><path d="M6 78h288" stroke="#f5c400" stroke-width="9"/><g fill="#bfe3f2" ' + K + '><rect x="24" y="30" width="46" height="36" rx="5"/><rect x="82" y="30" width="46" height="36" rx="5"/><rect x="140" y="30" width="46" height="36" rx="5"/><rect x="244" y="28" width="38" height="46" rx="5"/></g><rect x="198" y="28" width="34" height="86" rx="4" fill="#fff3bd" ' + K + '/><g fill="#2a2430" ' + K + '><circle cx="66" cy="120" r="21"/><circle cx="244" cy="120" r="21"/></g><g fill="#d9d3c4"><circle cx="66" cy="120" r="8"/><circle cx="244" cy="120" r="8"/></g></svg>';
  var RUA = (function () {
    var cor = ["#8a3fa8", "#b3162f", "#2d6cae", "#d98a1f", "#1a8d4f", "#7a4a9c"], h = "", x = -10;
    [96, 120, 84, 132, 104, 118, 92, 126, 100].forEach(function (a, i) { var l = 74 + (i * 37) % 30, j = ""; for (var y = 160 - a + 14; y < 130; y += 26) for (var k = 0; k < 2; k++) j += '<rect x="' + (x + 14 + k * (l - 44)) + '" y="' + y + '" width="16" height="15" fill="' + ((i + k + y) % 3 ? "#bfe3f2" : "#ffe98a") + '" stroke="#1b0a25" stroke-width="2.500"/>'; h += '<rect x="' + x + '" y="' + (160 - a) + '" width="' + l + '" height="' + a + '" fill="' + cor[i % 6] + '" ' + K + "/>" + j; x += l; });
    return '<svg viewBox="0 0 700 380" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><rect width="700" height="380" fill="#ffd98a"/>' + h + '<path d="M-5 158h710v74H-5z" fill="#4a4650" ' + K + '/><path d="M0 196h700" stroke="#f5c400" stroke-width="5" stroke-dasharray="34 26"/><path d="M-5 230h710v160H-5z" fill="#d9c9b4" ' + K + '/><path d="M0 246h700" stroke="#1b0a25" stroke-width="3"/><path d="M60 246l-40 140M190 246l-24 140M330 246l-6 140M470 246l14 140M610 246l34 140M0 306h700" stroke="#bfae98" stroke-width="3"/></svg>';
  })();
  function campo(ps, casa, nomes, W, A) {
    function c(x, y, telhado) { return '<path d="M' + (x - 20) + " " + (y - 6) + "h40v26h-40z" + '" fill="#fff3e0" ' + K + '/><path d="M' + (x - 27) + " " + (y - 6) + "L" + x + " " + (y - 30) + "L" + (x + 27) + " " + (y - 6) + 'z" fill="' + telhado + '" ' + K + '/><path d="M' + (x - 5) + " " + (y + 20) + 'v-14h10v14" fill="#6b3f25" ' + K + "/>"; }
    var mato = ""; for (var i = 0; i < 28; i++) { var x = (i * 149) % (W - 20) + 10, y = (i * 83) % (A - 100) + 12; mato += '<path d="M' + x + " " + y + 'q-4-9-8-10m8 10q0-11 1-14m-1 14q5-8 9-9" fill="none" stroke="#2c6b34" stroke-width="3" stroke-linecap="round"/>'; }
    return '<svg viewBox="0 0 ' + W + " " + A + '" role="group" aria-label="Mapa do campo"><rect width="' + W + '" height="' + A + '" fill="#5fae4f"/><path d="M-10 ' + (A - 52) + "c80-34 150 26 230 6s150-30 220 0 160 18 240-4V" + (A + 10) + 'H-10z" fill="#3f8fc4" stroke="#1b0a25" stroke-width="4"/>' + mato + '<polyline class="rota" fill="none" stroke="#fff3bd" stroke-width="9" stroke-dasharray="3 14" stroke-linecap="round" stroke-linejoin="round"/>' + c(casa[0], casa[1], "#f5c400") + '<text x="' + casa[0] + '" y="' + (casa[1] + 40) + '">Fazenda</text>' +
      ps.map(function (p, i) { return '<g data-c="' + i + '" role="button" tabindex="0" aria-label="' + nomes[i] + '"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="46" fill="transparent"/>' + c(p[0], p[1], "#b3162f") + '<text x="' + p[0] + '" y="' + (p[1] + 40) + '">' + nomes[i] + '</text><circle class="bola" cx="' + (p[0] + 24) + '" cy="' + (p[1] - 26) + '" r="15"/><text class="ord" x="' + (p[0] + 24) + '" y="' + (p[1] - 19) + '"></text></g>'; }).join("") + "</svg>";
  }
  /* cada peça tem o desenho certo e o perigoso */
  function oficina(ruins) {
    function p(id, nome, x, y, l, a, bom, ruim) { return '<g data-p="' + id + '" role="button" tabindex="0" aria-label="' + nome + '">' + (ruins.indexOf(id) >= 0 ? ruim : bom) + '<rect class="area" x="' + x + '" y="' + y + '" width="' + l + '" height="' + a + '" rx="14"/></g>'; }
    var caixa = function (x, y, l, a) { return '<rect x="' + x + '" y="' + y + '" width="' + l + '" height="' + a + '" fill="#c98f4e" ' + K + '/><path d="M' + (x + l * 0.42) + " " + y + "v" + a + '" stroke="#f0d9a8" stroke-width="7"/>'; };
    var ext = '<rect x="236" y="196" width="26" height="54" rx="9" fill="#d61f2c" ' + K + '/><path d="M243 196v-10h12v10M255 188q16 2 14 24" fill="none" ' + K + '/><rect x="241" y="212" width="16" height="14" fill="#fff"/>';
    var mesa = '<path d="M20 246h180v16H20zM34 262v64M186 262v64" fill="#8a5a33" ' + K + "/>", maq = '<rect x="318" y="214" width="156" height="104" rx="8" fill="#4f7d8c" ' + K + '/><rect x="334" y="262" width="52" height="34" rx="4" fill="#bfe3f2" ' + K + '/><circle cx="430" cy="278" r="9" fill="#d61f2c" ' + K + '/><path d="M306 214h180" ' + K + "/>";
    return '<svg viewBox="0 0 640 400" role="group" aria-label="Oficina"><rect width="640" height="260" fill="#e8dcc0"/><path d="M0 60h640M0 120h640M0 180h640" stroke="#d8c9a4" stroke-width="3"/><path d="M0 256h640v144H0z" fill="#9a8f86" stroke="#1b0a25" stroke-width="4"/><path d="M0 330h640M160 256l-60 144M330 256v144M500 256l60 144" stroke="#877c74" stroke-width="3"/>' + mesa + maq +
      p("lampada", "Lâmpada", 356, 0, 84, 92, '<path d="M398 0v28" ' + K + '/><path d="M364 52q34-46 68 0z" fill="#27334d" ' + K + '/><path d="M372 56l-40 120h132l-40-120z" fill="#ffe98a" opacity=".55"/><circle cx="398" cy="58" r="13" fill="#ffe14d" ' + K + "/>", '<path d="M398 0v28" ' + K + '/><path d="M364 52q34-46 68 0z" fill="#27334d" ' + K + '/><circle cx="398" cy="58" r="13" fill="#6b6f7a" ' + K + '/><path d="M392 54l5 6-4 6" fill="none" stroke="#1b0a25" stroke-width="2.500"/>') +
      p("serra", "Máquina de corte", 340, 120, 112, 96, '<path d="M352 214a44 44 0 0 1 88 0z" fill="#d9dde2" ' + K + '/><path d="M344 214q0-62 52-62t52 62z" fill="#f5c400" ' + K + '/><path d="M366 190h60" stroke="#1b0a25" stroke-width="5" stroke-dasharray="10 8"/>', '<path d="M352 214l6-12-10-4 12-8-7-10 14-2-2-13 13 4 4-12 10 9 9-10 5 12 13-4-1 13 14 3-8 10 11 9-11 4 5 12z" fill="#d9dde2" ' + K + '/><circle cx="396" cy="204" r="6" fill="#1b0a25"/>') +
      p("oculos", "Suporte dos óculos de proteção", 40, 92, 120, 70, '<rect x="46" y="98" width="108" height="56" rx="8" fill="#2d6cae" ' + K + '/><path d="M62 128a16 13 0 0 1 32 0zM106 128a16 13 0 0 1 32 0zM94 122h12" fill="#e9f7fb" ' + K + "/>", '<rect x="46" y="98" width="108" height="56" rx="8" fill="#2d6cae" ' + K + '/><path d="M78 118q22-14 44 0" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="6 7"/><path d="M80 140h40" stroke="#fff" stroke-width="4"/>') +
      p("fio", "Tomada", 160, 100, 66, 122, '<rect x="178" y="106" width="30" height="36" rx="5" fill="#fff" ' + K + '/><path d="M193 142v62q0 26-24 30" fill="none" stroke="#1b0a25" stroke-width="7" stroke-linecap="round"/>', '<rect x="178" y="106" width="30" height="36" rx="5" fill="#fff" ' + K + '/><path d="M193 142v20q0 14-10 22" fill="none" stroke="#1b0a25" stroke-width="7" stroke-linecap="round"/><path d="M183 184l-12 4M183 184l-6 13M183 184l3 14" stroke="#d98a1f" stroke-width="4" stroke-linecap="round"/><path d="M206 176l-9 13h9l-7 14" fill="none" stroke="#f5c400" stroke-width="5" stroke-linejoin="round"/>') +
      p("extintor", "Extintor", 226, 166, 76, 112, ext + '<path d="M236 160h30l-4 18h-22z" fill="#d61f2c" ' + K + "/>", '<path d="M236 160h30l-4 18h-22z" fill="#d61f2c" ' + K + "/>" + ext + caixa(226, 212, 62, 54) + caixa(238, 176, 44, 38)) +
      p("porta", "Saída", 500, 86, 124, 178, '<rect x="514" y="110" width="98" height="150" fill="#1a8d4f" ' + K + '/><circle cx="598" cy="188" r="5" fill="#f5c400" ' + K + '/><rect x="522" y="86" width="82" height="22" rx="4" fill="#0c5b30" ' + K + '/><path d="M540 97h40m-10-6l12 6-12 6" fill="none" stroke="#fff" stroke-width="4"/>', '<rect x="514" y="110" width="98" height="150" fill="#1a8d4f" ' + K + '/><rect x="522" y="86" width="82" height="22" rx="4" fill="#0c5b30" ' + K + '/><path d="M540 97h40m-10-6l12 6-12 6" fill="none" stroke="#fff" stroke-width="4"/><path d="M510 176l54 22 52-22" fill="none" stroke="#c9ced6" stroke-width="9" stroke-dasharray="12 5" stroke-linecap="round"/><rect x="550" y="192" width="30" height="26" rx="4" fill="#f5c400" ' + K + '/><path d="M556 192v-8a9 9 0 0 1 18 0v8" fill="none" ' + K + "/>") +
      p("oleo", "Chão, perto da máquina", 220, 306, 150, 80, '<path d="M250 346h84" stroke="#f5c400" stroke-width="8" stroke-dasharray="18 10"/>', '<path d="M232 350q4-26 44-24 24-18 50 0 34 2 32 22-4 24-44 20-30 14-52 0-32 2-30-18z" fill="#2a2430" ' + K + '/><path d="M258 342q14-8 30-6" fill="none" stroke="#8d86a0" stroke-width="5" stroke-linecap="round"/>') +
      p("pilha", "Pilha de caixas", 490, 256, 136, 136, caixa(500, 336, 60, 50) + caixa(562, 336, 58, 50) + caixa(530, 288, 60, 48), caixa(520, 338, 74, 48) + '<g transform="rotate(-9 555 312)">' + caixa(526, 290, 66, 46) + '</g><g transform="rotate(-20 530 268)">' + caixa(504, 246, 58, 44) + "</g>") + "</svg>";
  }

  return { cartao: cartao, abrir: function (id, l) { JOGOS[id](id, l); }, nomes: Object.keys(JOGOS) };
};

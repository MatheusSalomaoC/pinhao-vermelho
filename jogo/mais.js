/* Luta de Classes: tela inicial, criação do boneco e guarda-roupa, abertura com mapas, cartas e álbum.
   Recebe de telas.js as ferramentas de que precisa (H). O desenho do boneco está em boneco.js. */
var Mais = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ic = Desenhos.icone, ARTE = "arte/";
  var ORDEM = ["comum", "rara", "epica", "lendaria", "mitica"];
  var QUEM = { "salomao": "salomao", "marx": "marx", "engels": "engels", "bakunin": "bakunin" };   /* cartas que já têm desenho */
  function img(n, classe) { var i = el("img", { src: ARTE + n + H.v(), alt: "", class: classe, draggable: "false" }); i.onerror = function () { i.remove(); }; return i; }

  /* ---- Cartas: o nome fica na faixa grande; a raridade, na plaquinha do alto (caixas em arte/cartas.json, em % da carta) ---- */
  var TIPO = { pessoa: "gente", livro: "livro", evento: "raio", movimento: "exclusiva", estrutura: "casa" };
  /* tamanho da letra em % da largura da carta: escolhe entre uma e duas linhas, o que ficar maior */
  function placa(txt, cx, classe) {
    var n = txt.length, maior = Math.max.apply(null, txt.split(" ").map(function (p) { return p.length; })), alto = cx.h * 1.444, um = Math.min(cx.w / (n * 0.5), alto / 1.15), dois = txt.indexOf(" ") > 0 ? Math.min(cx.w / (Math.max(maior, n * 0.6) * 0.5), alto / 2.2) : 0;
    return el("span", { class: classe, css: "left:" + cx.x + "%;top:" + cx.y + "%;width:" + cx.w + "%;height:" + cx.h + "%;color:" + (cx.cor || "#fff") + ";font-size:" + Math.max(um, dois).toFixed(2) + "cqw" + (um >= dois ? ";white-space:nowrap" : "") }, el("span", { txt: txt }));
  }
  function carta(raridade, dentro, nome) {
    var cx = H.cartas()[raridade] || { nome: { x: 14, y: 84, w: 72, h: 9 }, raridade: { x: 34, y: 3.5, w: 32, h: 4 } };
    var j = el("div", { class: "jan", css: "-webkit-mask-image:url(" + ARTE + "carta-" + raridade + "-janela" + H.v() + ");mask-image:url(" + ARTE + "carta-" + raridade + "-janela" + H.v() + ")" }, dentro);
    return el("div", { class: "carta r-" + raridade }, [img("carta-" + raridade + "-fundo", "cf"), j, img("carta-" + raridade + "-moldura", "cm"), nome ? placa(nome, cx.nome, "c-nome") : null, placa(H.C().album.raridades[raridade], cx.raridade, "c-rar")]);
  }
  function figura(c, tem) {
    if (tem) return carta(c.r, QUEM[c.id] ? Ator.criar(QUEM[c.id]) : el("span", { class: "oculta", html: ic(TIPO[c.t] || "certo") }), c.n);
    return el("div", { class: "carta fechada" }, img("carta-fechada", "cf"));
  }
  /* Surpresa total: a carta que falta não mostra nome, figura nem a forma de ganhar. */
  function album() {
    var A = H.C().album, s = H.s();
    H.abrirPainel("Álbum", function (c) {
      var n = A.cartas.filter(function (x) { return s.album[x.id]; }).length;
      c.appendChild(el("p", { class: "grande", txt: n + " de " + A.cartas.length + " cartas" }));
      c.appendChild(el("p", { class: "nota", txt: A.nota }));
      ORDEM.forEach(function (r) {
        var l = A.cartas.filter(function (x) { return x.r === r; }), tenho = l.filter(function (x) { return s.album[x.id]; });
        c.appendChild(el("h3", { class: "sec", txt: A.raridades[r] + " · " + tenho.length + " de " + l.length }));
        c.appendChild(el("div", { class: "album" }, tenho.concat(l.filter(function (x) { return !s.album[x.id]; })).map(function (x) {
          var t = !!s.album[x.id];
          return el("button", { type: "button", "aria-label": t ? x.n + ", " + A.raridades[r] : "Carta surpresa, " + A.raridades[r], clique: function () { if (t) ver(x); else H.aviso("Carta surpresa!", "cadeado"); } }, figura(x, t));
        })));
      });
    });
  }
  function ver(x) {
    H.abrirPainel(x.n, function (c) {
      c.appendChild(el("div", { class: "grandona" }, figura(x, true)));
      c.appendChild(btn("Voltar ao álbum", album, "cl"));
    });
  }
  /* A festa cresce com a raridade: comum tem um estalo e uma luzinha; mítica tem tela tremendo e fogos.
     Nada pisca rápido: cada estouro acende e apaga devagar. */
  var FESTA = { comum: { espera: 0, brilhos: 0, fogos: 0 }, rara: { espera: 250, brilhos: 6, fogos: 0 }, epica: { espera: 500, brilhos: 12, fogos: 0 }, lendaria: { espera: 1000, brilhos: 16, fogos: 4 }, mitica: { espera: 1500, brilhos: 22, fogos: 16 } };
  function fogos(onde, n) {
    var i = 0; (function solta() {
      if (!onde.isConnected || i++ >= n) return;
      var e = el("span", { class: "fogo", css: "left:" + (8 + Math.random() * 84) + "%;top:" + (8 + Math.random() * 58) + "%;--t:" + (150 + Math.random() * 170) + "px;filter:hue-rotate(" + Math.floor(Math.random() * 360) + "deg)" }, img("premio-fogo-" + (1 + i % 3), ""));
      onde.appendChild(e); setTimeout(function () { e.remove(); }, 1700); setTimeout(solta, 430);
    })();
  }
  function ganhar(id, depois) {
    var x = H.C().album.cartas.filter(function (c) { return c.id === id; })[0], f = FESTA[x.r], calmo = !!H.s().calmo;
    var b = btn("Guardar no álbum", depois, "am", "certo"), lugar = el("div", { class: "vez" }, figura(x, false)), t = el("h2", { txt: "Carta nova!" });
    var cx = el("section", { class: "premio p-" + x.r, role: "dialog", "aria-modal": "true", "aria-label": "Carta nova: " + x.n + ", " + H.C().album.raridades[x.r] }, [el("div", { class: "raios", "aria-hidden": "true" }, img("premio-raios", "")), t, lugar, b]);
    H.tela(cx);
    function abre() {
      if (!cx.isConnected) return;
      cx.classList.add("aberta"); lugar.textContent = ""; lugar.appendChild(figura(x, true)); b.focus({ preventScroll: true }); Som.premio(x.r);
      if (calmo) return;
      for (var i = 0; i < f.brilhos; i++) lugar.appendChild(el("span", { class: "brilho", css: "left:" + (Math.random() * 116 - 8) + "%;top:" + (Math.random() * 112 - 6) + "%;--t:" + (16 + Math.random() * 30) + "px;animation-delay:" + (Math.random() * 2.4).toFixed(2) + "s" }, img("premio-brilho", "")));
      if (f.fogos) fogos(cx, f.fogos);
      if (x.r === "mitica" || x.r === "lendaria") { var j = document.getElementById("jogo"); j.classList.add("treme-" + x.r); setTimeout(function () { j.classList.remove("treme-" + x.r); }, 1500); }
    }
    if (calmo || !f.espera) abre(); else { cx.classList.add("suspense"); setTimeout(abre, f.espera); }
  }

  /* ---- Tela inicial: a arte aparece inteira em qualquer janela; atrás, o mesmo céu desfocado ---- */
  function capa(temPartida, jogar, partidas) {
    var go = btn(temPartida ? "Continuar" : "Jogar", jogar, "am", "certo"), l = H.sufixo();
    var arte = img("capa" + l, "arte"); arte.alt = "Luta de Classes"; arte.onerror = function () { arte.replaceWith(el("h1", { txt: "Luta de Classes" })); };
    var fundo = img("capa" + l + "-fundo", "atras"); fundo.onerror = function () { fundo.onerror = null; fundo.src = arte.src; fundo.classList.add("borrada"); };
    H.tela(el("section", { class: "inicio-tela", role: "dialog", "aria-modal": "true", "aria-label": "Luta de Classes" }, [fundo,
      el("div", { class: "quadro" }, [arte, el("div", { class: "botoes" }, [go, btn("Partidas salvas", partidas, "cl", "album")])])]));
    go.focus({ preventScroll: true });
  }

  /* ---- Criar o próprio boneco, e o guarda-roupa ---- */
  function boneco(conf, opcoes) { return window.Boneco ? Boneco.svg(conf || Boneco.PADRAO, opcoes) : ""; }
  function copia(x) { return JSON.parse(JSON.stringify(x)); }
  function junta(conf, muda) { var c = copia(conf); Object.keys(muda).forEach(function (k) { if (k === "acessorios" || k === "acessoriosCor") { c[k] = c[k] || {}; Object.keys(muda[k]).forEach(function (l) { c[k][l] = muda[k][l]; }); } else c[k] = muda[k]; }); return c; }
  var ABA = { pele: "Pele", olhos: "Olhos", barba: "Barba", calca: "Calça" };   /* nomes curtos: todas as abas cabem em duas linhas no celular */
  var MEDIDAS = [["peso", "Peso"], ["musculos", "Músculos"], ["altura", "Altura"]];
  /* sem "voltar" é a criação, no começo da partida; com ele é o guarda-roupa, que só troca o que não é definitivo */
  function criar(depois, voltar) {
    if (!window.Boneco) return depois();
    var s = H.s(), novo = !voltar, conf = copia((s.boneco && (Boneco.migrar ? Boneco.migrar(s.boneco) : s.boneco)) || Boneco.PADRAO), cat = 0, peca = "", viu = { 0: 1 };
    var CATS = (novo ? [{ id: "corpo", nome: "Corpo" }] : []).concat(Boneco.CATEGORIAS.filter(function (c) { return novo || !c.fixo; }));
    var tela = el("section", { class: "criador", role: "dialog", "aria-modal": "true", "aria-label": novo ? "Crie o seu boneco" : "Guarda-roupa" });
    var vitrine = el("div", { class: "vitrine-b" }), abas = el("div", { class: "abas-b", role: "tablist" }), opc = el("div", { class: "opcoes-b" });
    function mostra() { vitrine.innerHTML = boneco(conf, CATS[cat].foco === "rosto" ? { busto: true } : {}); }   /* nas abas do rosto, chega mais perto */
    function cores(lista, atual, nome, f) { return el("div", { class: "paleta" }, lista.map(function (k, i) { return el("button", { type: "button", "aria-pressed": String(atual === k), "aria-label": nome + ": cor " + (i + 1), css: "background:" + k, clique: function () { f(k); desenha(); } }); })); }
    function so_olhos(um) { return boneco(um, { foco: "rosto" }).replace(/viewBox="(\S+) (\S+) (\S+) (\S+)"/, function (_, x, y, w, h) { return 'viewBox="' + [+x + w * 0.2, +y + h * 0.3, w * 0.6, h * 0.36].join(" ") + '" preserveAspectRatio="xMidYMid slice"'; }); }   /* chega bem perto dos olhos */
    /* leve: marca a escolhida e atualiza só a vitrine, sem redesenhar dezenas de miniaturas; "tudo" quando a escolha muda as outras */
    function opcao(C, it, um, usa, f, tudo) { return el("button", { type: "button", "aria-pressed": String(usa), "aria-label": it.nome, clique: function () { f(); if (tudo) return desenha(); mostra(); var eu = this; opc.querySelectorAll(".itens-b button").forEach(function (b) { b.setAttribute("aria-pressed", String(b === eu)); }); } }, el("span", { class: "mini-b", html: it.olhos ? so_olhos(um) : boneco(um, { foco: it.foco || C.foco || "corpo" }) })); }
    function grade(l) { var n = l.length; return el("div", { class: "itens-b " + (n <= 4 ? "g2" : n <= 9 ? "g3" : "g4") }, l); }
    function genero() { return grade(["feminino", "masculino"].map(function (g) { return opcao({ foco: "corpo" }, { nome: g }, junta(conf, { genero: g }), conf.genero === g, function () { conf.genero = g; }, true); })); }
    function corpo() {
      opc.appendChild(genero());
      opc.appendChild(el("div", { class: "medidas" }, MEDIDAS.map(function (m) {
        var i = el("input", { type: "range", min: 0, max: 100, value: Math.round((conf[m[0]] == null ? 0.5 : conf[m[0]]) * 100), "aria-label": m[1] }); i.addEventListener("input", function () { conf[m[0]] = i.value / 100; mostra(); }); i.addEventListener("change", desenha);
        return el("label", {}, [el("span", { txt: m[1] }), i]);
      })));
    }
    function acessorios(C) {
      var usa = conf.acessorios = conf.acessorios || {}, cor = conf.acessoriosCor = conf.acessoriosCor || {}, it = C.itens.filter(function (x) { return x.id === peca; })[0];
      if (it && it.cor && usa[it.lugar] === it.id) opc.appendChild(el("div", { class: "cor-peca" }, cores(it.cores || C.cores, cor[it.id] || it.corPadrao, it.nome, function (k) { cor[it.id] = k; })));
      Boneco.LUGARES.forEach(function (L) {
        var l = C.itens.filter(function (x) { return x.lugar === L.id; }); if (!l.length) return;
        opc.appendChild(el("h3", { class: "sec", txt: L.nome }));
        opc.appendChild(grade(l.map(function (x) {
          var so = {}; so[L.id] = x.id;
          return opcao(C, x, junta(conf, { acessorios: so }), usa[L.id] === x.id, function () { if (usa[L.id] === x.id) { delete usa[L.id]; peca = ""; } else { usa[L.id] = x.id; peca = x.id; } }, true);
        })));
      });
    }
    function desenha() {
      mostra(); var C = CATS[cat], rolado = opc.scrollTop;
      abas.textContent = "";
      var meio = Math.ceil(CATS.length / 2);
      [CATS.slice(0, meio), CATS.slice(meio)].forEach(function (l, k) {
        abas.appendChild(el("div", {}, l.map(function (x, j) { var i = k * meio + j; return el("button", { type: "button", role: "tab", "aria-selected": String(i === cat), class: viu[i] ? "viu" : "", txt: ABA[x.id] || x.nome.split(" ")[0], clique: function () { abre(i); } }); })));
      });
      pe();
      opc.textContent = "";
      if (C.id === "corpo") corpo();
      else if (C.id === "acessorios") acessorios(C);
      else {
        var kc = C.id + "Cor", corAtual = conf[kc] || Boneco.PADRAO[kc];
        if (!C.itens.length) opc.appendChild(grade(C.cores.map(function (k, i) { var m = {}; m[kc] = k; return opcao(C, { nome: C.nome + " " + (i + 1), olhos: true }, junta(conf, m), corAtual === k, function () { conf[kc] = k; }); })));
        else if (C.cores) opc.appendChild(cores(C.cores, conf[C.id + "Cor"] || Boneco.PADRAO[C.id + "Cor"], C.nome, function (k) { conf[C.id + "Cor"] = k; }));
        var atual = conf[C.id] != null ? conf[C.id] : Boneco.PADRAO[C.id];
        if (C.itens.length) opc.appendChild(grade(C.itens.map(function (it) { var m = {}; m[C.id] = it.id; return opcao(C, it, junta(conf, m), atual === it.id, function () { conf[C.id] = it.id; }); })));
      }
      opc.scrollTop = rolado;
    }
    function abre(i) { cat = i; viu[i] = 1; peca = ""; opc.scrollTop = 0; desenha(); }
    /* Rodapé: o botão grande passa de aba em aba; "concluir" fica pequeno e só cresce na última */
    function pe() {
      var fim = cat === CATS.length - 1, prox = CATS[cat + 1], rodape = tela.querySelector("footer"); if (!rodape) return;
      rodape.textContent = ""; rodape.classList.toggle("fim", fim);
      rodape.appendChild(btn("Sortear", function () { conf = Boneco.sortear(novo ? { genero: conf.genero, so: "genero" } : conf); peca = ""; desenha(); }, "cl"));
      pronto.className = "btn " + (fim ? "am" : "cl"); pronto.querySelector("span:last-child").textContent = fim && novo ? "Concluir: este sou eu!" : novo ? "Concluir" : "Salvar";
      rodape.appendChild(pronto);
      if (!fim) rodape.appendChild(btn("Próximo: " + (ABA[prox.id] || prox.nome.split(" ")[0]), function () { abre(cat + 1); }, "am"));
    }
    function salva() { s.boneco = conf; H.mudou(); depois(); }
    var pronto = btn("Concluir", function () {
      if (!novo) return salva();
      var falta = CATS.filter(function (_, i) { return !viu[i]; }).map(function (x) { return (ABA[x.id] || x.nome.split(" ")[0]).toLowerCase(); });
      H.confirmar("É assim que você é?", (falta.length ? "Você ainda não viu: " + falta.join(", ") + ". " : "") + "O corpo, a pele, o rosto e a cor dos olhos ficam para sempre nesta partida. Roupa, calçado, acessórios, maquiagem, cabelo e barba você troca quando quiser, no guarda-roupa da sua casa.", "Este sou eu!", salva);
    }, "cl", "certo");
    function monta() {
      tela.textContent = ""; tela.classList.remove("escolha");
      tela.appendChild(el("header", {}, [el("h2", { txt: novo ? "Crie o seu boneco" : "Guarda-roupa" }), voltar ? el("button", { type: "button", class: "x", "aria-label": "Fechar sem salvar", html: ic("fecha"), clique: voltar }) : null]));
      tela.appendChild(vitrine);
      tela.appendChild(el("div", { class: "painel-b" }, [abas, opc, el("footer")]));
      desenha();
    }
    H.tela(tela);
    if (!novo) return monta();
    /* primeira escolha: feminino ou masculino */
    tela.classList.add("escolha");
    tela.appendChild(el("header", {}, el("h2", { txt: "Para começar, escolha um corpo" })));
    tela.appendChild(el("div", { class: "dupla" }, ["feminino", "masculino"].map(function (g) { return el("button", { type: "button", "aria-label": g === "feminino" ? "Feminino" : "Masculino", clique: function () { conf.genero = g; monta(); } }, [el("span", { html: boneco(junta(conf, { genero: g })) }), el("b", { txt: g === "feminino" ? "Feminino" : "Masculino" })]); })));
    tela.appendChild(el("p", { txt: "Todo cabelo, roupa, maquiagem e acessório serve nos dois." }));
  }

  /* ---- Abertura: do planeta até a cidade. O mapa aparece inteiro; atrás, ele mesmo desfocado. ---- */
  function mapas(depois) {
    var x = H.sufixo(), falas = H.C().falas.mapa, pontos = H.abertura(), i = 0;
    var atras = el("div", { class: "atras-m" }), palco = el("div", { class: "planos" }), dono = el("div", { class: "guia baixo" }), balao = el("div", { class: "balao" });
    var at = Ator.criar("salomao"), tela = el("section", { class: "mapas", role: "dialog", "aria-modal": "true", "aria-label": "Do mundo até Cargueiro Azul" }, [atras, palco, dono]);
    dono.appendChild(at); dono.appendChild(balao);
    var agua = H.ondas(), LA = x ? [1920, 1080] : [1080, 1920];
    function plano(n) {
      var p = el("div", { class: "plano" }, img("abertura" + x + "-" + (n + 1), "")), l = agua && agua[x ? "larga" : "alta"];
      if (l && l[n]) p.appendChild(Vida.ondas({ cor: [].concat(agua.cor)[0], grossura: agua.grossura, l: l[n] }, LA[0], LA[1]));
      return p;
    }
    function passo() {
      var novo = plano(i), velho = palco.lastChild;
      atras.style.backgroundImage = "url(" + ARTE + "abertura" + x + "-" + (i + 1) + H.v() + ")";
      if (velho) { var p = pontos[i - 1] || [0.5, 0.5]; velho.style.transformOrigin = p[0] * 100 + "% " + p[1] * 100 + "%"; velho.classList.add("vai"); setTimeout(function () { velho.remove(); }, 1100); novo.classList.add("vem"); }
      palco.appendChild(novo);
      balao.textContent = "";
      balao.appendChild(el("small", { txt: "Salomão · " + (i + 1) + " de " + falas.length }));
      balao.appendChild(el("div", { txt: falas[i] }));
      var go = btn(i === falas.length - 1 ? "Vamos começar" : "Aproximar", function () { if (++i >= falas.length) return depois(); passo(); }, "am");
      balao.appendChild(go);
      if (i < falas.length - 1) balao.appendChild(el("button", { type: "button", class: "pular", txt: "Pular", clique: depois }));
      go.focus({ preventScroll: true }); H.dizer(at, "salomao", falas[i]);
    }
    H.tela(tela); passo();
  }

  return { junta: junta, fogos: fogos, carta: carta, album: album, ganhar: ganhar, capa: capa, criar: criar, mapas: mapas, boneco: boneco };
};

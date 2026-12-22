/* Luta de Classes: tela inicial, criação do boneco, abertura com mapas e álbum de cartas.
   Recebe de telas.js as ferramentas de que precisa (H). O desenho do boneco está em boneco.js. */
var Mais = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ic = Desenhos.icone, ARTE = "arte/";
  var ORDEM = ["comum", "rara", "epica", "lendaria", "mitica"];
  var QUEM = { "salomao": "salomao", "marx": "marx", "engels": "engels", "bakunin": "bakunin" };   /* cartas que já têm desenho */
  function img(n, classe) { var i = el("img", { src: ARTE + n + H.v(), alt: "", class: classe, draggable: "false" }); i.onerror = function () { i.remove(); }; return i; }

  /* ---- Cartas ---- */
  function carta(raridade, dentro) {
    var j = el("div", { class: "jan", css: "-webkit-mask-image:url(" + ARTE + "carta-" + raridade + "-janela" + H.v() + ");mask-image:url(" + ARTE + "carta-" + raridade + "-janela" + H.v() + ")" }, dentro);
    return el("div", { class: "carta r-" + raridade }, [img("carta-" + raridade + "-fundo", "cf"), j, img("carta-" + raridade + "-moldura", "cm")]);
  }
  /* quem fala dentro da moldura: só pessoas com carta lendária ou mítica */
  function moldura(quem) {
    var c = H.C().album.cartas.filter(function (x) { return x.id === quem && x.t === "pessoa"; })[0];
    return c && (c.r === "lendaria" || c.r === "mitica") ? c.r : null;
  }
  function figura(c, tem) {
    var dentro = tem && QUEM[c.id] ? Ator.criar(QUEM[c.id]) : el("span", { class: "oculta", html: ic(tem ? "certo" : "cadeado") });
    var x = carta(c.r, dentro); if (!tem) x.classList.add("fechada");
    return x;
  }
  function album() {
    var A = H.C().album, s = H.s();
    H.abrirPainel("Álbum", function (c) {
      var n = A.cartas.filter(function (x) { return s.album[x.id]; }).length;
      c.appendChild(el("p", { class: "grande", txt: n + " de " + A.cartas.length + " cartas" }));
      c.appendChild(el("p", { class: "nota", txt: A.nota }));
      ORDEM.forEach(function (r) {
        var l = A.cartas.filter(function (x) { return x.r === r; });
        c.appendChild(el("h3", { class: "sec", txt: A.raridades[r] + " · " + l.filter(function (x) { return s.album[x.id]; }).length + " de " + l.length }));
        c.appendChild(el("div", { class: "album" }, l.map(function (x) {
          return el("button", { type: "button", "aria-label": x.n + ", " + A.raridades[r] + (s.album[x.id] ? "" : ", ainda fechada"), clique: function () { ver(x); } }, [figura(x, s.album[x.id]), el("span", { txt: x.n })]);
        })));
      });
    });
  }
  function ver(x) {
    var A = H.C().album, tem = H.s().album[x.id];
    H.abrirPainel(x.n, function (c) {
      c.appendChild(el("div", { class: "grandona" }, figura(x, tem)));
      c.appendChild(el("p", { css: "text-align:center;font-weight:700", txt: "Carta " + A.raridades[x.r].toLowerCase() + (tem ? " · é sua!" : " · fechada") }));
      if (!tem) c.appendChild(el("p", { class: "lembrete", txt: A.como[x.t] }));
      c.appendChild(btn("Voltar ao álbum", album, "cl"));
    });
  }
  /* A primeira carta aparece grande, com brilho. */
  function ganhar(id, depois) {
    var x = H.C().album.cartas.filter(function (c) { return c.id === id; })[0];
    Som.efeito("melhoria");
    var b = btn("Guardar no álbum", depois, "am", "certo");
    H.tela(el("section", { class: "premio", role: "dialog", "aria-modal": "true", "aria-label": "Carta nova" }, [el("h2", { txt: "Carta nova!" }), figura(x, true), el("p", { txt: x.n + " · " + H.C().album.raridades[x.r] }), b]));
    b.focus({ preventScroll: true });
  }

  /* ---- Tela inicial ---- */
  /* o título vem desenhado na arte; se a imagem não carregar, escreve */
  function arteCapa() { var i = img("capa" + H.sufixo(), "arte"); i.alt = "Luta de Classes"; i.onerror = function () { i.replaceWith(el("h1", { txt: "Luta de Classes" })); }; return i; }
  function capa(temPartida, jogar, zerar) {
    var go = btn(temPartida ? "Continuar" : "Jogar", jogar, "am", "certo");
    H.tela(el("section", { class: "inicio-tela", role: "dialog", "aria-modal": "true", "aria-label": "Luta de Classes" }, [
      arteCapa(),
      el("div", { class: "botoes" }, [go, temPartida ? el("button", { type: "button", class: "pular", txt: "Começar do zero", clique: function () { H.confirmar("Começar do zero?", "Isso apaga a partida atual: grupo, estudos, dinheiro e cartas. Não dá para desfazer.", "Apagar e começar", zerar); } }) : null])]));
    go.focus({ preventScroll: true });
  }

  /* ---- Criar o próprio boneco ---- */
  function boneco(conf, opcoes) { return window.Boneco ? Boneco.svg(conf || Boneco.PADRAO, opcoes) : ""; }
  function criar(depois, voltar) {
    if (!window.Boneco) return depois();
    var s = H.s(), conf = JSON.parse(JSON.stringify(s.boneco || Boneco.PADRAO)), cat = 0;
    var tela = el("section", { class: "criador", role: "dialog", "aria-modal": "true", "aria-label": "Crie o seu boneco" });
    var vitrine = el("div", { class: "vitrine-b" }), abas = el("div", { class: "abas-b", role: "tablist" }), opc = el("div", { class: "opcoes-b" });
    var CORPO_INTEIRO = { corpo: 1, sobretudo: 1, calca: 1, tenis: 1, paleto: 1, blusa: 1 };
    function tem(k, id) { var v = conf[k] != null ? conf[k] : Boneco.PADRAO[k]; return Array.isArray(v) ? v.indexOf(id) >= 0 : v === id; }
    function desenha() {
      vitrine.innerHTML = boneco(conf);
      var C = Boneco.CATEGORIAS[cat], rolado = opc.scrollTop;
      abas.textContent = "";
      Boneco.CATEGORIAS.forEach(function (x, i) { abas.appendChild(el("button", { type: "button", role: "tab", "aria-selected": String(i === cat), txt: x.nome, clique: function () { cat = i; opc.scrollTop = 0; desenha(); } })); });
      opc.textContent = "";
      if (C.cores) {
        var cor = conf[C.id + "Cor"] || Boneco.PADRAO[C.id + "Cor"];
        opc.appendChild(el("div", { class: "paleta" }, C.cores.map(function (k, i) { return el("button", { type: "button", "aria-pressed": String(cor === k), "aria-label": C.nome + ": cor " + (i + 1), css: "background:" + k, clique: function () { conf[C.id + "Cor"] = k; desenha(); } }); })));
      }
      opc.appendChild(el("div", { class: "itens-b" }, C.itens.map(function (it) {
        var um = JSON.parse(JSON.stringify(conf)); um[C.id] = C.multi ? [it.id] : it.id;
        return el("button", { type: "button", "aria-pressed": String(tem(C.id, it.id)), clique: function () {
          if (C.multi) { var v = (conf[C.id] || Boneco.PADRAO[C.id] || []).slice(), p = v.indexOf(it.id); if (p >= 0) v.splice(p, 1); else v.push(it.id); conf[C.id] = v; } else conf[C.id] = it.id;
          desenha();
        } }, [el("span", { class: "mini-b", html: boneco(um, CORPO_INTEIRO[C.id] ? {} : { busto: true }) }), el("small", { txt: it.nome })]);
      })));
      opc.scrollTop = rolado;
    }
    var pronto = btn(voltar ? "Salvar" : "Este sou eu!", function () { s.boneco = conf; H.mudou(); depois(); }, "am", "certo");
    tela.appendChild(el("header", {}, [el("h2", { txt: "Crie o seu boneco" }), voltar ? el("button", { type: "button", class: "x", "aria-label": "Fechar sem salvar", html: ic("fecha"), clique: voltar }) : null]));
    tela.appendChild(vitrine);
    tela.appendChild(el("div", { class: "painel-b" }, [abas, opc, el("footer", {}, [btn("Sortear", function () { conf = Boneco.sortear(); desenha(); }, "cl"), pronto])]));
    H.tela(tela); desenha();
  }

  /* ---- Abertura: do planeta até a cidade ---- */
  function mapas(depois) {
    var x = H.sufixo(), falas = H.C().falas.mapa, pontos = H.abertura(), i = 0;
    var palco = el("div", { class: "planos" }), dono = el("div", { class: "guia baixo" }), balao = el("div", { class: "balao" });
    var at = Ator.criar("salomao"), tela = el("section", { class: "mapas", role: "dialog", "aria-modal": "true", "aria-label": "Do mundo até Cargueiro Azul" }, [palco, dono]);
    dono.appendChild(at); dono.appendChild(balao);
    function plano(n) { return img("abertura" + x + "-" + (n + 1), "plano"); }
    function passo() {
      var novo = plano(i), velho = palco.lastChild;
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

  return { carta: carta, moldura: moldura, album: album, ganhar: ganhar, capa: capa, criar: criar, mapas: mapas, boneco: boneco };
};

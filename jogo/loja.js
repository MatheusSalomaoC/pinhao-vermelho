/* Luta de Classes: a loja da sede do Pinhão. Só visual: nada aqui muda as contas do jogo.
   O que vende está em catalogo.js; saldo, preços e o que já foi comprado vêm do banco, que é quem faz a compra. */
var Loja = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, C = window.Catalogo, eu = { saldo: 0, meus: {}, precos: {}, conjuntos: {}, admin: false }, pronta = false, buscando = null, versao = 0;
  var TIPOS = [["conjuntos", "Conjuntos"], ["roupa", "Roupas"], ["casa", "Fachada"], ["sala", "Sala"], ["bandeira", "Bandeiras"]];
  var TIPO = { cabelo: "roupa", barba: "roupa", blusa: "roupa", paleto: "roupa", sobretudo: "roupa", calca: "roupa", tenis: "roupa", ac: "roupa", fparede: "casa", ftelhado: "casa", fporta: "casa", fjanela: "casa", fquintal: "casa", movel: "sala", papel: "sala", piso: "sala", tinta: "sala", bandeira: "bandeira", simbolo: "bandeira" };
  var CURTO = { sov: "Soviética", vie: "Vietnamita", cor: "Coreana", chi: "Chinesa", bur: "Burquinense", cub: "Cubana", alb: "Albanesa", marx: "Marx", engels: "Engels", rosa: "Rosa", gramsci: "Gramsci", bakunin: "Bakunin", bernstein: "Bernstein" };
  Object.keys(C.itens).forEach(function (i) { var p = i.split(":"); if (p[0] === "ac" && Boneco.ACESSORIO[p[1]]) Boneco.ACESSORIO[p[1]].nome = C.itens[i].n; });

  /* ---- Conta: saldo e compras ---- */
  function guarda(r) { eu.saldo = r.saldo; eu.meus = {}; r.meus.forEach(function (i) { eu.meus[i] = 1; }); eu.precos = r.precos; eu.conjuntos = r.conjuntos; eu.admin = r.admin === true; pronta = true; }
  function busca() { var v = versao; if (!buscando) buscando = Nuvem.loja().then(function (r) { if (v === versao) guarda(r); else return Nuvem.loja().then(guarda); }).then(function () { buscando = null; }, function (e) { buscando = null; throw e; }); return buscando; }
  /* no começo do jogo: insiste até conseguir, para a roupa comprada não sumir do guarda-roupa por falta de internet */
  function comeca(n) { busca().catch(function () { setTimeout(function () { if (!pronta) comeca(Math.min((n || 1) * 2, 16)); }, (n || 1) * 4000); }); }
  function tem(id) { return !!eu.meus[id]; }
  function nome(id) { return (C.itens[id] || {}).n || id; }
  function meus(tipo) { return Object.keys(eu.meus).filter(function (i) { return i.indexOf(tipo + ":") === 0; }).map(function (i) { return i.split(":")[1]; }); }
  /* peças compradas que entram no guarda-roupa, na categoria pedida */
  function roupas(cat) {
    if (cat === "acessorios") return meus("ac").map(function (i) { return Boneco.ACESSORIO[i]; }).filter(Boolean);
    return TIPO[cat] === "roupa" ? meus(cat).map(function (i) { return { id: i, nome: nome(cat + ":" + i) }; }) : [];
  }
  function faltam(c) { return c.i.filter(function (i) { return !tem(i); }); }
  function precoCheio(c) { return faltam(c).reduce(function (t, i) { return t + (eu.precos[i] || 0); }, 0); }
  function precoConj(c) { var d = eu.conjuntos[c.id]; return d ? Math.ceil(precoCheio(c) * (100 - d.desconto) / 100) : 0; }
  function moeda(n, classe) { return el("span", { class: "monetka " + (classe || "") }, [el("i", { html: H.ic("monetka") }), el("b", { txt: H.num(n) })]); }
  function pecas(n) { return n === 1 ? "1 peça" : n + " peças"; }

  /* ---- Desenho de cada peça ---- */
  function base() { return H.s().boneco || Boneco.PADRAO; }
  function veste(conf, id) {
    var p = id.split(":"), x = C.itens[id], m = {};
    if (p[0] === "ac") { m.acessorios = {}; m.acessorios[x.g] = p[1]; if (x.c) { m.acessoriosCor = {}; m.acessoriosCor[p[1]] = x.c; } }
    else {
      m[p[0]] = p[1]; if (x.c) m[p[0] + "Cor"] = x.c;
      if (p[0] === "blusa") m.paleto = m.sobretudo = "nenhum"; if (p[0] === "paleto" || p[0] === "calca") m.sobretudo = "nenhum";
    }
    return H.junta(conf, m);
  }
  function vesteTudo(conf, c) { var n = H.junta(conf, c.m); if (c.m.barba && !c.m.barbaCor) n.barbaCor = c.m.cabeloCor || n.cabeloCor; n.acessorios = JSON.parse(JSON.stringify(c.m.acessorios || {})); return n; }
  function boneco(conf, foco) { return el("span", { class: "pe-b", html: H.boneco(conf, foco ? { foco: foco } : {}) }); }
  function focoDe(id) { var p = id.split(":")[0], g = C.itens[id].g; return p === "ac" ? (g === "mao" ? "corpo" : g === "peito" || g === "pescoco" ? "tronco" : "rosto") : p === "cabelo" || p === "barba" ? "rosto" : p === "calca" ? "pernas" : p === "tenis" ? "pes" : p === "sobretudo" ? "corpo" : "tronco"; }
  function arte(n) { return el("img", { src: "arte/" + n + "-dia" + H.v(), alt: "", loading: "lazy" }); }
  function sofa(id) { return id.indexOf("tinta:sofa-") === 0; }
  function foto(id, grande) {
    var p = id.split(":"), t = p[0], m = {};
    if (TIPO[t] === "roupa") {
      var conf = veste(base(), id); if (t === "cabelo" && conf.acessorios) { conf.acessorios = JSON.parse(JSON.stringify(conf.acessorios)); delete conf.acessorios.cabeca; }      /* o chapéu esconderia o cabelo */
      if (C.itens[id].g === "mao" && !grande) return el("span", { class: "pe-b", html: H.boneco(conf).replace(/viewBox="(\S+) (\S+) (\S+) (\S+)"/, function (_, x, y, w, h) { return 'viewBox="' + [+x + w * .42, +y + h * .42, w * .58, h * .4].join(" ") + '"'; }) });
      return boneco(conf, grande && focoDe(id) !== "rosto" ? null : focoDe(id));
    }
    if (TIPO[t] === "casa") { m[t.slice(1)] = p[1]; return el("span", { class: "mini-c" }, H.casa.mostra(m, true)); }
    if (t === "movel") return el("span", { class: "mini-c movelzinho" }, arte("movel-" + p[1] + "-loja" + H.sufixo()));
    if (t === "tinta") return el("span", { class: "mini-c movelzinho" }, arte("movel-" + p[1] + (sofa(id) ? "-larga" : H.sufixo())));
    if (t === "papel" || t === "piso") return H.casa.previa([id]);
    return el("span", { class: "mini-f", html: t === "bandeira" ? Bandeira.desenho({ p: p[1], o: [] }) : Bandeira.simbolo(p[1], "vermelho") });
  }
  function fotoConj(c, grande) {
    if (c.t === "roupa") return boneco(vesteTudo(base(), c), null);
    if (c.t === "casa") { var m = {}; c.i.forEach(function (i) { var p = i.split(":"); m[p[0].slice(1)] = p[1]; }); return el("span", { class: "mini-c" }, H.casa.mostra(m, true)); }
    if (c.t === "sala") return H.casa.previa(c.i);
    return el("span", { class: "mini-f varias" }, c.i.filter(function (i) { return i.indexOf("bandeira:") === 0; }).slice(0, grande ? 9 : 2).map(function (i) { return el("i", { html: Bandeira.desenho({ p: i.split(":")[1], o: [] }) }); }));
  }

  /* ---- Usar o que é seu ---- */
  function vestiu(conf) { H.s().boneco = conf; H.mudou(); H.vestir(); H.fechar(); H.aviso("Roupa trocada!", "roupa"); }
  function paraCasa(f) { return function () { var r = f(); H.mudou(); H.fechar(); return r; }; }
  function usar(id) {
    var p = id.split(":"), t = TIPO[p[0]], c;
    if (t === "roupa") return ["Vestir agora", function () { vestiu(veste(base(), id)); }];
    if (t === "casa") return ["Pôr na minha casa", paraCasa(function () { H.casa.dados().fora[p[0].slice(1)] = p[1]; H.recena(); H.aviso("Sua casa mudou! Veja no mapa.", "casa"); })];
    if (p[0] === "movel") return ["Pôr na sala", function () { H.irPara("casa"); if (H.casa.poe(p[1])) { H.mudou(); H.recena(); H.casa.editorDentro(p[1]); } else H.aviso("Não coube. Em Arrumar a casa, guarde ou afaste algum móvel e tente de novo.", "canto"); }];
    if (p[0] === "papel" || p[0] === "piso") return ["Usar na sala", function () { H.casa.dados()[p[0]] = p[1]; H.mudou(); H.irPara("casa"); }];
    if (p[0] === "tinta") return ["Pintar agora", function () { c = p[1].split("-"); var r = H.casa.pintaMovel(c[0], c[1]); H.mudou(); H.irPara("casa"); if (r) H.aviso(r === "fora" ? "Pintado! Este móvel só aparece na tela do computador." : "Pintado, mas não coube na sala. Está em Arrumar a casa, Guardados.", "canto"); }];
    return H.s().nome ? ["Abrir o editor de bandeira", function () { H.editaBandeira(p[0] === "bandeira" ? p[1] : null); }] : null;
  }
  function usarConj(c) {
    if (c.t === "roupa") return ["Vestir agora", function () { vestiu(vesteTudo(base(), c)); }];
    if (c.t === "casa") return ["Pôr tudo na minha casa", paraCasa(function () { c.i.forEach(function (i) { var p = i.split(":"); H.casa.dados().fora[p[0].slice(1)] = p[1]; }); H.recena(); H.aviso("Sua casa mudou! Veja no mapa.", "casa"); })];
    if (c.t === "sala") return ["Montar esta sala", function () {
      H.confirmar("Montar esta sala?", "Os enfeites de agora vão para Guardados, e cama, mesa, estante e guarda-roupa podem mudar de lugar. Depois, dá para arrumar tudo do seu jeito.", "Montar", function () {
        var piso = c.i.filter(function (i) { return i.indexOf("piso:") === 0; })[0], papel = c.i.filter(function (i) { return i.indexOf("papel:") === 0; })[0];
        H.casa.montar(papel.split(":")[1], c.i, piso && piso.split(":")[1]); H.mudou(); H.irPara("casa");
      });
    }];
    return null;
  }

  /* ---- Compra ---- */
  function comprar(id, rotulo, preco, depois) {
    H.confirmar("Comprar por " + H.num(preco) + " Monetka?", rotulo + ". Você tem " + H.num(eu.saldo) + " e fica com " + H.num(eu.saldo - preco) + ". " + (id.indexOf("cj:") ? "A peça é sua" : "O conjunto é seu") + " para sempre, em todas as suas partidas.", "Comprar", function () {
      if (Loja.andando) return; Loja.andando = true; versao++;
      var tela = document.querySelector("#camada .painel"), segue = depois;      /* a resposta pode demorar: se a pessoa já saiu daqui, a loja não abre por cima do que ela faz */
      depois = function () { if (tela && tela.isConnected) segue(); else if (document.querySelector("#camada .painel .carteira, #camada .painel .preco")) H.refaz(); };
      Nuvem.comprar(id, preco).then(function (r) {
        Loja.andando = false;
        if (!r.ok) { eu.saldo = r.saldo; return busca().catch(function () {}).then(function () { H.aviso(r.erro === "preco" ? "O preço mudou. Veja o novo valor e confirme de novo." : "Você não tem Monetka suficiente.", "monetka"); depois(); }); }
        eu.saldo = r.saldo; r.novos.forEach(function (i) { eu.meus[i] = 1; }); H.festa(); H.aviso("Comprado! Já é seu.", "certo"); depois();
      }).catch(function () { Loja.andando = false; busca().catch(function () {}).then(function () { H.aviso("A internet falhou. Confira se a compra entrou antes de tentar de novo.", "relogio"); depois(); }); });
    });
  }
  function pe(c, meu, preco, cheio, uso, id, rotulo, volta) {
    if (meu) { c.appendChild(el("p", { class: "ja-seu", txt: "Já é seu" })); if (uso) c.appendChild(btn(uso[0], uso[1], "am", "certo")); return; }
    c.appendChild(el("div", { class: "preco" }, [cheio > preco ? el("s", { txt: H.num(cheio) }) : null, moeda(preco, "g"), el("span", { txt: "Monetka" })]));
    var falta = preco - eu.saldo, b = btn(falta > 0 ? "Faltam " + H.num(falta) + " Monetka" : "Comprar", function () { comprar(id, rotulo, preco, volta); }, "am", "monetka"); b.disabled = falta > 0; c.appendChild(b);
    if (falta > 0) c.appendChild(btn("Como conseguir Monetka", monetka, "cl"));
  }

  /* ---- Telas ---- */
  function abre(titulo, monta, chave) {
    H.abrirPainel(titulo, function (c) {
      if (pronta) return monta(c);
      c.appendChild(el("p", { class: "nota", txt: "Carregando…" }));
      busca().then(function () { if (c.isConnected) H.refaz(); }).catch(function () { if (c.isConnected) { c.textContent = ""; c.appendChild(el("p", { class: "nota", txt: "Não consegui abrir a loja agora. Confira a internet." })); c.appendChild(btn("Tentar de novo", H.refaz, "am")); } });
    }, chave);
  }
  function carteira(c) { c.appendChild(el("div", { class: "carteira" }, [el("span", { "aria-label": "Você tem " + eu.saldo + " Monetka" }, [moeda(eu.saldo, "g"), el("small", { txt: "Monetka" })]), btn("Conseguir Monetka", monetka, "am")])); }
  function loja() {
    if (pronta) { var antes = eu.saldo + "/" + Object.keys(eu.meus).length; busca().then(function () { if (antes !== eu.saldo + "/" + Object.keys(eu.meus).length && document.querySelector("#camada .painel .carteira")) H.refaz(); }, function () {}); }
    abre("Loja", function (c) {
      carteira(c);
      c.appendChild(el("p", { class: "nota", txt: "Só visual. Nada dá vantagem, e nada é vendido por sorteio. O que você comprar é seu para sempre." }));
      [["Do Pinhão", ["pinhao"]], ["Revoluções", ["sov", "vie", "cor", "chi", "bur", "cub", "alb"]], ["Autores", ["marx", "engels", "rosa", "gramsci", "bakunin", "bernstein"]]].forEach(function (g) {
        c.appendChild(el("h3", { class: "sec", txt: g[0] }));
        c.appendChild(el("div", { class: "temas" + (g[1].length === 1 ? " um" : "") }, g[1].map(function (k) {
          var t = tema(k), r = t.cj.filter(function (x) { return x.t === "roupa"; })[0], n = t.itens.filter(tem).length;
          return el("button", { type: "button", css: "--t:" + t.cor, clique: function () { prateleira(k); } }, [el("span", { class: "rosto-t" }, boneco(vesteTudo(base(), r), "busto")), el("b", { txt: t.n }), el("small", { txt: n ? n + " de " + t.itens.length + " peças são suas" : t.itens.length + " peças" })]);
        })));
      });
    }, "loja");
  }
  function tema(k) { return C.temas.filter(function (t) { return t.id === k; })[0]; }
  function prateleira(k, aba) {
    var t = tema(k), abas = TIPOS.filter(function (x) { return x[0] === "conjuntos" ? t.cj.length : t.itens.some(function (i) { return TIPO[i.split(":")[0]] === x[0]; }); }); aba = aba || "conjuntos";
    abre(t.n, function (c) {
      carteira(c);
      c.appendChild(el("div", { class: "abas loja-a", role: "tablist" }, abas.map(function (a) { return el("button", { type: "button", role: "tab", "aria-selected": String(aba === a[0]), txt: a[1], clique: function () { aba = a[0]; H.refaz(); } }); })));
      function volta() { prateleira(k, aba); }
      var g = el("div", { class: "opcoes-c prat " + (aba === "conjuntos" ? "larga-p" : "") });
      if (aba === "conjuntos") t.cj.forEach(function (x) {
        var f = faltam(x).length;
        g.appendChild(cartao(fotoConj(x), x.n, f ? precoConj(x) : -1, function () { conjunto(x, volta); }, pecas(x.i.length)));
      });
      else t.itens.filter(function (i) { return TIPO[i.split(":")[0]] === aba; }).forEach(function (i) { g.appendChild(cartao(foto(i), nome(i), tem(i) ? -1 : eu.precos[i], function () { peca(i, volta); })); });
      c.appendChild(g); c.appendChild(btn("Voltar à loja", loja, "cl", "volta"));
    });
  }
  function cartao(f, n, preco, clique, nota) { return el("button", { type: "button", class: preco < 0 ? "meu" : "", clique: clique }, [f, el("b", { txt: n }), nota ? el("small", { txt: nota }) : null, preco < 0 ? el("em", { txt: "Seu" }) : moeda(preco)]); }
  function peca(id, volta) {
    abre(nome(id), function (c) {
      c.appendChild(el("div", { class: "prova p-" + TIPO[id.split(":")[0]] }, foto(id, true)));
      if (TIPO[id.split(":")[0]] === "roupa" && C.itens[id].c) c.appendChild(el("p", { class: "nota", txt: "Dá para trocar a cor no guarda-roupa da sua casa." }));
      if (sofa(id)) c.appendChild(el("p", { class: "nota", txt: "O sofá só aparece na tela do computador." }));
      if (id.indexOf("bandeira:") === 0) c.appendChild(el("p", { class: "nota", txt: "Trocar a bandeira do grupo continua custando R$ 10 mil do caixa do grupo." }));
      pe(c, tem(id), eu.precos[id], eu.precos[id], usar(id), id, nome(id), function () { peca(id, volta); });
      c.appendChild(btn("Voltar", volta, "cl", "volta"));
    });
  }
  function conjunto(x, volta) {
    abre(x.n, function (c) {
      var f = faltam(x), d = (eu.conjuntos[x.id] || {}).desconto;
      c.appendChild(el("div", { class: "prova p-" + x.t }, fotoConj(x, true)));
      pe(c, !f.length, precoConj(x), precoCheio(x), usarConj(x), x.id, x.n, function () { conjunto(x, volta); });
      if (f.length) c.appendChild(el("p", { class: "nota", css: "margin-top:10px", txt: (f.length < x.i.length ? "Você só paga pelo que falta: " + pecas(f.length) + ", com " : "Levando o conjunto, ") + d + "% de desconto." }));
      c.appendChild(el("h3", { class: "sec", txt: "O que vem" }));
      c.appendChild(el("ul", { class: "topicos vem" }, x.i.map(function (i) { return el("li", { class: tem(i) ? "tem" : "" }, [el("span", { html: H.ic(tem(i) ? "certo" : "monetka") }), el("span", { txt: nome(i) + (tem(i) ? " (já é seu)" : "") })]); })));
      c.appendChild(btn("Voltar", volta, "cl", "volta"));
    });
  }
  function monetka() {
    abre("Monetka", function (c) {
      c.appendChild(el("div", { class: "carteira so" }, el("span", {}, [el("small", { txt: "Você tem" }), moeda(eu.saldo, "g"), el("small", { txt: "Monetka" })])));
      c.appendChild(el("p", { class: "grande", txt: "Monetka é a moeda da loja. Só compra visual e não se mistura com o dinheiro do grupo." }));
      c.appendChild(el("p", { class: "grande", txt: "Dá para ganhar: 10 Monetka no 7º dia seguido da recompensa diária." }));
      c.appendChild(btn("Ver a recompensa diária", H.recompensa, "am", "exclusiva"));
      c.appendChild(el("p", { class: "selo-breve", txt: "Venda em breve" }));
      if (eu.admin) {
        c.appendChild(el("h3", { class: "sec", txt: "Só você vê: crédito para teste" }));
        [["Pôr 500 para mim", "eu", "Sua conta ganha 500 Monetka."], ["Pôr 500 para os testadores", "testadores", "Cada conta de testador ganha 500 Monetka."]].forEach(function (x) {
          c.appendChild(btn(x[0], function () { H.confirmar("Creditar 500 Monetka?", x[2], "Creditar", function () { Nuvem.creditar(x[1], 500).then(function (r) { eu.saldo = r.saldo; H.aviso("Crédito feito em " + r.pessoas + (r.pessoas === 1 ? " conta." : " contas."), "monetka"); H.refaz(); }).catch(function () { H.aviso("Não consegui creditar agora.", "relogio"); }); }); }, "am", "monetka"));
        });
      }
      c.appendChild(btn("Voltar à loja", loja, "cl", "volta"));
    });
  }
  /* provador: vestir qualquer roupa inteira antes de comprar */
  function provador() {
    var usa = null;
    abre("Provador", function (c) {
      c.appendChild(el("div", { class: "espelho", html: H.boneco(usa ? vesteTudo(base(), usa) : base()) }));
      c.appendChild(el("p", { class: "provando", txt: usa ? usa.n : "Toque em uma roupa para provar." }));
      if (usa) { var x = usa; c.appendChild(btn(faltam(x).length ? "Ver na loja" : "Vestir agora", function () { if (faltam(x).length) conjunto(x, provador); else usarConj(x)[1](); }, "am", "roupa")); }
      C.temas.forEach(function (t) {
        c.appendChild(el("h3", { class: "sec", txt: t.n }));
        c.appendChild(el("div", { class: "araras" }, t.cj.filter(function (x) { return x.t === "roupa"; }).map(function (x) { return el("button", { type: "button", "aria-pressed": String(usa === x), "aria-label": x.n, title: x.n, clique: function () { usa = usa === x ? null : x; H.refaz(); topo(); } }, boneco(vesteTudo(base(), x))); })));
      });
      c.appendChild(btn("Voltar à loja", loja, "cl", "volta"));
    }, "provador");
  }
  function topo() { var p = document.querySelector("#camada .painel"); if (p) p.scrollTop = 0; }
  return { loja: loja, provador: provador, busca: busca, comeca: comeca, tem: tem, nome: nome, curto: function (k) { return CURTO[k] || k; }, meus: meus, roupas: roupas };
};

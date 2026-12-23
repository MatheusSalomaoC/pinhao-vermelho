/* Luta de Classes: telas. As regras estão em motor.js; aqui só se mostra e se toca.
   Outros arquivos: bandeira.js (bandeira), som.js (música e vozes), ator.js (personagens que falam), nuvem.js (banco). */
(function () {
  "use strict";
  var M, N, C, P, PECAS, s, conta;         /* motor, números, conteúdo (textos), peças da tela atual, peças das duas telas, partida, as três partidas */
  var base = 0, p0 = 0, salvoEm = 0;       /* relógio do servidor */
  var lugarAtual = "mapa", painel = null, sujo = false, ultimoSalvo = 0, parado = false, espera = null, larga = false, W = 1080, H = 1920;
  var ic = Desenhos.icone, $ = function (id) { return document.getElementById(id); };
  var jogo = $("jogo"), palco = $("palco"), barra = $("barra"), faixa = $("faixa"), rodape = $("rodape"), camada = $("camada"), avisos = $("avisos"), cartaz = $("cartaz");
  var ARTE = "arte/", VA = "7", V = ".webp?v=" + VA, MIN = 60000;     /* trocar VA quando a arte mudar */
  var MAIS, SEDE, ABERTURA = {}, CARTAS = {}, temMapas = false, momento = false, naCapa = false;
  var MELHORIA_DE = { mural: "mural", cozinha: "caixinha", mesa: "estudo", estudo: "estudo", vestiario: "canto", armazem: "exclusiva" };

  /* ---- Ajudas ---- */
  function tempo() { return base + (performance.now() - p0) + ((s && s.salto) || 0); }
  function el(tag, a, filhos) {
    var e = document.createElement(tag); a = a || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k]; if (v == null || v === false) return;
      if (k === "txt") e.textContent = v; else if (k === "html") e.innerHTML = v;   /* html: só desenhos nossos, nunca texto digitado */
      else if (k === "clique") e.addEventListener("click", v); else if (k === "css") e.style.cssText = v;
      else e.setAttribute(k, v === true ? "" : v);
    });
    (Array.isArray(filhos) ? filhos : filhos == null ? [] : [filhos]).forEach(function (f) { if (f != null && f !== false) e.appendChild(typeof f === "string" ? document.createTextNode(f) : f); });
    return e;
  }
  function btn(txt, f, classe, icone) { return el("button", { type: "button", class: "btn " + (classe || ""), clique: f }, [icone ? el("span", { html: ic(icone) }) : null, el("span", { txt: txt })]); }
  function num(n) { return Math.floor(n).toLocaleString("pt-BR"); }
  function dec(n) { return (Math.round(n * 10) / 10).toLocaleString("pt-BR"); }
  function reais(n) { return "R$ " + num(n); }
  function curto(n) { return n < 10000 ? reais(n) : "R$ " + (Math.floor(n / 100) / 10).toLocaleString("pt-BR", { maximumFractionDigits: n < 100000 ? 1 : 0 }) + " mil"; }
  function relogio(ms) { var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + t % 60).slice(-2); }
  function duracao(ms) { var m = Math.round(ms / MIN), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + (d > 1 ? " dias" : " dia") + (h % 24 ? " e " + h % 24 + " h" : "") : h ? h + " h" + (m % 60 ? " e " + m % 60 + " min" : "") : m + " min"; }
  function gente(n) { return num(n) + (n === 1 ? " pessoa" : " pessoas"); }
  function mistura(v) { v = v.slice(); for (var i = v.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = v[i]; v[i] = v[j]; v[j] = x; } return v; }
  function retrato(id) { return ARTE + "retrato-" + id + V; }
  function pct(v, t) { return (v / t * 100).toFixed(3) + "%"; }
  function trechoDe(id) { return C.trechos.filter(function (t) { return t.id === id; })[0]; }
  function pergunta(qid) { return trechoDe("t" + qid.split(".")[0]).perguntas.filter(function (q) { return q.id === qid; })[0]; }
  function visto(k) { if (s.vistas[k]) return true; s.vistas[k] = 1; return false; }
  function noite() { return M.noite(s, tempo()); }
  function lotado() { return s.militantes >= M.lugares(s); }

  /* ---- Avisos: um pequeno, que passa rápido, e o cartaz, para o que importa ---- */
  function aviso(txt, icone) { var a = el("div", { class: "aviso" }, [el("span", { html: ic(icone || "certo") }), el("span", { txt: txt })]); avisos.appendChild(a); while (avisos.children.length > 2) avisos.firstChild.remove(); setTimeout(function () { a.remove(); }, 4200); }
  var filaCartaz = [], cartazAberto = null, noCartaz = null, abriuCartaz = 0;
  /* c: {ic, titulo, linhas: [[rótulo, valor]], txt, som, tipo} */
  function destaque(c) {
    s.diario.unshift({ t: tempo(), ic: c.ic, txt: c.titulo + (c.linhas ? ": " + c.linhas.map(function (l) { return l[0] + " " + l[1]; }).join("; ") : "") }); s.diario.length = Math.min(s.diario.length, 12);
    filaCartaz.push(c); if (!cartazAberto) proximoCartaz();
  }
  function proximoCartaz() {
    cartaz.textContent = ""; clearTimeout(cartazAberto); cartazAberto = noCartaz = null;
    if (painel && !painel.titulo) return;                             /* nunca cobre leitura nem conversa: espera fechar */
    var c = filaCartaz.shift(); if (!c) return;
    noCartaz = c; abriuCartaz = performance.now();
    if (c.som) Som.efeito(c.som);
    cartaz.appendChild(el("button", { type: "button", class: "cartaz " + (c.tipo || ""), "aria-label": "Fechar aviso", clique: proximoCartaz }, [el("span", { class: "ico", html: ic(c.ic) }),
      el("span", { class: "corpo" }, [el("b", { txt: c.titulo }), c.txt ? el("span", { txt: c.txt }) : null].concat((c.linhas || []).map(function (l) { return el("span", { class: "lin" }, [el("span", { txt: l[0] }), el("strong", { txt: l[1] })]); })))]));
    cartazAberto = setTimeout(proximoCartaz, 5200 + (c.linhas ? 900 * c.linhas.length : 0));
  }
  function guardaCartaz() { if (!noCartaz) return; if (performance.now() - abriuCartaz < 2500) { noCartaz.som = null; filaCartaz.unshift(noCartaz); } cartaz.textContent = ""; clearTimeout(cartazAberto); cartazAberto = noCartaz = null; }
  function avisaLotou() { destaque({ ic: "gente", titulo: "Grupo lotado: " + num(s.militantes) + " de " + M.lugares(s), txt: "Não cabe mais gente. Melhore o canto de reunião, no vestiário do porto.", som: "cheio", tipo: "alerta" }); }

  /* ---- Salvar ---- */
  function mudou() { sujo = true; if (!espera) espera = setTimeout(function () { espera = null; salvar(); }, 2500); }
  function salvar(saindo) {
    if (!s || parado || !sujo) return;
    sujo = false; ultimoSalvo = performance.now(); conta.partidas[conta.atual] = s;
    Nuvem.salvar(conta, saindo).catch(function (e) {
      if (saindo) { sujo = true; return; }
      if (e.tipo === "outro") return travar("O jogo foi aberto em outro aparelho.", "Continuar neste aqui");
      if (e.tipo === "negado") return travar("Sua entrada no site venceu. Entre de novo para continuar.", "Recarregar");
      sujo = true; aviso("Sem conexão. Vou tentar salvar de novo.", "relogio");
    });
  }
  function travar(txt, rotulo) {
    parado = true; camada.textContent = "";
    camada.appendChild(el("div", { class: "veu" }));
    camada.appendChild(el("div", { class: "painel", role: "alertdialog", "aria-label": "Aviso" }, [el("p", { txt: txt, css: "font-size:1.15em;margin:6px 0 16px" }), btn(rotulo, function () { location.reload(); })]));
  }

  /* ---- Painéis e falas ---- */
  function limpar() { Som.pausar(false); Som.calar(); camada.textContent = ""; }
  function fechar() { painel = null; limpar(); pintar(); turno(); if (!painel && !cartazAberto) proximoCartaz(); }
  /* chave: explicação do lugar. Na primeira visita ela já vem aberta; depois fica guardada em "Para que serve". */
  function abrirPainel(titulo, monta, chave) {
    var rola = painel && painel.titulo === titulo ? camada.querySelector(".painel").scrollTop : null, novo = rola == null, aberta = !novo && camada.querySelector(".ajuda[open]");
    painel = { titulo: titulo, monta: monta, chave: chave };
    var corpo = el("div"), x = el("button", { type: "button", class: "x", "aria-label": "Fechar", html: ic("fecha"), clique: fechar }), txt = chave && C.exp.lugares[chave];
    var ajuda = txt && el("details", { class: "ajuda", open: novo ? !s.vistas["a_" + chave] : !!aberta }, [el("summary", { txt: "Para que serve" })].concat(txt.map(function (p) { return el("p", { txt: p }); })));
    if (txt && !visto("a_" + chave)) mudou();
    var cx = el("section", { class: "painel", role: "dialog", "aria-modal": "true", "aria-label": titulo }, [el("div", { class: "cab" }, [el("h2", { txt: titulo }), x]), ajuda, corpo]);
    limpar();
    camada.appendChild(el("div", { class: "veu", clique: fechar })); camada.appendChild(cx);
    monta(corpo); if (!cartazAberto && filaCartaz.length) setTimeout(proximoCartaz, 60);
    if (!novo) { cx.style.animation = "none"; cx.scrollTop = rola; } else x.focus({ preventScroll: true });
  }
  function refazPainel() { if (painel && painel.monta) abrirPainel(painel.titulo, painel.monta, painel.chave); }
  function dizer(ator, quem, txt) { Ator.falar(ator, Som.falar(quem, txt), !!s.calmo); }
  /* Personagem grande com balão. acoes: [[texto, função, classe]] ; mais: {nota, topo, antes, pular} */
  function fala(quem, nome, txt, acoes, mais) {
    mais = mais || {}; painel = { fala: true }; guardaCartaz(); avisos.textContent = "";
    var ac = el("div", { class: "acoes" }), at = Ator.criar(quem);
    Ator.humor(at, mais.ruim);
    acoes.forEach(function (a) { ac.appendChild(a[2] === "op" ? el("button", { type: "button", class: "op", txt: a[0], clique: a[1] }) : btn(a[0], a[1], a[2] || "am")); });
    if (mais.pular) ac.appendChild(el("button", { type: "button", class: "pular", txt: "Pular", clique: mais.pular }));
    var balao = el("div", { class: "balao" }, [el("small", { txt: nome }), mais.antes ? el("p", { class: "antes", txt: mais.antes }) : null, el("div", { txt: txt }), mais.nota ? el("p", { class: "av", txt: mais.nota }) : null]);
    var mesmo = camada.querySelector('.fala .ator[data-id="' + quem + '"]');   /* mesma pessoa falando de novo: sem entrar outra vez */
    if (mesmo) at.style.animation = "none";
    var eu = mais.eu && s.boneco ? el("div", { class: "eu-fala" }, [el("span", { html: MAIS.boneco(s.boneco, { busto: true }) }), el("span", { txt: "Sua resposta" })]) : null;
    var cx = el("section", { class: "fala", role: "dialog", "aria-modal": "true", "aria-label": nome }, [mais.topo, at, el("div", { class: "texto" }, [balao, eu, ac])]);
    limpar(); camada.appendChild(el("div", { class: "veu" })); camada.appendChild(cx);
    ac.firstChild.focus({ preventScroll: true });
    dizer(at, quem, (mais.antes ? mais.antes + " " : "") + txt);
    return cx;
  }
  /* Fala do Salomão, em um ou mais balões. Só aparece na primeira vez, a não ser que "sempre" seja verdadeiro. */
  function salomao(chave, depois, rotulo, sempre) {
    if (visto("f_" + chave) && !sempre) return depois();
    mudou(); var l = C.falas[chave], i = 0;
    (function passo() {
      var fim = i === l.length - 1, txt = l[i++];
      fala("salomao", "Salomão", txt, [[fim ? rotulo || "Vamos" : "Continuar", fim ? depois : passo]], { pular: l.length > 2 && !fim ? depois : null });
    })();
  }
  /* Passeio: apaga a tela, acende um ponto por vez e explica. lista: [[seletor, texto]] */
  function passeio(lista, depois) {
    var i = 0; lista = lista.filter(function (x) { return document.querySelector(x[0]); });
    (function passo() {
      if (i >= lista.length) return depois();
      var x = lista[i++], b = document.querySelector(x[0]).getBoundingClientRect(), m = 6; painel = { fala: true }; limpar();
      var t = Math.max(4, b.top - m), l = Math.max(4, b.left - m), r = Math.min(innerWidth - 4, b.right + m), f = Math.min(innerHeight - 4, b.bottom + m), baixo = (t + f) / 2 < innerHeight / 2;
      camada.appendChild(el("div", { class: "foco", css: "left:" + l + "px;top:" + t + "px;width:" + (r - l) + "px;height:" + (f - t) + "px" }));
      var go = btn(i === lista.length ? "Entendi" : "Continuar", passo, "am"), lado = larga && r - l < innerWidth * 0.5 ? ((l + r) / 2 < innerWidth / 2 ? " dir" : " esq") : "";
      var at = Ator.criar("salomao");
      camada.appendChild(el("section", { class: "guia " + (baixo ? "baixo" : "alto") + lado, role: "dialog", "aria-modal": "true", "aria-label": "Salomão explica" }, [at,
        el("div", { class: "balao" }, [el("small", { txt: i + " de " + lista.length }), el("div", { txt: x[1] }), go, i < lista.length ? el("button", { type: "button", class: "pular", txt: "Pular", clique: depois }) : null])]));
      go.focus({ preventScroll: true }); dizer(at, "salomao", x[1]);
    })();
  }
  function passeioTopo(depois) { passeio([["#b-gente", "gente"], ["#b-fundos", "fundos"], ["#b-consc", "consc"], ["#ceu", "ceu"], ["#faixa", "faixa"], ["#meta", "meta"]].map(function (x) { return [x[0], C.exp.topo[x[1]].passeio]; }), depois); }
  function passeioPorto(depois) { passeio(C.exp.porto.map(function (x) { return ['[data-lug="' + x[0] + '"]', x[1]]; }), depois); }
  function passeioCidade(depois) { passeio(["porto", "casa", "sede"].map(function (l, i) { return ['[data-lug="' + l + '"]', C.falas.cidade[i]]; }), depois); }
  /* A apresentação não gasta o primeiro dia: ao fim dela, o relógio volta para o começo da manhã. */
  function manhaCheia() { if (M.dia(s, tempo()) === 0 && !s.conversas) { s.inicio = tempo() - M.DIA * 0.05; s.ultimo = tempo(); } }

  /* ---- Barra, faixa do grupo e rodapé ---- */
  var ant = {};
  function ficha(id, html, extra) { return '<button type="button" class="ficha" id="' + id + '">' + html + (extra || "") + "</button>"; }
  function montarBarra() {
    barra.innerHTML = ficha("b-gente", ic("gente") + '<span><b></b><small></small></span>') + ficha("b-fundos", ic("moeda") + '<span><b></b><small></small></span>') +
      ficha("b-consc", ic("livro") + '<span><b></b><small>Consciência</small></span><i></i>') + ficha("ceu", '<span id="ceu-ic"></span><small></small>');
    [["b-gente", "gente"], ["b-fundos", "fundos"], ["b-consc", "consc"], ["ceu", "ceu"]].forEach(function (x) { $(x[0]).onclick = function () { pTopo(x[1]); }; });
    faixa.appendChild(el("button", { type: "button", id: "grupo", clique: pGrupo }, [el("span", { id: "g-flag" }), el("span", { class: "nomes" }, [el("b"), el("small")])]));
    faixa.appendChild(el("button", { type: "button", id: "b-album", class: "mini", "aria-label": "Álbum de cartas", html: ic("album"), clique: function () { MAIS.album(); } }));
    faixa.appendChild(el("button", { type: "button", id: "b-som", class: "mini", "aria-label": "Som: volume da música, das vozes e dos efeitos", clique: function () { abrirPainel("Som", volumes); } }));
    faixa.appendChild(el("button", { type: "button", id: "b-ajustes", class: "mini", "aria-label": "Ajustes", html: ic("ajuste"), clique: ajustes }));
    rodape.appendChild(el("button", { type: "button", id: "ir", class: "redondo", "aria-label": "Voltar ao mapa", html: ic("mapa"), clique: function () { irPara("mapa"); } }));
    rodape.appendChild(el("button", { type: "button", id: "meta", clique: function () { var o = objetivo(); if (o.f) o.f(); } }));
    rodape.appendChild(el("button", { type: "button", id: "b-mel", class: "redondo", "aria-label": "Melhorias", clique: pMelhorias }, [el("span", { html: ic("sobe") }), el("small", { txt: "Melhorias" })]));
  }
  function som(c) { Som.ajustar(c); s.som = { musica: Som.cfg.musica, voz: Som.cfg.voz, efeito: Som.cfg.efeito, mudo: Som.cfg.mudo }; pintaSom(); mudou(); }
  function pintaSom() { $("b-som").innerHTML = ic(Som.cfg.mudo ? "mudo" : "som"); }
  function poe(id, txt, sub) { var e = $(id), b = e.querySelector("b"); if (b && b.textContent !== txt) { if (b.textContent) { e.classList.remove("sobe"); void e.offsetWidth; e.classList.add("sobe"); } b.textContent = txt; } if (sub != null) e.querySelector("small").textContent = sub; }
  function pintar() {
    if (!s) return;
    var t = tempo(), f = M.fase(s, t), n = M.nivel(s), cheio = lotado();
    poe("b-gente", num(s.militantes) + "/" + M.lugares(s), cheio ? "lotado!" : M.ocupados(s) ? M.disponiveis(s) + " livres" : "militantes"); $("b-gente").classList.toggle("cheio", cheio);
    poe("b-fundos", curto(s.fundos), "fundos"); poe("b-consc", "Nível " + n);
    $("b-consc").querySelector("i").style.width = M.progressoNivel(s) * 100 + "%";
    var dia = f < 0.5, chave = dia + "|" + Math.round(s.felicidade / 5);
    if (ant.ceu !== chave) { ant.ceu = chave; $("ceu-ic").innerHTML = '<span style="display:flex;gap:4px">' + ic(dia ? "sol" : "lua") + Desenhos.rosto(s.felicidade) + "</span>"; $("ceu").setAttribute("aria-label", (dia ? "Dia" : "Noite") + ", felicidade " + Math.round(s.felicidade) + "%"); }
    $("ceu").querySelector("small").textContent = relogio((dia ? 0.5 - f : 1 - f) * M.DIA);
    var g0 = s.nome + "|" + s.modelo + "|" + JSON.stringify(s.bandeira);
    if (ant.grupo !== g0) { ant.grupo = g0; $("g-flag").innerHTML = s.bandeira ? Bandeira.desenho(s.bandeira) : ic("gente"); $("grupo").querySelector("b").textContent = s.nome || "Grupo do porto"; $("grupo").querySelector("small").textContent = s.modelo ? "Linha " + C.modelos[s.modelo].nome.toLowerCase() : "Ainda sem bandeira e sem linha"; }
    var o = objetivo(), k = o.t + "|" + (o.sub || "");
    if (ant.obj !== k) { ant.obj = k; $("meta").innerHTML = ic(o.ic || "exclusiva"); $("meta").appendChild(el("span", {}, [el("small", { txt: o.sub || "Próximo passo" }), el("span", { txt: o.t })])); }
    $("ir").hidden = lugarAtual === "mapa";
    var qt = Object.keys(s.up).filter(podeComprar).length; $("b-mel").classList.toggle("tem", qt > 0 && !noite()); $("b-mel").hidden = !s.conversas;
    /* luz do dia: escurece perto da metade do ciclo e clareia no fim */
    var g = 0.03, esc = f < 0.5 - g ? (f < g ? 0.5 - f / g / 2 : 0) : f < 0.5 + g ? (f - 0.5 + g) / (2 * g) : f > 1 - g ? 1 - (f - 1 + g) / g / 2 : 1;
    jogo.style.setProperty("--noite", esc.toFixed(3)); jogo.style.setProperty("--crep", (Math.sin(esc * Math.PI) * 0.42).toFixed(3));
    jogo.classList.toggle("inspirado", M.inspirado(s, M.dia(s, t)));
    etiquetas();
    camada.querySelectorAll("[data-ate]").forEach(function (e) { e.textContent = relogio(+e.dataset.ate - t); });
    camada.querySelectorAll("[data-de]").forEach(function (e) { e.style.width = Math.min(100, (t - e.dataset.de) / (e.dataset.fim - e.dataset.de) * 100) + "%"; });
  }
  /* Tocar em cada ficha do alto explica o que ela é. */
  function pTopo(k) {
    var x = C.exp.topo[k], t = tempo();
    abrirPainel(x.nome, function (c) {
      c.appendChild(el("p", { class: "grande", txt: x.oque }));
      if (k === "gente") c.appendChild(numero(num(s.militantes) + " de " + M.lugares(s), lotado() ? "Lotado: não cabe mais ninguém" : "Ainda cabem " + gente(M.lugares(s) - s.militantes), lotado() ? "ruim" : ""));
      if (k === "fundos") c.appendChild(numero(reais(s.fundos), "Próxima cotização: cerca de " + reais(previsto(t))));
      if (k === "consc") { var n = M.nivel(s), l = N.consciencia.niveis; c.appendChild(numero("Nível " + n, l[n] == null ? s.consciencia + " pontos" : s.consciencia + " pontos. Faltam " + (l[n] - s.consciencia) + " para o nível " + (n + 1))); }
      if (k === "ceu") c.appendChild(numero(noite() ? "Noite" : "Dia", "Felicidade do grupo: " + Math.round(s.felicidade) + "% · " + M.satisfacao(s), M.satisfacao(s) === "insatisfeito" ? "ruim" : ""));
      if (k === "gente") c.appendChild(livres());
      [[k === "ceu" ? "Como a felicidade muda" : "Como aumentar", x.sobe, "sobe"], [k === "ceu" ? "O que muda com a hora" : "Para que serve", x.serve, "certo"]].forEach(function (b) {
        c.appendChild(el("h3", { class: "sec", txt: b[0] })); c.appendChild(el("ul", { class: "topicos" }, b[1].map(function (p) { return el("li", {}, [el("span", { html: ic(b[2]) }), el("span", { txt: p })]); })));
      });
      c.appendChild(el("p", { class: "lembrete", txt: x.atencao }));
      if (k === "gente") c.appendChild(btn("Ver o canto de reunião", function () { pMelhorias("canto"); }, "", "canto"));
      if (k === "fundos") c.appendChild(btn("Ver as melhorias", function () { pMelhorias(); }, "", "sobe"));
    });
  }
  function numero(a, b, classe) { return el("div", { class: "numero " + (classe || "") }, [el("b", { txt: a }), el("span", { txt: b })]); }
  function previsto(t) { return Math.round(M.cotizacao(s) * (M.inspirado(s, M.dia(s, t)) ? N.inspiracao.multiplicador : 1) * (s.dobro ? N.meta_diaria.bonus_cotizacao : 1)); }
  function pGrupo() {
    abrirPainel("O grupo", function (c) {
      if (!s.nome) {
        c.appendChild(el("p", { class: "grande", txt: "O grupo ainda não tem nome, bandeira nem linha política." }));
        return c.appendChild(el("p", { class: "lembrete", txt: "Tudo isso é decidido em assembleia, quando houver " + N.escolha_do_modelo.militantes + " militantes e Consciência nível " + N.escolha_do_modelo.nivel + "." }));
      }
      c.appendChild(el("div", { class: "vitrine", html: Bandeira.desenho(s.bandeira) })); c.appendChild(el("h3", { class: "nomao", txt: s.nome }));
      c.appendChild(el("p", { css: "text-align:center;margin-bottom:12px", txt: "Linha " + C.modelos[s.modelo].nome.toLowerCase() })); c.appendChild(efeitos(s.modelo));
      c.appendChild(el("p", { class: "lembrete", txt: "Trocar o nome ou a bandeira custa " + reais(N.troca_identidade) + " do caixa do grupo. A linha não muda mais: para conhecer outra, comece outra partida." }));
      var tem = s.fundos >= N.troca_identidade;
      var b1 = btn("Mudar bandeira e nome", function () { identidade(); }, "", "lapis");
      if (!tem) { b1.disabled = true; c.appendChild(el("p", { class: "nota", txt: "Faltam " + reais(Math.ceil(N.troca_identidade - s.fundos)) + " para poder trocar." })); }
      c.appendChild(b1); c.appendChild(btn("Ver as partidas salvas", partidas, "cl", "album"));
    });
  }

  function confirmar(titulo, txt, rotulo, f) {
    var v = el("div", { class: "confirma", role: "alertdialog", "aria-label": titulo });
    var sim = btn(rotulo, function () { v.remove(); f(); }, "am");
    v.appendChild(el("div", {}, [el("h3", { txt: titulo }), el("p", { txt: txt }), sim, btn("Voltar", function () { v.remove(); }, "cl")]));
    camada.appendChild(v); sim.focus({ preventScroll: true });
  }

  /* ---- Cenas ---- */
  function medir() {
    var l = innerWidth / innerHeight >= 1.15, mudouForma = l !== larga;
    larga = l; W = l ? 1920 : 1080; H = l ? 1080 : 1920; P = PECAS[l ? "larga" : "alta"]; jogo.classList.toggle("larga", l);
    return mudouForma;
  }
  function sufixo() { return larga ? "-larga" : ""; }
  function duas(nome, classe) { return [el("img", { src: ARTE + nome + "-dia" + V, alt: "", class: classe }), el("img", { src: ARTE + nome + "-noite" + V, alt: "", class: "noite " + (classe || "") })]; }
  function liberado(id) { return id === "porto" || id === "casa" || id === "sede" || (id === "biblioteca" && M.bibliotecaAberta(s)) || (id === "escritorios" && !!s.comissao); }
  function irPara(l) { lugarAtual = l; mudaCena(); fechar(); }
  function mudaCena() {
    var d = P[lugarAtual], cena = el("div", { class: "cena c-" + lugarAtual }, duas(lugarAtual + sufixo())), mapa = lugarAtual === "mapa";
    function onde(o) { return "left:" + pct(o.x, W) + ";top:" + pct(o.y, H) + ";width:" + pct(o.w, W) + ";height:" + pct(o.h, H); }
    if (mapa) (d.sobreposicoes || []).forEach(function (o) { if (liberado(o.id)) duas("mapa" + sufixo() + "-" + o.id).forEach(function (i) { i.style.cssText = onde(o); cena.appendChild(i); }); });
    if (lugarAtual === "casa" && s.bandeira) (d.lugares || []).forEach(function (o) { var p = o.pano || (o.id === "bandeira" && d.pano); if (p) cena.appendChild(el("div", { class: "pano", css: onde(p), html: Bandeira.desenho(s.bandeira, true) })); });
    cena.appendChild(el("div", { class: "crep" }));
    if (lugarAtual === "casa" && s.boneco) cena.appendChild(el("button", { type: "button", class: "eu", css: d.eu ? onde(d.eu) : null, "aria-label": "Seu boneco: abrir o guarda-roupa", html: MAIS.boneco(s.boneco), clique: guardaRoupa }));
    function caixa(o, classe, f, filhos) { cena.appendChild(el("button", { type: "button", class: classe, "data-lug": o.id, "aria-label": o.rotulo, clique: f, css: onde(o) }, filhos)); }
    var teto = larga ? 185 : 330, borda = larga ? 90 : 130;
    function etiqueta(id, o, classe, x, y) { cena.appendChild(el("span", { class: "et " + classe, "data-et": id, "aria-hidden": "true", css: "left:" + pct(Math.max(borda, Math.min(W - borda, x)), W) + ";top:" + pct(Math.max(y, teto), H), txt: o.rotulo })); }
    (d.lugares || []).forEach(function (o) {
      caixa(o, "lug", function () { tocar(o.id, o); });
      if (!mapa) etiqueta(o.id, o, "", o.ex || o.x + o.w / 2, (o.pano ? o.pano.y + o.pano.h + 74 : o.ey || o.y) - 8);
      else if (liberado(o.id)) cena.appendChild(el("span", { class: "marca", "data-et": o.id, "aria-hidden": "true", css: "left:" + pct(o.ex || o.x + o.w / 2, W) + ";top:" + pct(Math.max(teto, o.ey || o.y), H) }));
    });
    (d.pessoas || []).forEach(function (o, i) {
      var b = lugarAtual + "-" + o.id, q = [];
      ["1", "2"].forEach(function (k) { q.push(el("img", { src: ARTE + b + "-dia-" + k + V, alt: "", class: "q" + k })); q.push(el("span", { class: "noite", css: "position:absolute;inset:0" }, el("img", { src: ARTE + b + "-noite-" + k + V, alt: "", class: "q" + k }))); });
      q.forEach(function (e) { e.style.animationDelay = -i * 0.6 + "s"; e.querySelectorAll("img").forEach(function (m) { m.style.animationDelay = -i * 0.6 + "s"; }); });
      caixa(o, "pes", function () { conversa(o); }, q);
      etiqueta("p:" + o.id, o, "p", o.x + o.w / 2, o.y - 6);
    });
    palco.textContent = ""; palco.appendChild(cena); etiquetas();
    $("fundo").style.backgroundImage = "url(" + ARTE + lugarAtual + sufixo() + "-dia" + V + ")";
  }
  function guardaRoupa() { painel = { fala: true }; MAIS.criar(function () { mudaCena(); fechar(); }, fechar); }
  function etiquetas() {
    var fecha = lugarAtual === "mapa" && noite();
    palco.querySelectorAll("[data-et]").forEach(function (e) {
      var id = e.dataset.et, a = alerta(id), tem = e.querySelector(".n"), k = lugarAtual !== "mapa" && MELHORIA_DE[id], n = k ? s.up[k] : 0, nv = e.querySelector(".nv");
      if (a && !tem) e.appendChild(el("span", { class: "n", txt: "!" })); else if (!a && tem) tem.remove();
      if (n) { if (!nv) nv = e.appendChild(el("span", { class: "nv" })); if (nv.textContent !== "nv " + n) nv.textContent = "nv " + n; }
      if (e.classList.contains("marca")) { var f = fecha && !M.funciona(s, id, tempo()), z = e.querySelector(".fechado"); if (f && !z) e.appendChild(el("span", { class: "fechado", html: ic("lua") + "<span>Abre de manhã</span>" })); else if (!f && z) z.remove(); }
    });
  }
  function podeComprar(k) { var x = M.melhoria(s, k); return !!x && !x.falta; }
  function alerta(id) {
    var t = tempo();
    if (id.slice(0, 2) === "p:") return lugarAtual !== "sede" && t >= s.conversa_em && !lotado() && primeiroDaFila() === id.slice(2);
    if (id === "mural") return podeComprar("mural") || (s.up.mural > 0 && !s.panfletagem && !M.podePanfletar(s));
    if (id === "cozinha") return podeComprar("caixinha") || !s.rifas.length && N.rifas.some(function (r, i) { return !M.podeRifa(s, i); });
    if (id === "vestiario") return podeComprar("canto");
    if (id === "armazem") return podeComprar("exclusiva");
    if (id === "mesa" || id === "estudo") return podeComprar("estudo") || M.podeAssembleia(s) || (!s.comissao && M.comissao(s).pronta) || !!livre();
    if (id === "revisao") return falta5();
    if (id === "caderno") return falta5() || (!!livre() && !(s.trechos[livre().id] || {}).lido);
    if (id === "cama") return noite();
    if (id === "porto") return !noite() && ["mural", "cozinha", "vestiario", "armazem", "mesa"].some(alerta);
    if (id === "biblioteca") return M.bibliotecaAberta(s) && (falta5() || (noite() && !!livre()));
    if (id === "casa") return noite();
    if (id === "escritorios") return !!s.comissao && !s.vistas.entregou && !noite();
    return false;
  }
  function falta5() { return M.revisao(s, tempo()).feitas < N.meta_diaria.perguntas && M.filaRevisao(s).length > 0; }
  function primeiroDaFila() { var l = (P[lugarAtual].pessoas || []); return l.length ? l[s.conversas % l.length].id : ""; }

  /* ---- Dia e noite ---- */
  /* Quando anoitece e o jogador está no porto, o Salomão chama para casa. Nunca interrompe uma conversa ou uma formação. */
  function turno() {
    if (!s || painel || parado) return;
    var n = noite(); Som.trilha(n ? "noite" : "dia");
    if (!n || M.funciona(s, lugarAtual, tempo())) { if (n && lugarAtual === "mapa" && s.vistas.f_porto && !s.vistas.f_primeira_noite) salomao("primeira_noite", function () { irPara("casa"); }, "Ir para casa"); return; }
    anoiteceu();
  }
  function anoiteceu() {
    if (!s.vistas.f_primeira_noite) return salomao("primeira_noite", function () { irPara("casa"); }, "Ir para casa");
    var op = [["Ir para casa", function () { irPara("casa"); }]];
    if (M.bibliotecaAberta(s)) op.push(["Ir para a biblioteca", function () { irPara("biblioteca"); }, "cl"]);
    op.push(["Ver o mapa", function () { irPara("mapa"); }, "cl"]);
    fala("salomao", "Salomão", C.falas.noite[0], op);
  }
  function pDormir() {
    if (!noite()) return aviso("Ainda é dia. O porto está aberto!", "sol");
    abrirPainel("Dormir", function (c) {
      c.appendChild(el("ul", { class: "linhas" }, [["Falta para amanhecer", el("b", { "data-ate": tempo() + (1 - M.fase(s, tempo())) * M.DIA })], ["Cotização de manhã", el("b", { txt: "cerca de " + reais(previsto(tempo())) })],
        ["Panfletagem", el("b", { txt: s.panfletagem ? (lotado() ? "grupo lotado" : "ligada") : "desligada" })]].map(function (l) { return el("li", {}, [el("span", { txt: l[0] }), l[1]]); })));
      c.appendChild(btn("Dormir até amanhecer", dormir, "", "lua"));
    }, "cama"); pintar();
  }
  function dormir() {
    limpar(); painel = { fala: true };
    var v = el("div", { class: "sono" }, el("span", { txt: "Z z z" })); camada.appendChild(v);
    setTimeout(function () { M.dormir(s, tempo()); passar(); mudou(); pintar(); }, 1300);
    setTimeout(function () { fechar(); }, 2300);
  }

  /* ---- Próximo passo: sempre diz o que fazer e por quê ---- */
  function proximoTrecho() { return C.trechos.filter(function (t) { return !(s.trechos[t.id] || {}).pronto; })[0]; }
  function livre() { var p = proximoTrecho(); return p && tempo() >= ((s.trechos[p.id] || {}).trava || 0) ? p : null; }
  function noPorto(f) { return function () { if (!M.funciona(s, "porto", tempo())) return anoiteceu(); if (lugarAtual !== "porto") irPara("porto"); f(); }; }
  function objetivo() {
    var t = tempo(), p = proximoTrecho(), pl = livre(), x = M.comissao(s), g = x.itens[2], d = x.itens[3], canto = M.melhoria(s, "canto");
    if (!s.vistas.f_porto) return { t: "Entre no porto", sub: "É lá que o grupo se reúne", ic: "porto", f: function () { if (lugarAtual !== "mapa") irPara("mapa"); tocar("porto"); } };
    if (s.modelo && !s.nome) return { t: "Escolha nome e bandeira", sub: "O grupo precisa de uma cara", ic: "exclusiva", f: function () { identidade(true); } };
    if (s.vistas.entregou) return { t: "Prólogo concluído!", sub: s.nome, ic: "exclusiva", f: fimDoPrologo };
    if (noite()) {
      if (pl && M.bibliotecaAberta(s)) return { t: "Estude: " + pl.titulo, sub: "A biblioteca abre de noite", ic: "livro", f: function () { if (lugarAtual !== "biblioteca") irPara("biblioteca"); ler(pl.id); } };
      if (pl && !(s.trechos[pl.id] || {}).lido) return { t: "Adiante a leitura em casa", sub: "De manhã é só responder", ic: "livro", f: function () { if (lugarAtual !== "casa") irPara("casa"); ler(pl.id); } };
      if (falta5()) return { t: "Faça a revisão diária", sub: "Rende cotização em dobro", ic: "livro", f: function () { if (lugarAtual === "mapa") irPara("casa"); revisar(); } };
      return { t: "Durma até amanhecer", sub: "O porto abre de manhã", ic: "lua", f: function () { if (lugarAtual !== "casa") irPara("casa"); pDormir(); } };
    }
    if (lugarAtual === "casa") return { t: "Volte para o porto", sub: "Já é dia: o pessoal está lá", ic: "sol", f: function () { irPara("porto"); } };
    if (!s.total.recrutados && !s.up.mural) return { t: "Puxe conversa com um colega", sub: "É conversando que o grupo cresce", ic: "gente", f: noPorto(function () { fechar(); aviso("Toque em quem está com o sinal amarelo.", "gente"); }) };
    if (!s.up.mural) return { t: "Monte o mural", sub: "Para falar com o porto inteiro", ic: "mural", f: noPorto(pMural) };
    if (!s.panfletagem && s.militantes < N.tarefas.panfletagem) return { t: "Chegue a " + N.tarefas.panfletagem + " militantes", sub: "Para poder panfletar: converse", ic: "gente", f: noPorto(function () { fechar(); aviso("Toque em quem está com o sinal amarelo.", "gente"); }) };
    if (!s.panfletagem && !M.podePanfletar(s)) return { t: "Inicie a panfletagem, no mural", sub: "Traz gente todo amanhecer", ic: "panfleto", f: noPorto(pMural) };
    if (s.comissao) return { t: "Entregue a pauta nos Escritórios", sub: "É para isso que o grupo se formou", ic: "pauta", f: function () { irPara("mapa"); entrega(); } };
    if (M.podeAssembleia(s)) return { t: "Chame a assembleia na mesa", sub: "O grupo vai escolher sua linha", ic: "gente", f: noPorto(assembleia) };
    if (x.pronta) return { t: "Forme a comissão de fábrica!", sub: "Está tudo pronto", ic: "pauta", f: noPorto(pMesa) };
    if (lotado() && canto && !canto.falta) return { t: "Melhore o canto de reunião", sub: "Lotou: não cabe mais gente", ic: "canto", f: noPorto(pVestiario) };
    if (pl) return { t: "Estude: " + pl.titulo, sub: "Estudo aumenta a Consciência", ic: "livro", f: noPorto(function () { ler(pl.id); }) };
    if (!s.modelo) return { t: s.militantes < N.escolha_do_modelo.militantes ? "Chegue a " + N.escolha_do_modelo.militantes + " militantes" : "Chegue ao nível " + N.escolha_do_modelo.nivel + " de Consciência", sub: "Para fazer a primeira assembleia", ic: "gente", f: noPorto(function () { fechar(); }) };
    if (p) return { t: "Converse enquanto espera", sub: "O trecho volta em " + relogio(s.trechos[p.id].trava - t), ic: "relogio", f: noPorto(function () { fechar(); }) };
    if (g.tem < g.pede && lotado()) return { t: "Junte " + reais(canto.custo) + " para o canto", sub: "Lotou: não cabe mais gente", ic: "canto", f: noPorto(pVestiario) };
    if (g.tem < g.pede) return { t: "Faltam " + (g.pede - g.tem) + " militantes", sub: "Para a comissão de fábrica", ic: "gente", f: noPorto(pMesa) };
    if (d.tem < d.pede) return { t: "Junte " + reais(d.pede) + " de fundo", sub: "Para a comissão de fábrica", ic: "moeda", f: noPorto(pMesa) };
    return { t: "Suba para o nível " + x.itens[1].pede, sub: "Faça a revisão diária", ic: "livro", f: function () { if (M.bibliotecaAberta(s)) irPara("biblioteca"); pRevisao(); } };
  }

  /* ---- Toques ---- */
  function tocar(id, o) {
    if (lugarAtual === "mapa") {
      var nome = o ? o.rotulo : "";
      if (id === "biblioteca" && !liberado(id)) return aviso("Biblioteca: abre no nível " + N.abre.biblioteca_nivel + " de Consciência.", "cadeado");
      if (id === "escritorios" && !liberado(id)) return aviso("Escritórios: abrem quando a comissão de fábrica estiver formada.", "cadeado");
      if (!liberado(id)) return aviso(nome + ": fechado por enquanto. Abre nos próximos capítulos.", "cadeado");
      if (!M.funciona(s, id, tempo())) { if (id === "porto") return anoiteceu(); return aviso(nome + ": fechado à noite. Abre de manhã.", "lua"); }
      if (id === "escritorios") return s.vistas.entregou ? aviso("A pauta foi entregue. O capítulo 1 vem aí.", "pauta") : entrega();
      irPara(id); mudou();
      if (id === "porto" && !s.vistas.f_porto) salomao("porto", function () { passeioPorto(function () { manhaCheia(); salomao("primeira_conversa", fechar, "Certo"); }); }, "Mostrar o porto");
      if (id === "casa" && !s.vistas.f_casa) salomao("casa", fechar, "Certo");
      if (id === "sede" && !s.vistas.f_sede) { conta.convite = agoraReal(); salomao("sede", fechar, "Vou olhar"); }
      return;
    }
    ({ mural: pMural, mesa: pMesa, cozinha: pCozinha, vestiario: pVestiario, armazem: pArmazem, quadro: pQuadro, guardaroupa: guardaRoupa, loja: SEDE.loja, apoiase: SEDE.apoia, estudio: SEDE.estudio, redacao: SEDE.redacao, sugestoes: SEDE.sugestoes, provador: SEDE.provador, livros: pLivros, revisao: pRevisao, glossario: pGlossario, estudo: pMesa, cama: pDormir, caderno: pCaderno, bandeira: function () { if (s.nome) identidade(); else pGrupo(); } }[id] || function () {})();
  }

  /* ---- Conversa: 3 ou 4 trocas. Quem é ouvido entra; quem fica em dúvida já começa melhor na próxima. ---- */
  function conversa(o) {
    if (lugarAtual === "sede") return salomao("sede_volta", fechar, "Valeu", true);
    var t = tempo();
    if (t < s.conversa_em) return aviso("O pessoal está ocupado. Volte em " + relogio(s.conversa_em - t) + ".", "relogio");
    if (lotado()) return fala("salomao", "Salomão", C.falas.lotado[1], [["Ver como aumentar", function () { pMelhorias("canto"); }], ["Conversar mesmo assim", function () { conversar(o); }, "cl"]], { nota: "Grupo lotado: " + num(s.militantes) + " de " + M.lugares(s) + ". Conversar ainda anima o pessoal, mas ninguém entra." });
    conversar(o);
  }
  function conversar(o) {
    var minhas = C.conversas.filter(function (c) { return c.quem === o.id; }), k = "c2_" + o.id, n = s.vistas[k] || 0, c = minhas[n % minhas.length], i = 0, pontos = 0, max = 0, antes = "", ruins = [], ultima = 2;
    if (!c) return;
    function topo() {
      var b = el("div", { class: "bolas", role: "img", "aria-label": "Conversa " + (i + 1) + " de " + c.passos.length });
      c.passos.forEach(function (_, j) { b.appendChild(el("i", { class: ruins[j] ? "r" : j < i ? "s" : j === i ? "a" : "" })); });
      return el("div", { class: "topo" }, [el("span", { class: "humor", html: Desenhos.rosto(max ? (pontos + (s.duvida[o.id] || 0) >= max * 0.7 ? 80 : pontos >= max * 0.4 ? 55 : 30) : 55) }), b, botaoX()]);
    }
    (function passo() {
      var p = c.passos[i];
      fala(o.id, o.rotulo, p.fala, mistura(p.opcoes).map(function (op) {
        return [op.t, function () { pontos += op.p; max += 2; antes = op.r; ultima = op.p; ruins[i] = op.p === 0; i++; if (i < c.passos.length) passo(); else fim(); }, "op"];
      }), { antes: antes, topo: topo(), ruim: ultima === 0, eu: true });
    })();
    function fim() {
      var r = M.conversar(s, o.id, pontos, max, tempo()); if (!r) return fechar();
      s.vistas[k] = n + 1; mudou();
      var info = { sim: r.entrou ? ["b", r.entrou > 1 ? "Entraram " + gente(r.entrou) + "!" : "Entrou 1 pessoa!", r.entrou > 1 ? "Conversa perfeita: a pessoa trouxe mais gente." : "Mais felicidade e mais uma cotização por dia."] : ["r", "Convenceu, mas não coube", "O grupo está lotado. Melhore o canto de reunião, no vestiário."],
        quase: ["d", "Ficou em dúvida", "Na próxima conversa com essa pessoa, você começa em vantagem."], nao: ["r", "Não foi desta vez", "Espere um minuto e meio e tente de outro jeito."] }[r.resultado];
      Som.efeito(r.entrou ? "gente" : "toque");
      var cx = fala(o.id, o.rotulo, c[r.resultado], [[r.resultado === "sim" ? "Combinado" : "Entendi", function () {
        if (r.entrou && lotado()) avisaLotou();
        if (r.resultado === "sim" && !s.vistas.f_depois_conversa) salomao("depois_conversa", function () { salomao("mural", function () { if (lugarAtual === "porto" && !s.up.mural && !noite()) pMural(); else fechar(); }, "Ver o mural"); });
        else if (r.resultado === "quase" && !s.vistas.f_conversa_duvida) salomao("conversa_duvida", fechar, "Certo");
        else if (r.resultado === "nao" && !s.vistas.f_conversa_ruim) salomao("conversa_ruim", fechar, "Certo");
        else if (lotado() && !s.vistas.f_lotado) salomao("lotado", fechar, "Certo");
        else fechar();
      }]], { antes: antes, ruim: r.resultado === "nao" || ultima === 0 });
      cx.querySelector(".acoes").prepend(el("div", { class: "res " + info[0], role: "status" }, [el("b", { txt: info[1] }), el("span", { txt: info[2] })])); pintar();
    }
  }

  /* ---- Melhorias: área própria, com o antes e o depois ---- */
  function comparar(k) {
    var d = JSON.parse(JSON.stringify(s)); d.up[k]++;
    function l(nome, f, v) { return [nome, v(f(s)), v(f(d))]; }
    var h = function (n) { return n + " h"; };
    if (k === "mural") return [l("Pessoas por dia, na panfletagem", s.up.mural ? M.panfletagem : function (x) { return x.up.mural ? M.panfletagem(x) : 0; }, dec)];
    if (k === "caixinha") return [l("Cotização a cada amanhecer", M.cotizacao, function (n) { return n < 20 ? "R$ " + dec(n) : reais(Math.round(n)); })];
    if (k === "estudo") return [l("Consciência por acerto", M.ganhoAcerto, num)];
    if (k === "canto") return [l("Lugares no grupo", M.lugares, num), l("Rende com o jogo fechado", M.horasFora, h)];
    return [{ leninista: l("Pessoas por dia, na panfletagem", M.panfletagem, dec), anarquista: l("Rende com o jogo fechado", M.horasFora, h), "social-democrata": l("Custo da comissão de fábrica", function (x) { return M.comissao(x).custo; }, reais) }[s.modelo]];
  }
  function melhoria(k, onde) {
    var x = M.melhoria(s, k), e = C.exp.melhorias[k], max = x.falta === "max", pinos = el("span", { class: "pinos", role: "img", "aria-label": "Nível " + x.nivel + " de " + x.maximo });
    for (var i = 0; i < x.maximo; i++) pinos.appendChild(el("i", { class: i < x.nivel ? "s" : "" }));
    var fora = !onde && noite(), rot = max ? "No máximo" : x.falta === "nivel" ? "Pede Consciência nível " + x.pede : x.falta === "fundos" ? reais(x.custo) + " (faltam " + reais(Math.ceil(x.custo - s.fundos)) + ")" : fora ? reais(x.custo) + " (só de dia, no porto)" : (x.nivel ? "Melhorar por " : "Montar por ") + reais(x.custo);
    var b = btn(rot, function () {
      var antes = comparar(k); if (!M.comprar(s, k)) return;
      mudou();
      destaque({ ic: k, titulo: x.nome + ": nível " + s.up[k], linhas: antes.map(function (l) { return [l[0], l[1] + " → " + l[2]]; }), som: "melhoria", tipo: "festa" });
      if (k === "mural" && s.up.mural === 1) return salomao("panfletagem", function () { pMural(); }, "Ver a panfletagem");
      refazPainel(); pintar();
    }, "am", x.falta || fora ? (x.falta === "nivel" ? "cadeado" : null) : "sobe");
    if (x.falta || fora) b.disabled = true;
    return el("section", { class: "mel" + (x.falta || fora ? "" : " pode"), "data-mel": k }, [el("div", { class: "fita" }, [el("span", { html: ic("sobe") }), el("span", { txt: onde ? "Melhoria" : "Melhoria · " + e.onde })]),
      el("div", { class: "cabm" }, [el("span", { class: "ico", html: ic(k) }), el("span", {}, [el("h3", { txt: x.nome }), pinos])]),
      el("p", { txt: typeof e.faz === "string" ? e.faz : e.faz[s.modelo] }),
      el("div", { class: "ad" }, max ? comparar(k).map(function (l) { return el("div", { class: "l" }, [el("small", { txt: l[0] }), el("b", { txt: l[1] })]); }) : comparar(k).map(function (l) { return el("div", { class: "l" }, [el("small", { txt: l[0] }), el("span", { class: "a" }, [el("i", { txt: "agora" }), el("b", { txt: l[1] })]), el("span", { class: "s", "aria-hidden": "true", txt: "→" }), el("span", { class: "d" }, [el("i", { txt: "depois" }), el("b", { txt: l[2] })])]); })), b]);
  }
  function pMelhorias(foco) {
    abrirPainel("Melhorias", function (c) {
      ["mural", "caixinha", "canto", "estudo", "exclusiva"].forEach(function (k) {
        if (k === "exclusiva" && !s.modelo) return c.appendChild(cartao("cadeado", "Melhoria exclusiva", "Aparece depois da assembleia. Cada linha política tem a sua."));
        c.appendChild(melhoria(k));
      });
    }, "melhorias");
    if (typeof foco === "string") { var e = camada.querySelector('[data-mel="' + foco + '"]'); if (e) e.scrollIntoView({ block: "center" }); }
  }
  function cartao(icone, titulo, texto, resto) { return el("div", { class: "cartao" }, [el("div", { class: "ico", html: ic(icone) }), el("div", {}, [el("h3", { txt: titulo }), el("p", { txt: texto })]), resto && resto.acao]); }

  var INSATISFEITO = "O grupo está insatisfeito e não cumpre tarefa. Converse com os colegas ou estude para animar o pessoal.";
  function livres() { return numero(num(M.disponiveis(s)) + " livres", M.ocupados(s) ? num(M.ocupados(s)) + " em tarefa · grupo " + M.satisfacao(s) : "Ninguém em tarefa · grupo " + M.satisfacao(s), M.satisfacao(s) === "insatisfeito" ? "ruim" : ""); }
  function pMural() {
    abrirPainel("Mural", function (c) {
      if (s.up.mural) {
        var pode = M.podePanfletar(s), b = btn(s.panfletagem ? "Encerrar panfletagem" : "Iniciar panfletagem (" + N.tarefas.panfletagem + " militantes)", function () { s.panfletagem = !s.panfletagem; mudou(); aviso(s.panfletagem ? "O grupo saiu para panfletar" : "Panfletagem encerrada", "panfleto"); refazPainel(); pintar(); }, s.panfletagem ? "cl" : "am", "panfleto");
        if (pode) b.disabled = true;
        c.appendChild(livres());
        if (pode === "satisfacao") c.appendChild(el("p", { class: "lembrete ruim", txt: INSATISFEITO }));
        if (pode === "ocupados") c.appendChild(el("p", { class: "lembrete ruim", txt: s.militantes < N.tarefas.panfletagem ? "A panfletagem precisa de " + N.tarefas.panfletagem + " militantes. Converse com os colegas para trazer mais gente." : "Faltam militantes livres. Espere uma tarefa terminar ou traga mais gente." }));
        if (s.panfletagem && M.satisfacao(s) === "insatisfeito") c.appendChild(el("p", { class: "lembrete ruim", txt: INSATISFEITO + " Enquanto isso, ninguém chega pela panfletagem." }));
        c.appendChild(cartao("panfleto", s.panfletagem ? "Panfletagem na rua" : "Panfletagem parada", "O grupo entrega panfletos na porta do porto. Chegam cerca de " + dec(M.panfletagem(s)) + " pessoas a cada amanhecer, até com o jogo fechado.", { acao: b }));
        if (lotado()) c.appendChild(el("p", { class: "lembrete ruim", txt: "O grupo está lotado: quem chegar pela panfletagem vai embora. Melhore o canto de reunião, no vestiário." }));
      }
      c.appendChild(melhoria("mural", true));
    }, "mural");
  }
  function pVestiario() {
    abrirPainel("Vestiário", function (c) {
      c.appendChild(numero(num(s.militantes) + " de " + M.lugares(s), lotado() ? "Lotado: não cabe mais ninguém" : "Ainda cabem " + gente(M.lugares(s) - s.militantes), lotado() ? "ruim" : ""));
      c.appendChild(melhoria("canto", true));
    }, "vestiario");
  }
  function pArmazem() {
    abrirPainel("Armazém", function (c) {
      if (s.modelo) return c.appendChild(melhoria("exclusiva", true));
      c.appendChild(cartao("cadeado", "Um espaço vazio", "Primeiro o grupo escolhe a linha política, em assembleia."));
    }, "armazem");
  }
  function militantes(n) { return n + (n === 1 ? " militante" : " militantes"); }
  function andamento(r) { return el("div", { class: "larga-toda" }, [el("div", { class: "barrinha" }, el("i", { "data-de": r.comeco, "data-fim": r.fim })), el("p", { css: "text-align:right;margin-top:4px" }, ["Falta ", el("span", { "data-ate": r.fim })])]); }
  function emAndamento(r) { var x = N.rifas[r.i]; return cartao("rifa", "Rifa: " + x.nome, militantes(x.ocupa) + ". No fim, entram " + reais(x.arrecada) + ".", { acao: andamento(r) }); }
  function pCozinha() {
    abrirPainel("Cozinha", function (c) {
      c.appendChild(livres());
      if (s.rifas.length) { c.appendChild(el("h3", { class: "sec", txt: "Rifas na rua" })); s.rifas.forEach(function (r) { c.appendChild(emAndamento(r)); }); }
      c.appendChild(el("h3", { class: "sec", txt: "Fazer uma rifa" }));
      N.rifas.forEach(function (r, i) {
        var f = M.podeRifa(s, i), falta = r.ocupa - M.disponiveis(s), txt = { satisfacao: "O grupo está insatisfeito", ocupados: falta === 1 ? "Falta 1 militante livre" : "Faltam " + falta + " militantes livres", mural: "Precisa do mural para divulgar", militantes: "Precisa de " + militantes(r.ocupa), fundos: "Faltam " + reais(Math.ceil(r.custo - s.fundos)) }[f];
        var b = btn(f ? txt : "Iniciar rifa (" + militantes(r.ocupa) + ")", function () { if (M.rifar(s, i, tempo())) { mudou(); Som.efeito("toque"); aviso("Rifa na rua!", "rifa"); refazPainel(); pintar(); } }, "am", f ? null : "rifa"); if (f) b.disabled = true;
        c.appendChild(cartao("rifa", r.nome, C.exp.rifas[i], { acao: el("div", { class: "larga-toda" }, [el("div", { class: "conta" }, [["Custa", reais(r.custo)], ["Entram", reais(r.arrecada)], ["Sobram", reais(r.arrecada - r.custo)], ["Demora", dec(M.minutosRifa(s, i, tempo())) + " min"]].map(function (v) { return el("span", { class: v[0] === "Sobram" ? "bom" : "" }, [el("small", { txt: v[0] }), el("b", { txt: v[1] })]); })), b]) }));
      });
      c.appendChild(melhoria("caixinha", true));
    }, "cozinha");
    pintar();
  }
  /* Quadro de organização: tarefas, gente livre e as contas do grupo */
  function pQuadro() {
    abrirPainel("Quadro de organização", function (c) {
      var t = tempo(), li = function (a, b, k) { return el("li", { class: k }, [el("span", { txt: a }), typeof b === "string" ? el("b", { txt: b }) : b]); };
      c.appendChild(livres());
      c.appendChild(el("h3", { class: "sec", txt: "Tarefas em andamento" }));
      if (!s.panfletagem && !s.rifas.length) c.appendChild(el("p", { class: "nota", txt: "Nenhuma por enquanto. A panfletagem começa no mural, e as rifas, na cozinha." }));
      if (s.panfletagem) c.appendChild(cartao("panfleto", "Panfletagem", militantes(N.tarefas.panfletagem) + ". Chegam cerca de " + dec(M.panfletagem(s)) + " pessoas a cada amanhecer. Vai até o grupo encerrar."));
      s.rifas.forEach(function (r) { c.appendChild(emAndamento(r)); });
      if (s.up.mural) c.appendChild(el("div", { class: "dois" }, [btn("Mural", pMural, "cl", "mural"), btn("Cozinha", pCozinha, "cl", "rifa")]));
      c.appendChild(el("h3", { class: "sec", txt: "Balanço do grupo" }));
      c.appendChild(el("ul", { class: "linhas" }, [
        li("Militantes", num(s.militantes) + " de " + M.lugares(s)), li("Próxima cotização", el("b", { "data-ate": t + (1 - M.fase(s, t)) * M.DIA })), li("Valor previsto", reais(previsto(t))), li("Felicidade do grupo", Math.round(s.felicidade) + "%"),
        li("Rende com o jogo fechado", M.horasFora(s) + " h")]));
      if (M.inspirado(s, M.dia(s, t))) c.appendChild(cartao("raio", "Dia inspirado!", "Cotização e panfletagem valem o dobro, e as rifas correm mais rápido."));
      if (s.dobro) c.appendChild(cartao("exclusiva", "Meta cumprida", s.dobro > 1 ? "As próximas " + s.dobro + " cotizações valem o dobro." : "A próxima cotização vale o dobro."));
      c.appendChild(el("h3", { class: "sec", txt: "O que aconteceu" }));
      if (!s.diario.length) c.appendChild(el("p", { class: "nota", txt: "As novidades do grupo aparecem aqui." }));
      else c.appendChild(el("ul", { class: "linhas diario" }, s.diario.map(function (d) { return el("li", {}, [el("span", { html: ic(d.ic) }), el("span", { txt: d.txt }), el("small", { txt: t - d.t < MIN ? "agora" : "há " + duracao(t - d.t) })]); })));
    }, "quadro");
    pintar();
  }

  /* ---- Mesa do grupo: estudo, assembleia e comissão ---- */
  function pMesa() {
    var bib = lugarAtual === "biblioteca";
    abrirPainel(bib ? "Estudo em grupo" : "Mesa do grupo", function (c) {
      var t = tempo(), prox = proximoTrecho();
      if (M.podeAssembleia(s)) c.appendChild(cartao("gente", "Assembleia", "O grupo cresceu. Que organização vamos ser?", { acao: btn("Chamar a assembleia", assembleia, "", "gente") }));
      if (!s.comissao && M.comissao(s).pronta) c.appendChild(cartao("pauta", "Comissão de fábrica", "Está tudo pronto.", { acao: btn("Formar por " + reais(M.comissao(s).custo), formar, "", "pauta") }));
      c.appendChild(el("h3", { class: "sec", txt: "Estudar: " + C.exp.livro.titulo }));
      var tr = el("div", { class: "trilha" });
      C.trechos.forEach(function (x, i) {
        var e = s.trechos[x.id] || {}, vez = prox && prox.id === x.id, preso = vez && t < (e.trava || 0);
        var b = el("button", { type: "button", class: e.pronto ? "feito" : vez && !preso ? "vez" : "", "aria-label": "Trecho " + (i + 1) + ": " + x.titulo + (e.pronto ? ", estudado" : ""), clique: function () { ler(x.id); } }, [el("span", { txt: i + 1 }), el("span", { html: ic(e.pronto ? "certo" : preso ? "relogio" : vez ? "livro" : "cadeado") })]);
        if (!e.pronto && !vez) b.disabled = true;
        tr.appendChild(b);
      });
      c.appendChild(tr);
      if (prox) {
        var e = s.trechos[prox.id] || {};
        if (t < (e.trava || 0)) c.appendChild(el("p", { class: "lembrete" }, ["“" + prox.titulo + "” descansa por ", el("b", { "data-ate": e.trava }), ". Dá para reler enquanto isso."]));
        else c.appendChild(btn((e.lido ? "Continuar: " : "Estudar: ") + prox.titulo, function () { ler(prox.id); }, "", "livro"));
      }
      if (s.modelo && !s.comissao) {
        c.appendChild(el("h3", { class: "sec", txt: "Formar a comissão de fábrica" })); c.appendChild(el("p", { class: "nota", txt: C.exp.comissao }));
        c.appendChild(el("ul", { class: "linhas" }, M.comissao(s).itens.map(function (i) { var ok = i.tem >= i.pede, v = i.dinheiro ? reais : num; return el("li", { class: ok ? "ok" : "" }, [el("span", { txt: i.nome }), el("b", { txt: ok ? "✓ " + v(i.pede) : v(i.tem) + " de " + v(i.pede) })]); })));
      }
      c.appendChild(melhoria("estudo", true));
    }, bib ? "estudo" : "mesa");
    pintar();
  }

  /* ---- Leitura ---- */
  function folha(topo, corpo, pe) {
    painel = { folha: true }; guardaCartaz(); avisos.textContent = ""; limpar();
    camada.appendChild(el("section", { class: "folha", role: "dialog", "aria-modal": "true" }, el("div", {}, [topo, corpo, pe])));
  }
  function botaoX(f) { return el("button", { type: "button", class: "x", "aria-label": "Fechar", html: ic("fecha"), clique: f || fechar }); }
  function comGlossario(x, abre) {
    var falta = x.glossario.slice();
    return x.texto.map(function (p) {
      var no = el("p"), resto = p;
      for (;;) {
        var melhor = null, pos = 1e9;
        falta.forEach(function (g) { var i = resto.indexOf(g.achar); if (i >= 0 && i < pos) { pos = i; melhor = g; } });
        if (!melhor) break;
        no.appendChild(document.createTextNode(resto.slice(0, pos)));
        (function (g) { no.appendChild(el("button", { type: "button", class: "gl", txt: g.achar, clique: function () { abre(g); } })); })(melhor);
        resto = resto.slice(pos + melhor.achar.length); falta.splice(falta.indexOf(melhor), 1);
      }
      no.appendChild(document.createTextNode(resto)); return no;
    });
  }
  /* As perguntas são feitas com o grupo: no porto (de dia) ou na biblioteca. Em casa dá para adiantar a leitura. */
  function comGrupo() { return lugarAtual === "biblioteca" || (lugarAtual === "porto" || lugarAtual === "mapa") && !noite(); }
  function ler(id) {
    if (!s.vistas.f_primeiro_trecho) return salomao("primeiro_trecho", function () { ler(id); }, "Abrir o livro");
    var x = trechoDe(id), e = M.trecho(s, id), chegou = performance.now(), i = C.trechos.indexOf(x), t = tempo();
    var palavras = x.texto.join(" ").split(/\s+/).length, minimo = palavras / 400 * MIN;
    var dica = el("div", { "aria-live": "polite" });
    function mostra(g) { dica.textContent = ""; dica.appendChild(el("div", { class: "dica" }, [el("b", { txt: g.termo + ": " }), g.texto])); }
    function calma(depois) {
      if (!e.lido && performance.now() - chegou < minimo) return fala("salomao", "Salomão", "O foco do jogo é aprender enquanto se diverte, você está aprendendo ou só pulando tudo?", [["Vou ler com calma", function () { ler(id); }], ["Já li, pode seguir", function () { e.lido = 1; depois(); }, "cl"]]);
      e.lido = 1; depois();
    }
    var ir;
    if (e.pronto) ir = btn("Fechar", fechar, "cl");
    else if (t < e.trava) { ir = btn("", function () {}); ir.disabled = true; ir.lastChild.appendChild(document.createTextNode("Formação em ")); ir.lastChild.appendChild(el("span", { "data-ate": e.trava })); }
    else if (!comGrupo()) ir = e.lido ? btn("Fechar", fechar, "cl") : btn("Terminei de ler", function () { calma(function () { mudou(); fechar(); aviso("Leitura adiantada! As perguntas são com o grupo, no porto" + (M.bibliotecaAberta(s) ? " ou na biblioteca." : ", de manhã."), "livro"); }); }, "", "certo");
    else ir = btn("Responder com o grupo", function () { calma(comecar); }, "", "gente");
    function comecar() { mudou(); salomao("formacao", function () { formacao(id); }, "Bora"); }
    folha(el("div", { class: "topo" }, [el("span", { txt: C.exp.livro.titulo + " · Trecho " + (i + 1) }), botaoX()]),
      el("div", { class: "rola" }, [el("h1", { txt: x.titulo }), el("div", { class: "obra" }, comGlossario(x, mostra)), x.nota ? el("p", { class: "nota", css: "margin-top:16px", txt: x.nota }) : null]),
      el("div", { class: "pe" }, [dica, btn("Explica pra mim", function () { fala(x.autor, x.autor === "marx" ? "Marx explica" : "Engels explica", x.fala, [["Voltar ao texto", function () { ler(id); }]], { nota: "Fala criada para o jogo. Não é citação." }); }, "am autor"), ir]));
    camada.querySelector(".autor").prepend(el("img", { src: retrato(x.autor), alt: "" }));
    pintar();
  }

  /* ---- Perguntas (formação e revisão) ---- */
  var GENTE = ["estivadora", "operador", "conferente", "analista"];
  function perguntar(o) {                   /* o: {q, topo, feito(certo, porque)} */
    var q = o.q, quem = GENTE[(q.id.charCodeAt(0) + q.id.charCodeAt(2)) % 4], area = el("div", { class: "acoes" }), travou = false, at = Ator.criar(quem);
    painel = { fala: true }; guardaCartaz(); avisos.textContent = ""; limpar();
    camada.appendChild(el("div", { class: "veu forte" }));
    camada.appendChild(el("section", { class: "fala prova", role: "dialog", "aria-modal": "true", "aria-label": "Pergunta" }, [o.topo, at, el("div", { class: "texto" }, [el("div", { class: "balao", txt: q.enunciado }), area])]));
    dizer(at, quem, q.enunciado);
    function fim(certo, bt) {
      if (travou) return; travou = true; Som.calar(); Som.efeito(certo ? "certo" : "errado");
      area.querySelectorAll(".op").forEach(function (b) { b.disabled = true; if (b !== bt) b.remove(); });
      bt.classList.add(certo ? "certa" : "errada");
      var r = o.feito(certo), b = btn(r.rotulo, r.f, certo ? "am" : "cl");
      area.appendChild(el("div", { class: "res " + (certo ? "b" : "r"), role: "status" }, [el("b", { txt: r.titulo }), el("span", { txt: r.texto })])); area.appendChild(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "end" });
    }
    if (q.tipo === "vf") [["Verdadeiro", true], ["Falso", false]].forEach(function (v) { area.appendChild(el("button", { type: "button", class: "op", txt: v[0], clique: function () { fim(q.certa === v[1], this); } })); });
    else if (q.tipo === "ligar") {
      var pares = mistura(q.pares), i = 0, bom = true;
      (function passo() {
        area.textContent = "";
        area.appendChild(el("p", { css: "margin-bottom:10px" }, [el("b", { class: "an", css: "font-size:23px;color:var(--am)", txt: pares[i][0] }), el("span", { css: "float:right;color:#fff", txt: (i + 1) + " de " + pares.length })]));
        mistura(q.opcoes).forEach(function (t) { area.appendChild(el("button", { type: "button", class: "op", txt: t, clique: function () { if (t !== pares[i][1]) bom = false; if (!bom || ++i === pares.length) fim(bom, this); else passo(); } })); });
      })();
    } else mistura(q.opcoes.map(function (t, i) { return [t, i]; })).forEach(function (v) { area.appendChild(el("button", { type: "button", class: "op", txt: v[0], clique: function () { fim(v[1] === q.certa, this); } })); });
  }
  function subiu() {
    momento = true;
    var n = M.nivel(s), abre = Object.keys(s.up).filter(function (k) { var x = M.melhoria(s, k); return x && x.pede === n; }).map(function (k) { return M.melhoria(s, k).nome; });
    destaque({ ic: "livro", titulo: "Consciência nível " + n + "!", txt: abre.length ? "Agora dá para melhorar: " + abre.join(", ") + "." : "O grupo entende melhor a própria situação.", som: "melhoria", tipo: "festa" });
  }
  function formacao(id) {
    var x = trechoDe(id), e = M.trecho(s, id), q = x.perguntas.filter(function (q) { return e.certas.indexOf(q.id) < 0; })[0];
    if (!q || tempo() < e.trava) return ler(id);
    var bolas = el("div", { class: "bolas", role: "img", "aria-label": e.certas.length + " de 5 certas" });
    x.perguntas.forEach(function (_, i) { bolas.appendChild(el("i", { class: i < e.certas.length ? "s" : i === e.certas.length ? "a" : "" })); });
    perguntar({ q: q, topo: el("div", { class: "topo" }, [bolas, botaoX()]), feito: function (certo) {
      var r = M.responder(s, id, q.id, certo, x.perguntas.length, tempo()); mudou(); pintar();
      if (!certo) return { titulo: "Ainda não", texto: (r.ganho ? r.ganho + " de Consciência. " : "") + "Este trecho descansa " + N.consciencia.espera_erro_minutos + " minuto. O que você acertou continua valendo.", rotulo: "Voltar ao grupo", f: function () { salomao("primeiro_erro", fechar, "Certo"); } };
      return { titulo: "Certo! +" + r.ganho + " de Consciência", texto: q.porque, rotulo: r.pronto ? "Concluir" : "Próxima", f: function () {
        if (r.subiu) subiu();
        if (r.pronto) { fechar(); aviso("“" + x.titulo + "” estudado!", "livro"); novidades(); } else formacao(id);
      } };
    } });
  }
  function novidades() {
    if (painel) return;
    if (M.bibliotecaAberta(s) && !s.vistas.f_biblioteca) { lugarAtual = "mapa"; mudaCena(); return salomao("biblioteca", fechar, "Vou lá ver"); }
    if (M.podeAssembleia(s) && !s.vistas.aviso_ass) { visto("aviso_ass"); mudou(); destaque({ ic: "gente", titulo: "O grupo quer uma assembleia!", txt: "Chame na mesa do grupo, no porto.", som: "gente", tipo: "festa" }); }
  }

  /* ---- Casa e biblioteca: livros, revisão e glossário ---- */
  function lidos() { return C.trechos.filter(function (t) { return (s.trechos[t.id] || {}).pronto; }); }
  function capa() { return el("span", { class: "capa", "aria-hidden": "true" }, [el("i", { txt: C.exp.livro.titulo }), el("small", { txt: "Marx e Engels" })]); }
  function pLivros() {
    abrirPainel("Livros lidos", function (c) {
      var n = lidos().length, T = C.trechos.length;
      if (!n) return c.appendChild(el("p", { class: "lembrete", txt: "A estante ainda está vazia. Quando o grupo concluir um trecho, o livro aparece aqui." }));
      c.appendChild(el("div", { class: "livro" }, [capa(), el("div", {}, [el("h3", { txt: C.exp.livro.titulo }), el("p", { txt: C.exp.livro.autor + ", " + C.exp.livro.ano }), el("div", { class: "barrinha" }, el("i", { css: "width:" + n / T * 100 + "%" })), el("p", { txt: n + " de " + T + " trechos do Prólogo estudados" })]), btn("Reler", pReler, "", "livro")]));
    }, "livros");
  }
  function pReler() {
    abrirPainel("Escolha o trecho", function (c) {
      var ja = lidos(); c.appendChild(el("div", { class: "livro pq" }, [capa(), el("div", {}, [el("h3", { txt: C.exp.livro.titulo }), el("p", { txt: C.exp.livro.autor })])]));
      C.trechos.forEach(function (x, i) { var ok = ja.indexOf(x) >= 0, b = el("button", { type: "button", class: "linha", clique: function () { ler(x.id); } }, [el("b", { txt: i + 1 }), el("span", { txt: ok ? x.titulo : "Ainda não estudado" }), el("span", { html: ic(ok ? "livro" : "cadeado") })]); b.disabled = !ok; c.appendChild(b); });
      c.appendChild(btn("Voltar à estante", pLivros, "cl"));
    });
  }
  function pCaderno() {
    abrirPainel("Caderno de estudo", function (c) {
      var p = livre(), e = p && (s.trechos[p.id] || {});
      if (p) c.appendChild(cartao("livro", p.titulo, e.lido ? "Leitura adiantada. As perguntas são com o grupo, no porto" + (M.bibliotecaAberta(s) ? " ou na biblioteca." : ".") : "O próximo trecho do " + C.exp.livro.titulo + ". Lendo agora, no grupo é só responder.", { acao: btn(e.lido ? "Reler" : "Ler com calma", function () { ler(p.id); }, e.lido ? "cl" : "", "livro") }));
      cartaoRevisao(c);
    }, "caderno");
  }
  function pGlossario() {
    abrirPainel("Glossário", function (c) {
      var g = []; C.trechos.forEach(function (t) { if (s.trechos[t.id]) g = g.concat(t.glossario); });
      g.sort(function (a, b) { return a.termo.localeCompare(b.termo, "pt"); });
      if (!g.length) return c.appendChild(el("p", { class: "lembrete", txt: "As palavras dos trechos que você ler aparecem aqui." }));
      c.appendChild(el("ul", { class: "linhas" }, g.map(function (x) { return el("li", { css: "display:block" }, [el("b", { txt: x.termo, css: "display:block;white-space:normal" }), x.texto]); })));
    }, "glossario");
  }
  function cartaoRevisao(c) {
    var r = M.revisao(s, tempo()), fila = M.filaRevisao(s), T = N.meta_diaria.perguntas;
    if (r.feitas >= T) return c.appendChild(cartao("certo", "Meta de hoje cumprida!", s.dobro > 1 ? "As próximas " + s.dobro + " cotizações valem o dobro." : s.dobro ? "A próxima cotização vale o dobro." : "Amanhã tem mais."));
    if (!fila.length) return c.appendChild(cartao("cadeado", "Revisão diária", "Conclua um trecho com o grupo para ter o que revisar."));
    c.appendChild(cartao("exclusiva", "Revisão de hoje: " + r.feitas + " de " + T, "Cumprir a meta dobra as próximas " + N.meta_diaria.bonus_cotizacoes + " cotizações. Aqui, errar não tira pontos.", { acao: btn(r.feitas ? "Continuar" : "Começar", revisar, "", "livro") }));
  }
  function pRevisao() { abrirPainel("Revisão diária", cartaoRevisao, "revisao"); }
  function revisar() {
    var fila = M.filaRevisao(s), r = M.revisao(s, tempo()), q = fila.length && pergunta(fila[0]);
    if (!q || r.feitas >= N.meta_diaria.perguntas) return pRevisao();
    perguntar({ q: q, topo: el("div", { class: "topo" }, [el("span", { txt: "Revisão · " + (r.feitas + 1) + " de " + N.meta_diaria.perguntas }), botaoX()]), feito: function (certo) {
      var x = M.revisar(s, q.id, certo, tempo()); mudou(); pintar();
      return { titulo: certo ? "Certo! +" + x.ganho + " de Consciência" : "Ainda não", texto: certo ? q.porque : "Ela volta para a fila. Vale reler “" + trechoDe("t" + q.id.split(".")[0]).titulo + "”.", rotulo: x.fim ? "Concluir a meta" : "Próxima", f: function () { if (x.fim) destaque({ ic: "exclusiva", titulo: "Meta do dia cumprida!", txt: "As próximas " + s.dobro + " cotizações valem o dobro.", som: "melhoria", tipo: "festa" }); if (x.subiu) subiu(); revisar(); } };
    } });
  }

  /* ---- Assembleia ---- */
  var DEFENDE = { leninista: "operador", anarquista: "estivadora", "social-democrata": "analista" };
  function efeitos(k) { var e = C.exp.modelos[k]; return el("ul", { class: "pros" }, [["mais", "Vantagem", e.vantagem], ["menos", "Desvantagem", e.desvantagem], ["so", "Melhoria exclusiva", e.exclusiva]].map(function (p) { return el("li", { class: p[0] }, [el("b", { txt: p[1] }), el("span", { txt: p[2] })]); })); }
  function assembleia() { salomao("assembleia", function () { escolher(null, mistura(Object.keys(C.modelos))); }, "Ouvir os três"); }
  function escolher(sel, ordem) {
    abrirPainel("Assembleia", function (c) {
      c.appendChild(el("div", { class: "tres" }, ordem.map(function (k) { return el("button", { type: "button", "aria-pressed": String(sel === k), clique: function () { escolher(k, ordem); if (sel !== k) Som.falar(DEFENDE[k], C.modelos[k].fala); } }, [el("img", { src: retrato(DEFENDE[k]), alt: "" }), el("span", { txt: C.modelos[k].nome })]); })));
      if (!sel) return c.appendChild(el("p", { class: "grande", txt: "Toque em cada colega para ouvir a defesa." }));
      var m = C.modelos[sel];
      c.appendChild(el("div", { class: "balao", css: "margin-bottom:12px" }, [el("small", { txt: "O que defendemos: " + m.defende, class: "def" }), el("div", { txt: m.fala })]));
      c.appendChild(el("h3", { class: "sec", txt: "O que muda no jogo" })); c.appendChild(efeitos(sel));
      c.appendChild(el("p", { class: "nota", txt: "Para ler: " + m.referencia }));
      c.appendChild(btn("Votar nesta linha", function () {
        abrirPainel("Confirmar o voto", function (d) {
          d.appendChild(el("p", { class: "grande", txt: "O comitê vai seguir a linha " + sel + ". A escolha é para sempre nesta partida e muda também a tática, a estratégia e a história. Para conhecer outra linha, use outra partida salva." }));
          d.appendChild(btn("Aprovar em assembleia", function () { s.modelo = sel; mudou(); fala(DEFENDE[sel], "O grupo", C.decisao.replace("{modelo}", sel), [["Criar nome e bandeira", function () { salomao("definitivo", function () { identidade(true); }, "Entendi"); }]]); }));
          d.appendChild(btn("Ouvir de novo", function () { escolher(sel, ordem); }, "cl"));
        });
      }));
    });
    camada.querySelector(".painel").scrollTop = 0;
  }

  /* ---- Editor de bandeira ---- */
  function identidade(primeira) {
    var b = JSON.parse(JSON.stringify(s.bandeira || Bandeira.nova())), nome = s.nome, aba = primeira === true ? "nome" : "modelo", parte = 0, obj = b.o.length ? 0 : -1, FIM = "Bandeira e nome";
    function cores(atual, f) { return el("div", { class: "paleta" }, Object.keys(Bandeira.CORES).map(function (k) { return el("button", { type: "button", "aria-pressed": String(atual === k), "aria-label": Bandeira.nomeCor(k), css: "background:" + Bandeira.CORES[k], clique: function () { f(k); } }); })); }
    function monta(c) {
      var pano = el("div", { class: "vitrine edita" }), ps = Bandeira.partes(b), n = ps.length; if (parte >= n) parte = 0;
      function desenha() {
        pano.innerHTML = Bandeira.desenho(b);
        pano.querySelectorAll("[data-parte]").forEach(function (g) { g.addEventListener("click", function () { if (aba === "objetos") return; aba = "cores"; parte = +g.dataset.parte; refazPainel(); }); });
        if (aba === "objetos" && b.o[obj]) pano.appendChild(el("i", { class: "mira", css: "left:" + b.o[obj].x + "%;top:" + b.o[obj].y + "%" }));
      }
      desenha();
      /* arrastar o objeto escolhido com o dedo ou o mouse */
      pano.addEventListener("pointerdown", function (e) {
        if (aba !== "objetos" || !b.o[obj]) return;
        e.preventDefault(); pano.setPointerCapture(e.pointerId);
        function anda(v) { var r = pano.getBoundingClientRect(); b.o[obj].x = Math.round(Math.max(4, Math.min(96, (v.clientX - r.left) / r.width * 100))); b.o[obj].y = Math.round(Math.max(4, Math.min(96, (v.clientY - r.top) / r.height * 100))); ["x", "y"].forEach(function (k) { if (Math.abs(b.o[obj][k] - 50) < 3) b.o[obj][k] = 50; }); desenha(); }
        anda(e); pano.onpointermove = anda; pano.onpointerup = pano.onpointercancel = function () { pano.onpointermove = null; };
      });
      c.appendChild(el("div", { class: "gruda" }, [pano, el("div", { class: "abas", role: "tablist" }, [["nome", "Nome"], ["modelo", "Modelo"], ["cores", "Cores"], ["objetos", "Objetos"]].map(function (a) { return el("button", { type: "button", role: "tab", "aria-selected": String(aba === a[0]), txt: a[1], clique: function () { aba = a[0]; refazPainel(); } }); }))]));
      if (aba === "nome") {
        var campo = el("input", { class: "campo", id: "nome", maxlength: 28, autocomplete: "off", value: nome, placeholder: "Ex.: Comitê do Refeitório" }); campo.addEventListener("input", function () { nome = campo.value; });
        c.appendChild(el("label", { for: "nome", txt: "Nome da organização" })); c.appendChild(campo);
      } else if (aba === "modelo") {
        c.appendChild(el("p", { class: "nota", txt: "Escolha como a bandeira é dividida." }));
        c.appendChild(el("div", { class: "grade" }, Object.keys(Bandeira.MODELOS).map(function (k) { return el("button", { type: "button", "aria-pressed": String(b.m === k), "aria-label": Bandeira.MODELOS[k][0], title: Bandeira.MODELOS[k][0], html: Bandeira.desenho({ m: k, c: preenche(k), o: [] }), clique: function () { b.c = preenche(k); b.m = k; refazPainel(); } }); })));
      } else if (aba === "cores") {
        c.appendChild(el("p", { class: "nota", txt: "Toque em uma parte e escolha a cor." }));
        c.appendChild(el("div", { class: "partes" }, ps.map(function (x, i) { return el("button", { type: "button", "aria-pressed": String(i === parte), clique: function () { parte = i; refazPainel(); } }, [el("i", { css: "background:" + Bandeira.CORES[b.c[i]] }), x[0]]); })));
        c.appendChild(cores(b.c[parte], function (k) { b.c[parte] = k; refazPainel(); }));
      } else {
        c.appendChild(el("div", { class: "partes" }, b.o.map(function (o, i) { return el("button", { type: "button", "aria-pressed": String(i === obj), "aria-label": "Objeto " + (i + 1) + ": " + Bandeira.OBJETOS[o.i][0], clique: function () { obj = i; refazPainel(); } }, [el("span", { html: Bandeira.simbolo(o.i, o.c) })]); }).concat(b.o.length < 5 ? [el("button", { type: "button", class: "mais", txt: "+ Objeto", clique: function () { b.o.push({ i: "estrela", c: "amarelo", x: [50, 25, 75, 25, 75][b.o.length], y: [50, 30, 30, 70, 70][b.o.length], t: 2 }); obj = b.o.length - 1; refazPainel(); } })] : [])));
        var o = b.o[obj];
        if (!o) c.appendChild(el("p", { class: "nota", txt: "A bandeira está sem objetos. Toque em “+ Objeto” para pôr um." }));
        else {
          c.appendChild(el("p", { class: "nota", txt: "Arraste na bandeira para mudar de lugar." }));
          c.appendChild(el("div", { class: "tamanho" }, [el("span", { txt: "Tamanho" }), el("button", { type: "button", "aria-label": "Diminuir", txt: "−", clique: function () { o.t = Math.max(1, o.t - 1); refazPainel(); } }), el("b", { txt: o.t }), el("button", { type: "button", "aria-label": "Aumentar", txt: "+", clique: function () { o.t = Math.min(5, o.t + 1); refazPainel(); } }), el("button", { type: "button", class: "tira", txt: "Tirar", clique: function () { b.o.splice(obj, 1); obj = b.o.length - 1; refazPainel(); } })]));
          c.appendChild(cores(o.c, function (k) { o.c = k; refazPainel(); }));
          c.appendChild(el("div", { class: "grade c6" }, Object.keys(Bandeira.OBJETOS).map(function (k) { return el("button", { type: "button", "aria-pressed": String(o.i === k), "aria-label": Bandeira.OBJETOS[k][0], title: Bandeira.OBJETOS[k][0], html: Bandeira.simbolo(k, "roxo"), clique: function () { o.i = k; refazPainel(); } }); })));
        }
      }
      c.appendChild(btn(s.nome ? "Salvar" : aba === "nome" ? "Agora, a bandeira" : "Fundar o grupo", function () {
        var n = nome.trim().replace(/\s+/g, " ");
        if (n.length < 3) { aba = "nome"; refazPainel(); $("nome").focus(); return aviso("Escreva um nome com 3 letras ou mais.", "pauta"); }
        if (!s.nome && aba === "nome") { aba = "modelo"; return refazPainel(); }
        var fundou = !s.nome;
        if (fundou) return confirmar("Fundar assim?", "“" + n + "”, com esta bandeira. Depois de fundar, mudar custa " + reais(N.troca_identidade) + " do caixa.", "Fundar o grupo", salvaIdentidade);
        if (n === s.nome && JSON.stringify(b) === JSON.stringify(s.bandeira)) return fechar();
        confirmar("Trocar por " + reais(N.troca_identidade) + "?", "O dinheiro sai do caixa do grupo.", "Trocar", function () { if (M.trocarIdentidade(s)) salvaIdentidade(); else aviso("Não há dinheiro para a troca.", "moeda"); });
        function salvaIdentidade() {
        s.nome = n; s.bandeira = b; mudou();
        if (lugarAtual === "casa") mudaCena();
        if (fundou) { momento = true; destaque({ ic: "exclusiva", titulo: "O grupo está fundado!", txt: n + ", linha " + C.modelos[s.modelo].nome.toLowerCase(), som: "melhoria", tipo: "festa" }); pintar(); return salomao("fundacao", function () { fechar(); novidades(); }, "Vamos"); }
        fechar(); aviso("Bandeira salva!", "certo");
        }
      }));
      if (!s.nome) camada.querySelector(".cab .x").hidden = true;
    }
    function preenche(k) { var q = Bandeira.MODELOS[k][1].length, r = b.c.slice(0, q), sobra = ["preto", "amarelo", "creme", "roxo"]; while (r.length < q) r.push(sobra.filter(function (z) { return r.indexOf(z) < 0; })[0]); return r; }
    abrirPainel(FIM, monta);
  }

  /* ---- Fim do Prólogo ---- */
  function formar() {
    if (!M.formarComissao(s, tempo())) return;
    mudou(); momento = true; destaque({ ic: "pauta", titulo: "Comissão de fábrica formada!", som: "melhoria", tipo: "festa" });
    salomao("comissao", function () { irPara("mapa"); }, "Vamos");
  }
  function entrega() {
    var cenas = [["estivadora", "Estivadora", "Viemos em comissão, em nome de " + num(s.militantes) + " pessoas. O assunto é o refeitório."], ["analista", "Analista", "Rampa consertada, comida quente e fila menor. Está por escrito, com data e assinatura."],
      ["conferente", "Conferente", "Da outra vez eu pedi sozinho e ninguém me ouviu. Hoje a cadeira ficou pequena para tanta gente."], ["operador", "Operador", "Uma cópia fica com a empresa. A outra vai para o mural. Voltamos em uma semana para ouvir a resposta."]], i = 0;
    (function passo() {
      if (i === cenas.length) { visto("entregou"); mudou(); return fimDoPrologo(); }
      var c = cenas[i++]; fala(c[0], c[1], c[2], [[i === cenas.length ? "Entregar a pauta" : "Continuar", passo]]);
    })();
  }
  function fimDoPrologo() {
    painel = { fim: true }; limpar();
    var li = function (a, b) { return el("li", {}, [el("span", { txt: a }), el("b", { txt: b })]); };
    var fila = el("div", { class: "fila", "aria-hidden": "true" }, ["estivadora", "operador", "eu", "conferente", "analista"].map(function (q) { return q === "eu" ? (s.boneco ? el("span", { class: "voce", html: MAIS.boneco(s.boneco, { busto: true }) }) : null) : el("img", { src: retrato(q), alt: "" }); }));
    var cx = el("section", { class: "fimcena", role: "dialog", "aria-label": "Fim do Prólogo" }, [
      el("h1", { txt: "Fim do Prólogo" }), el("div", { class: "lado" }, [el("div", { class: "mastro" }, el("div", { html: Bandeira.desenho(s.bandeira) })), el("p", { class: "an nome", txt: s.nome }), fila]), el("div", { class: "lado" }, [
      el("p", { class: "conto", txt: "Eram quatro na mesa do refeitório. Hoje são " + num(s.militantes) + ". A pauta foi entregue, e a empresa vai ter que responder." }),
      el("ul", { class: "linhas" }, [li("Linha política", C.modelos[s.modelo].nome), li("Militantes", num(s.militantes)), li("Trechos estudados", String(lidos().length)), li("Perguntas certas", num(s.total.acertos)), li("Dinheiro arrecadado", reais(s.total.arrecadado)), li("Tempo de luta", duracao(s.comissao - s.inicio - (s.salto || 0)))]),
      el("p", { class: "vem" }, [el("b", { txt: "Capítulo 1: em breve" }), "A história continua em Cargueiro Azul, agora com a cidade inteira."]),
      btn("Continuar jogando", function () { irPara("mapa"); }, "am")])]);
    camada.appendChild(cx); if (!s.calmo) MAIS.fogos(cx, 7); Som.premio("lendaria");
  }

  /* ---- Ajustes e painel de teste ---- */
  function ajustar() { document.documentElement.style.setProperty("--fs", s.letra || 1); jogo.classList.toggle("calmo", !!s.calmo); jogo.classList.toggle("anima", !s.calmo); if (s.som) Som.ajustar(s.som); pintaSom(); }
  /* ---- Três partidas salvas ---- */
  function comecada(p) { return !!p && !!(p.boneco || p.vistas.f_porto); }
  function usar(i) {
    if (i !== conta.atual || !s) {
      var velho = s; if (s) passar(); conta.partidas[conta.atual] = s; conta.atual = i;
      s = conta.partidas[i]; if (!s) s = conta.partidas[i] = partidaNova();
      if (velho) { s.letra = velho.letra; s.calmo = velho.calmo; s.som = velho.som; }
    }
    lugarAtual = "mapa"; ant = {}; momento = false; cartaz.textContent = ""; clearTimeout(cartazAberto); cartazAberto = noCartaz = null; filaCartaz = [];
    var r = chegar(); sujo = true; salvar(); ajustar(); mudaCena(); ant.noite = noite(); painel = null; limpar(); comecar(r);
  }
  function apagar(i) { conta.partidas[i] = null; if (i === conta.atual) { naCapa = true; var velho = s, outra = [0, 1, 2].filter(function (j) { return comecada(conta.partidas[j]); })[0]; s = null; if (outra != null) { conta.atual = outra; s = conta.partidas[outra]; chegar(); } else s = conta.partidas[i] = partidaNova(); s.letra = velho.letra; s.calmo = velho.calmo; s.som = velho.som; ant = {}; mudaCena(); } sujo = true; salvar(); }
  function linhaDe(p) { return p.modelo ? "Linha " + C.modelos[p.modelo].nome.toLowerCase() : "Ainda sem linha política"; }
  function partidas() {
    var cheio = conta.partidas.every(comecada);
    var lista = el("div", { class: "vagas" }, conta.partidas.map(function (p, i) {
      if (!comecada(p)) return el("button", { type: "button", class: "vaga nova", clique: function () { usar(i); } }, [el("b", { txt: "+" }), el("span", { txt: "Nova partida" })]);
      var nome = p.nome || "Grupo do porto";
      return el("article", { class: "vaga" + (i === conta.atual ? " atual" : "") }, [
        el("div", { class: "caras" }, [el("span", { class: "rosto", html: p.boneco ? MAIS.boneco(p.boneco, { busto: true }) : ic("gente") }), p.bandeira ? el("span", { class: "flag", html: Bandeira.desenho(p.bandeira) }) : null]),
        el("h3", { txt: nome }), el("p", { txt: linhaDe(p) }), el("p", { class: "dados", txt: "Nível " + M.nivel(p) + " · " + num(p.militantes) + " militantes · " + Object.keys(p.album).length + (Object.keys(p.album).length === 1 ? " carta" : " cartas") }),
        el("div", { class: "acoes-v" }, [btn(p.vistas.f_porto ? "Continuar" : "Jogar", function () { usar(i); }, "am"), el("button", { type: "button", class: "x lixo", "aria-label": "Apagar a partida " + nome, html: ic("lixo"), clique: function () {
          confirmar("Apagar esta partida?", "“" + nome + "”, " + linhaDe(p).toLowerCase() + ". Somem o grupo, os estudos, o dinheiro, as cartas e o boneco. Não dá para desfazer.", "Apagar para sempre", function () { apagar(i); partidas(); });
        } })])]);
    }));
    tela(el("section", { class: "partidas", role: "dialog", "aria-modal": "true", "aria-label": "Partidas salvas" }, [el("header", {}, [el("h2", { txt: "Partidas salvas" }), el("button", { type: "button", class: "x", "aria-label": "Fechar", html: ic("fecha"), clique: function () { if (naCapa) inicio(null); else fechar(); } })]),
      el("p", { txt: cheio ? "As três vagas estão ocupadas. Para começar outra, apague uma." : "Cada partida tem o próprio boneco, grupo, linha e álbum. Cabem três." }), lista]));
  }
  function volumes(c) {
    function volume(rot, k) { var i = el("input", { type: "range", min: 0, max: 100, value: Math.round(Som.cfg[k] * 100), "aria-label": rot }); i.addEventListener("input", function () { var v = {}; v[k] = i.value / 100; if (+i.value) v.mudo = false; som(v); }); if (k !== "musica") i.addEventListener("change", function () { if (k === "voz") Som.falar("salomao", "Assim está bom para você?"); else Som.efeito("melhoria"); }); return el("label", { class: "volume" }, [el("span", { txt: rot }), i]); }
    c.appendChild(volume("Música", "musica")); c.appendChild(volume("Vozes", "voz")); c.appendChild(volume("Efeitos", "efeito"));
    c.appendChild(btn(Som.cfg.mudo ? "Ligar todo o som" : "Desligar todo o som", function () { som({ mudo: !Som.cfg.mudo }); refazPainel(); }, "cl", Som.cfg.mudo ? "som" : "mudo"));
  }
  function testeCarta() {
    abrirPainel("Ganhar uma carta", function (c) {
      var A = C.album; c.appendChild(el("p", { class: "nota", txt: "Escolha a raridade para ver a animação. A carta é sorteada entre as que faltam e fica no álbum." }));
      Object.keys(A.raridades).forEach(function (r) { var l = A.cartas.filter(function (x) { return x.r === r && !s.album[x.id]; }), b = btn(A.raridades[r] + (l.length ? "" : ": todas ganhas"), function () { var x = l[Math.floor(Math.random() * l.length)]; M.darCarta(s, x.id, tempo()); s.vistas.testou = 1; mudou(); MAIS.ganhar(x.id, testeCarta); }, "cl", "album"); b.disabled = !l.length; c.appendChild(b); });
    });
  }
  function ajustes() {
    abrirPainel("Ajustes", function (c) {
      c.appendChild(btn("Partidas salvas", partidas, "", "album"));
      c.appendChild(el("h3", { class: "sec", txt: "Som" })); volumes(c);
      c.appendChild(el("h3", { class: "sec", txt: "Tamanho da letra" }));
      c.appendChild(el("div", { class: "grade c3" }, [[1, "A"], [1.15, "A+"], [1.3, "A++"]].map(function (v) { return el("button", { type: "button", "aria-pressed": String((s.letra || 1) === v[0]), css: "background:#fff;font-weight:700", txt: v[1], clique: function () { s.letra = v[0]; ajustar(); mudou(); refazPainel(); } }); })));
      c.appendChild(btn(s.calmo ? "Ligar as animações" : "Reduzir as animações", function () { s.calmo = !s.calmo; ajustar(); mudou(); refazPainel(); }, "cl"));
      c.appendChild(btn("Ver a apresentação de novo", function () { irPara("mapa"); salomao("abertura", function () { passeioTopo(function () { if (!s.vistas.f_porto || noite()) return fechar(); irPara("porto"); passeioPorto(fechar); }); }, "Me mostra", true); }, "cl", "exclusiva"));
      if (!painelTeste) return;                                  /* só o administrador vê; quem decide é o banco */
      c.appendChild(el("h3", { class: "sec", txt: "Painel de teste" }));
      c.appendChild(el("p", { class: "nota", txt: "Só existe no protótipo, para você ver tudo sem esperar." }));
      c.appendChild(btn("Avançar meio dia (10 min)", function () { s.salto = (s.salto || 0) + M.DIA / 2; s.vistas.testou = 1; passar(); mudou(); fechar(); }, "cl", "sol"));
      c.appendChild(btn("Pular o livro (5 trechos)", function () {
        C.trechos.forEach(function (x) { var e = s.trechos[x.id]; if (e) e.trava = 0; x.perguntas.forEach(function (q) { M.responder(s, x.id, q.id, true, x.perguntas.length, tempo()); }); });
        s.vistas.testou = 1; mudou(); fechar(); aviso("Livro pulado: os 5 trechos contam como estudados", "livro"); novidades();
      }, "cl", "livro"));
      var satisfazer = function (quanto) {
        s.felicidade = Math.max(0, Math.min(100, s.felicidade + quanto)); s.vistas.testou = 1; mudou(); pintar();
        aviso("Grupo " + M.satisfacao(s) + " (" + Math.round(s.felicidade) + "%)", "gente");
      };
      c.appendChild(btn("Aumentar a satisfação", function () { satisfazer(15); }, "cl", "gente"));
      c.appendChild(btn("Baixar a satisfação", function () { satisfazer(-15); }, "cl", "gente"));
      c.appendChild(btn("Ganhar R$ 1.000", function () { s.fundos += 1000; s.vistas.testou = 1; mudou(); pintar(); }, "cl", "moeda"));
      c.appendChild(btn("Ganhar 10 militantes", function () { s.militantes = Math.max(s.militantes, Math.min(M.lugares(s), s.militantes + 10)); s.vistas.testou = 1; mudou(); pintar(); }, "cl", "gente"));
      c.appendChild(btn("Subir um nível de Consciência", function () { var l = N.consciencia.niveis[M.nivel(s)]; if (l == null) return; s.consciencia = l; s.vistas.testou = 1; mudou(); pintar(); subiu(); }, "cl", "livro"));
      c.appendChild(btn("Ganhar uma carta", testeCarta, "cl", "album"));
    });
  }

  /* ---- Tempo ---- */
  function passar() {
    var antes = s.militantes, r = M.avancar(s, tempo()), l;
    if (r.dias) {
      l = [["Cotização", "+" + reais(r.fundos)]];
      if (s.panfletagem) l.push(["Panfletagem", r.militantes ? "+" + gente(r.militantes) : r.recusou ? "recusaram: insatisfeitos" : "ninguém coube"]);
      if (r.barrados && r.militantes) l.push(["Não couberam", gente(r.barrados)]);
      destaque({ ic: r.inspirados ? "raio" : "sol", titulo: r.inspirados ? "Amanheceu, e o grupo estava inspirado: tudo em dobro!" : "Amanheceu!", linhas: l, som: "manha" });
      if (antes < M.lugares(s) && lotado()) avisaLotou();
    }
    if (r.rifas.length) { destaque({ ic: "rifa", titulo: r.rifas.length > 1 ? r.rifas.length + " rifas acabaram!" : "A rifa acabou!", linhas: juntas(r.rifas), som: "moeda", tipo: "festa" }); if (painel && (painel.titulo === "Cozinha" || painel.titulo === "Quadro de organização")) refazPainel(); }
    if (r.dias || r.rifas.length) mudou();
    var n = noite(); if (ant.noite != null && ant.noite !== n) { Som.trilha(n ? "noite" : "dia"); if (n) Som.efeito("noite"); } ant.noite = n;
    return r;
  }
  function juntas(l) { var o = {}; l.forEach(function (x) { var k = o[x.nome] || (o[x.nome] = { n: 0, v: 0 }); k.n++; k.v += x.valor; }); return Object.keys(o).map(function (k) { return [k + (o[k].n > 1 ? " (" + o[k].n + ")" : ""), "+" + reais(o[k].v)]; }); }
  function resumo(r, antes) {
    var g = Math.floor(s.militantes - antes.m), linhas = [["Tempo contado", duracao(r.contado) + " de " + M.horasFora(s) + " h"], ["Cotização", "+" + reais(r.fundos)]];
    if (r.rifas.length) linhas.push([r.rifas.length > 1 ? "Rifas" : "Rifa", "+" + reais(r.rifas.reduce(function (n, x) { return n + x.valor; }, 0))]);
    linhas.push(["Militantes", "+" + g]); if (r.barrados) linhas.push(["Não couberam", gente(r.barrados)]);
    var cx = fala("salomao", "Salomão", C.falas.volta[0], [["Voltar ao trabalho", function () { fechar(); novidades(); }]]), tx = cx.querySelector(".texto");
    tx.insertBefore(el("ul", { class: "linhas", css: "width:100%;margin:12px 0 0;flex:none" }, linhas.map(function (l) { return el("li", {}, [el("span", { txt: l[0] }), el("b", { txt: l[1] })]); })), tx.lastChild);
  }
  function batida() { if (parado || !s) return; passar(); pintar(); turno(); convidar(); if (performance.now() - ultimoSalvo > 60000) { sujo = true; salvar(); } }
  /* Convite raro para conhecer a sede: só depois de um momento marcante e no máximo uma vez a cada três dias de verdade. */
  function agoraReal() { return tempo() - (s.salto || 0); }
  function convidar() {
    if (!momento || painel || cartazAberto || filaCartaz.length) return;
    momento = false; if (lugarAtual === "sede" || agoraReal() - (conta.convite || 0) < N.convite_dias * 86400000) return;
    conta.convite = agoraReal(); mudou();
    fala("salomao", "Salomão", C.falas.convite[0], [["Ir até a sede", function () { irPara("mapa"); tocar("sede"); }], ["Agora não", fechar, "cl"]]);
  }
  function volta(r) { base = r.agora; p0 = performance.now(); salvoEm = r.salvo_em; }

  /* ---- Começo ---- */
  function partidaNova() {
    var velho = s, n = M.novo(base + (performance.now() - p0), Math.floor(Math.random() * 2147483647));
    n.inicio -= M.DIA * 0.05;                                       /* começa com o dia já claro */
    if (velho) { n.letra = velho.letra; n.calmo = velho.calmo; n.som = velho.som; }
    return n;
  }
  function tela(no) { painel = { fala: true }; guardaCartaz(); avisos.textContent = ""; limpar(); camada.appendChild(no); }
  function chegar() {                       /* conta o tempo em que a partida ficou parada */
    s.ultimo = Math.min(s.ultimo, tempo());
    var antes = { m: s.militantes }, ultimo = s.ultimo, r = M.avancar(s, tempo());
    return tempo() - ultimo > 3 * MIN && s.vistas.f_porto ? { r: r, antes: antes } : null;
  }
  function inicio(r) {
    naCapa = true; pintar();
    MAIS.capa(comecada(s), function () { comecar(r); }, partidas);
  }
  function comecar(r) {
    naCapa = false; pintar();
    preparo(function () {
      if (!s.vistas.f_abertura) return salomao("abertura", function () { passeioTopo(function () { manhaCheia(); primeiraCarta(cidade); }); }, "Me mostra");
      primeiraCarta(cidade);
    });
    function cidade() {
      fechar(); if (C.falas.cidade && lugarAtual === "mapa" && !visto("f_cidade")) { conta.convite = agoraReal(); mudou(); return passeioCidade(fim); }
      fim();
    }
    function fim() { fechar(); if (r) resumo(r.r, r.antes); }
  }
  /* antes de jogar: o próprio boneco e, do planeta até Cargueiro Azul, onde a história acontece */
  function preparo(depois) {
    if (window.Boneco && !(s.boneco && s.boneco.genero)) return MAIS.criar(function () { preparo(depois); });
    if (temMapas && !visto("f_mapa")) { mudou(); return MAIS.mapas(depois); }
    depois();
  }
  function primeiraCarta(depois) {
    if (s.album.salomao) return depois();
    salomao("album", function () { M.darCarta(s, "salomao", tempo()); mudou(); MAIS.ganhar("salomao", depois); }, "Receber a carta", true);
  }
  function adiantar() {                     /* baixa as próximas imagens com calma, para a cena não piscar ao abrir */
    var l = [], x = sufixo();
    ["porto", "casa", "sede", "biblioteca"].forEach(function (c) { if (!P[c]) return; if (c === "biblioteca" && M.nivel(s) < 2) return; l.push(c + x + "-dia", c + x + "-noite"); (P[c].pessoas || []).forEach(function (o) { ["dia-1", "noite-1", "dia-2", "noite-2"].forEach(function (y) { l.push(c + "-" + o.id + "-" + y); }); }); });
    Ator.nomes().forEach(function (id) { if (M.nivel(s) < 2 && (id === "bibliotecaria" || id === "estudante")) return; ["corpo-1", "corpo-2", "corpo-3", "cabeca", "boca-1", "boca-2", "boca-3", "olhos"].forEach(function (y) { l.push("fala-" + id + "-" + y); }); });
    var i = 0; (function lote() { l.slice(i, i += 6).forEach(function (n) { new Image().src = ARTE + n + V; }); if (i < l.length) setTimeout(lote, 500); })();
  }
  function mostrar(qual) { ["espera", "negado", "falha", "jogo"].forEach(function (i) { $(i).hidden = i !== qual; }); }
  function carregar() {
    mostrar("espera");
    return Nuvem.abrir().then(function (r) {
      painelTeste = r.painel_teste === true; volta(r);
      return Promise.all([Nuvem.conteudo(), Nuvem.json("numeros.json"), Nuvem.json("arte/cenas.json?v=" + VA), Nuvem.json("arte/cenas-larga.json?v=" + VA), Nuvem.json("arte/falas.json?v=" + VA), Nuvem.json("arte/abertura.json?v=" + VA).catch(function () { return null; }), Nuvem.json("arte/cartas.json?v=" + VA).catch(function () { return {}; })]).then(function (x) {
        CARTAS = x[6] || {}; ABERTURA = x[5] || {}; temMapas = !!x[5];
        C = x[0]; N = x[1]; PECAS = { alta: x[2], larga: x[3] }; Ator.preparar(x[4], V); M = Motor(N);
        document.title = "Luta de Classes | Pinhão-Vermelho";
        var H = { ic: ic, reais: reais, num: num, cartao: cartao, fechar: fechar, aviso: aviso, cartas: function () { return CARTAS; }, el: el, btn: btn, tela: tela, abrirPainel: abrirPainel, mudou: mudou, confirmar: confirmar, dizer: dizer, sufixo: sufixo, v: function () { return V; }, s: function () { return s; }, C: function () { return C; },
          abertura: function () { return ABERTURA[larga ? "larga" : "alta"] || []; } };
        MAIS = Mais(H); H.boneco = MAIS.boneco; H.junta = MAIS.junta; H.refaz = refazPainel; H.silencio = Som.pausar; SEDE = Sede(H);
        conta = M.conta(r.estado); s = conta.partidas[conta.atual] || partidaNova(); conta.partidas[conta.atual] = s;
        s.ultimo = Math.min(s.ultimo, salvoEm + (s.salto || 0) + 5000);   /* o tempo fora conta pelo relógio do servidor */
        var volto = chegar();
        mostrar("jogo"); if (!barra.firstChild) montarBarra(); medir(); ajustar(); mudaCena(); ant.noite = noite(); Som.trilha(ant.noite ? "noite" : "dia");
        sujo = true; salvar(); inicio(volto);
        setInterval(batida, 1000); setTimeout(adiantar, 1200);
      });
    }).catch(function (e) {
      if (e.tipo === "negado") return mostrar("negado");
      $("falha-texto").textContent = e.tipo === "rede" ? "Confira a internet e tente de novo." : "Algo deu errado ao abrir."; mostrar("falha");
      if (!e.tipo && window.console) console.error(e);
    });
  }
  $("falha-de-novo").onclick = function () { location.reload(); };
  window.addEventListener("resize", function () { if (s && P && medir()) { mudaCena(); pintar(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && painel && painel.titulo && !parado && camada.querySelector(".x:not([hidden])")) fechar(); });
  var saiu = 0, painelTeste = false;
  document.addEventListener("visibilitychange", function () {
    if (!s || parado) return;
    if (document.hidden) { saiu = Date.now(); passar(); sujo = true; salvar(true); }
    /* o relógio da página pode parar com a tela apagada: ao voltar, confere com o servidor */
    else if (saiu && Date.now() - saiu > 30000) Nuvem.salvar(conta).then(function (r) {
      var antes = { m: s.militantes }, ultimo = s.ultimo; base = r.agora; p0 = performance.now();
      var a = M.avancar(s, tempo()); mudou(); pintar();
      if (tempo() - ultimo > 3 * MIN && !painel) resumo(a, antes); else if (a.dias) destaque({ ic: "sol", titulo: "Enquanto isso, amanheceu", linhas: [["Cotização", "+" + reais(a.fundos)]] });
    }).catch(function (e) { if (e.tipo === "outro") travar("O jogo foi aberto em outro aparelho.", "Continuar neste aqui"); });
  });
  window.addEventListener("pagehide", function () { if (s && !parado) { sujo = true; salvar(true); } });
  carregar();
})();

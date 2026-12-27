/* Luta de Classes: telas. As regras estão em motor.js; aqui só se mostra e se toca.
   Outros arquivos: andar.js (boneco que anda), parque.js (parque, amizade e visita), vida.js (movimento dos cenários), bandeira.js (bandeira), som.js (música e vozes), ator.js (personagens que falam), nuvem.js (banco). */
(function () {
  "use strict";
  var M, N, C, P, PECAS, s, conta;         /* motor, números, conteúdo (textos), peças da tela atual, peças das duas telas, partida, as três partidas */
  var base = 0, p0 = 0, salvoEm = 0;       /* relógio do servidor */
  var lugarAtual = "mapa", painel = null, sujo = false, ultimoSalvo = 0, parado = false, espera = null, larga = false, W = 1080, H = 1920;
  var ic = Desenhos.icone, $ = function (id) { return document.getElementById(id); };
  var jogo = $("jogo"), palco = $("palco"), barra = $("barra"), faixa = $("faixa"), rodape = $("rodape"), camada = $("camada"), avisos = $("avisos"), cartaz = $("cartaz");
  var ARTE = "arte/", VA = "14", V = ".webp?v=" + VA, MIN = 60000;     /* trocar VA quando a arte mudar */
  var MAIS, SEDE, LOJA, DIARIA, PARQUE, CASA, CAP = null, ABERTURA = {}, CARTAS = {}, temMapas = false, momento = false, naCapa = false;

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
  function curto(n) { return n >= 1e6 ? "R$ " + (Math.floor(n / 1e5) / 10).toLocaleString("pt-BR") + " mi" : n < 10000 ? reais(n) : "R$ " + (Math.floor(n / 100) / 10).toLocaleString("pt-BR", { maximumFractionDigits: n < 100000 ? 1 : 0 }) + " mil"; }
  function relogio(ms) { var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + t % 60).slice(-2); }
  function duracao(ms) { var m = Math.round(ms / MIN), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + (d > 1 ? " dias" : " dia") + (h % 24 ? " e " + h % 24 + " h" : "") : h ? h + " h" + (m % 60 ? " e " + m % 60 + " min" : "") : m + " min"; }
  function gente(n) { return num(n) + (n === 1 ? " pessoa" : " pessoas"); }
  function mistura(v) { v = v.slice(); for (var i = v.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = v[i]; v[i] = v[j]; v[j] = x; } return v; }
  function retrato(id) { return ARTE + "retrato-" + id + V; }
  function pct(v, t) { return (v / t * 100).toFixed(3) + "%"; }
  function numero_t(x) { return +x.id.slice(1); }
  /* no Prólogo o livro tem 5 trechos; no Capítulo 1, 18 blocos de 5 */
  function livroTodo() { return s.c1 ? C.trechos : C.trechos.filter(function (x) { return numero_t(x) <= 5; }); }
  function blocoDe(x) { return Math.ceil(numero_t(x) / 5) - 1; }
  function trechoDe(id) { return C.trechos.filter(function (t) { return t.id === id; })[0]; }
  function pergunta(qid) { return trechoDe("t" + qid.split(".")[0]).perguntas.filter(function (q) { return q.id === qid; })[0]; }
  function visto(k) { if (s.vistas[k]) return true; s.vistas[k] = 1; return false; }
  function noite() { return M.noite(s, tempo()); }
  /* Quando algo fica pronto, na hora do relógio do jogo: "às 13:30", "amanhã, às 13:30"... */
  function quando(alvo) { var n = M.noites(s, tempo(), alvo), h = "às " + M.hora(s, alvo); return n ? (n === 1 ? "amanhã, " : "em " + n + " dias, ") + h : h; }
  function abre() { return ("0" + N.dia.abre).slice(-2) + ":00"; }
  function fecha() { return ("0" + N.dia.fecha).slice(-2) + ":00"; }
  /* Onde o grupo se reúne: no porto, até abrir a sede; daí em diante, na sede. */
  function sedeAberta() { return !!(s.c1 && s.c1.abertos.partido); }
  function central() { return sedeAberta() ? "partido" : "porto"; }
  function naCentral() { return sedeAberta() ? "na sede" : "no porto"; }
  /* "o porto fechou", "os escritórios fecharam": sempre o lugar onde a pessoa está */
  var FECHOU = { porto: "o porto fechou", padaria: "a padaria fechou", fazenda: "o pessoal da fazenda foi descansar", escola: "a escola fechou", madeireira: "a madeireira fechou", metalurgica: "a metalúrgica fechou", universidade: "a universidade fechou", prefeitura: "a prefeitura fechou", escritorios: "os escritórios fecharam" };
  function grupoAqui() { return M.grupoPresente(s, lugarAtual, tempo()); }
  /* O que depende do grupo só vale de dia. Se anoiteceu com o painel aberto, avisa em vez de fazer. */
  function comOGrupo(f) { return function () { if (noite()) { fechar(); return aviso("O grupo já foi para casa. Volte às " + abre() + ".", "lua"); } return f.apply(this, arguments); }; }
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
      el("span", { class: "corpo" }, [el("b", { txt: c.titulo }), c.txt ? el("span", { txt: c.txt }) : null].concat((c.linhas || []).map(function (l) { return el("span", { class: "lin" }, [el("span", { txt: l[0] }), el("strong", { class: /^(−|\+0$|ninguém)/.test(l[1]) || l[0] === "Não couberam" ? "ruim" : "", txt: l[1] })]); })))]));
    cartazAberto = setTimeout(proximoCartaz, 5200 + (c.linhas ? 900 * c.linhas.length : 0));
  }
  function guardaCartaz() { if (!noCartaz) return; if (performance.now() - abriuCartaz < 2500) { noCartaz.som = null; filaCartaz.unshift(noCartaz); } cartaz.textContent = ""; clearTimeout(cartazAberto); cartazAberto = noCartaz = null; }
  function ondeCabe() { return sedeAberta() ? "Aumente a sede, na obra." : "Melhore o canto de reunião, no vestiário do porto."; }
  function avisaLotou() { destaque({ ic: "gente", titulo: "Grupo lotado: " + num(s.militantes) + " de " + M.lugares(s), txt: "Não cabe mais gente. " + ondeCabe(), som: "cheio", tipo: "alerta" }); }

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
  /* pede para refazer o que está aberto quando chegar a hora "alvo" */
  function refazEm(alvo, f) { if (painel && alvo > tempo() && !(painel.quando < alvo)) { painel.quando = alvo; painel.refaz = f || refazPainel; } }
  function refazPainel() { if (painel && painel.monta && !camada.querySelector(".confirma")) abrirPainel(painel.titulo, painel.monta, painel.chave); }
  function dizer(ator, quem, txt) { Ator.falar(ator, Som.falar(quem, txt), !!s.calmo); }
  /* Personagem grande com balão. acoes: [[texto, função, classe]] ; mais: {nota, topo, antes, pular} */
  function fala(quem, nome, txt, acoes, mais) {
    mais = mais || {}; painel = { fala: true }; guardaCartaz(); avisos.textContent = "";
    var ac = el("div", { class: "acoes" }), gente1 = typeof quem === "object" ? quem : null, at = gente1 ? el("div", { class: "quem ator gente1", "data-id": quem.id, "aria-hidden": "true", html: quem.svg }) : Ator.criar(quem);
    if (gente1) quem = gente1.id; else Ator.humor(at, mais.ruim);
    acoes.forEach(function (a) { ac.appendChild(a[2] === "op" ? el("button", { type: "button", class: "op", txt: a[0], clique: a[1] }) : btn(a[0], a[1], a[2] || "am")); });
    if (mais.pular) ac.appendChild(el("button", { type: "button", class: "pular", txt: "Pular", clique: mais.pular }));
    var balao = el("div", { class: "balao" }, [el("small", { txt: nome }), mais.antes ? el("p", { class: "antes", txt: mais.antes }) : null, el("div", { txt: txt }), mais.nota ? el("p", { class: "av", txt: mais.nota }) : null]);
    var mesmo = camada.querySelector('.fala .ator[data-id="' + quem + '"]');   /* mesma pessoa falando de novo: sem entrar outra vez */
    if (mesmo) at.style.animation = "none";
    var eu = mais.eu && s.boneco ? el("div", { class: "eu-fala" }, [el("span", { html: MAIS.boneco(s.boneco, { busto: true }) }), el("span", { txt: "Sua resposta" })]) : null;
    var cx = el("section", { class: "fala", role: "dialog", "aria-modal": "true", "aria-label": nome }, [mais.topo, at, el("div", { class: "texto" }, [balao, eu, ac])]);
    limpar(); camada.appendChild(el("div", { class: "veu" })); camada.appendChild(cx);
    ac.firstChild.focus({ preventScroll: true });
    dizer(at, gente1 ? gente1.voz : quem, (mais.antes ? mais.antes + " " : "") + txt);
    return cx;
  }
  /* Palavras de quem já milita, explicadas a quem é de fora. Só quando a pessoa pediu (s.explica), uma vez cada. */
  function termoEm(txt) {
    if (!s.explica || !C.dicionario) return null;
    /* a expressão mais longa vem primeiro ("fundo de greve" antes de "greve") e, se já foi explicada, sai do texto */
    if (!termoEm.lista) termoEm.lista = C.dicionario.reduce(function (l, d) { return l.concat(d.achar.map(function (x) { return [x, d]; })); }, []).sort(function (x, y) { return y[0].length - x[0].length; });
    var baixo = " " + txt.toLowerCase() + " ", l = termoEm.lista;
    for (var i = 0; i < l.length; i++) { var r = new RegExp("[^a-zà-ú]" + l[i][0] + "(?=[^a-zà-ú])", "g"); if (r.test(baixo)) { if (!s.vistas["d_" + l[i][1].id]) return l[i][1]; baixo = baixo.replace(r, " "); } }
    return null;
  }
  function aprende(d) { s.vistas["d_" + d.id] = 1; mudou(); return d; }
  function pDicionario() {
    abrirPainel("Dicionário", function (c) {
      c.appendChild(el("p", { class: "nota", txt: "Palavras do mundo da organização, explicadas para quem está chegando." }));
      c.appendChild(btn(s.explica ? "Parar de explicar durante o jogo" : "Explicar as palavras durante o jogo", function () { s.explica = !s.explica; mudou(); refazPainel(); aviso(s.explica ? "O Salomão explica cada palavra nova." : "Explicações desligadas.", "livro"); }, "cl", "ideia"));
      c.appendChild(el("ul", { class: "linhas dicio" }, C.dicionario.slice().sort(function (a, b) { return a.termo.localeCompare(b.termo, "pt"); }).map(function (d) { return el("li", {}, [el("b", { txt: d.termo }), el("span", { txt: d.texto })]); })));
    });
  }
  /* Fala do Salomão, em um ou mais balões. Só aparece na primeira vez, a não ser que "sempre" seja verdadeiro. */
  function salomao(chave, depois, rotulo, sempre) {
    if (visto("f_" + chave) && !sempre) return depois();
    mudou(); var l = C.falas[chave], i = 0;
    (function passo() {
      var fim = i === l.length - 1, txt = l[i++], d = termoEm(txt), vai = fim ? depois : passo;
      if (d) aprende(d);
      fala("salomao", "Salomão", txt, [[fim && !d ? rotulo || "Vamos" : "Continuar", d ? function () { fala("salomao", "Salomão explica: " + d.termo, d.fala, [[fim ? rotulo || "Vamos" : "Continuar", vai]]); } : vai]], { pular: l.length > 2 && !fim ? depois : null });
    })();
  }
  /* Passeio: apaga a tela, acende um ponto por vez e explica. lista: [[seletor, texto, preparo]] */
  function passeio(lista, depois) {
    var i = 0; lista = lista.filter(function (x) { return document.querySelector(x[0]); });
    (function passo() {
      if (i >= lista.length) return depois();
      var x = lista[i++]; if (x[2]) x[2](document.querySelector(x[0]));
      var b = document.querySelector(x[0]).getBoundingClientRect(), m = 6, d = termoEm(x[1]); if (d) { aprende(d); lista.splice(i, 0, [x[0], d.termo + ": " + d.fala, x[2]]); } painel = { fala: true }; limpar();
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
  function passeioPorto(depois) { s.vistas.t_porto = 1; passeio(C.exp.porto.map(function (x) { return ['[data-lug="' + x[0] + '"]', x[1]]; }), depois); }
  function passeioCidade(depois) { passeio(["porto", "casa", "sede", "parque"].map(function (l, i) { return ['[data-lug="' + l + '"]', C.falas.cidade[i]]; }), depois); }
  /* Na primeira visita a cada lugar, o Salomão mostra cada coisa. Os objetos não têm mais título em cima. */
  function passeioLugar(l, depois) {
    if (!C.passeio[l] || visto("t_" + l)) return depois(); mudou();
    var onde = { frases: "#b-frases", gestos: "#b-gestos", gente: ".andante.toca" };
    passeio(C.passeio[l].map(function (x) { return [onde[x[0]] || '[data-lug="' + x[0] + '"]', x[1], mira]; }), function () { camFixa = null; depois(); });
  }
  /* Primeira vez em um lugar, por qualquer caminho: espera a tela ficar livre e faz o passeio. */
  function conhecer() {
    var l = lugarAtual; if (painel || cartazAberto || filaCartaz.length || s.vistas["t_" + l]) return;
    if (l === "porto" && s.vistas.f_porto && !noite()) return passeioPorto(fechar);          /* partida antiga: os títulos saíram dos objetos, então mostra uma vez */
    if (!C.passeio[l]) return;
    if (l === "sede") conta.convite = agoraReal();
    function mostra() { passeioLugar(l, fechar); }
    if (l !== "biblioteca" && C.falas[l] && !s.vistas["f_" + l]) salomao(l, mostra, "Me mostra"); else mostra();
  }
  /* A apresentação não gasta o primeiro dia: ao fim dela, o relógio volta para o começo da manhã. */
  function manhaCheia() { if (M.dia(s, tempo()) === 0 && !s.conversas) { s.inicio = tempo() - M.DIA * 0.05; s.ultimo = tempo(); } }

  /* ---- Barra, faixa do grupo e rodapé ---- */
  var ant = {};
  function ficha(id, html, extra) { return '<button type="button" class="ficha" id="' + id + '">' + html + (extra || "") + "</button>"; }
  function montarBarra() {
    barra.innerHTML = ficha("b-gente", ic("gente") + '<span><b></b><small></small></span>') + ficha("b-fundos", ic("moeda") + '<span><b></b><small></small></span>') +
      ficha("b-consc", ic("livro") + '<span><b></b><small>Consciência</small></span><i></i>') + ficha("ceu", '<span id="ceu-ic"></span><b class="relogio"></b>');
    [["b-gente", "gente"], ["b-fundos", "fundos"], ["b-consc", "consc"], ["ceu", "ceu"]].forEach(function (x) { $(x[0]).onclick = function () { pTopo(x[1]); }; });
    faixa.appendChild(el("button", { type: "button", id: "grupo", clique: pGrupo }, [el("span", { id: "g-flag" }), el("span", { class: "nomes" }, [el("b"), el("small")])]));
    faixa.appendChild(el("button", { type: "button", id: "b-album", class: "mini", "aria-label": "Álbum de cartas", html: ic("album"), clique: function () { MAIS.album(); } }));
    faixa.appendChild(el("button", { type: "button", id: "b-som", class: "mini", "aria-label": "Som: volume da música, das vozes e dos efeitos", clique: function () { abrirPainel("Som", volumes); } }));
    faixa.appendChild(el("button", { type: "button", id: "b-ajustes", class: "mini", "aria-label": "Ajustes", html: ic("ajuste"), clique: ajustes }));
    rodape.appendChild(el("button", { type: "button", id: "ir", class: "redondo", "aria-label": "Voltar ao mapa", html: ic("mapa"), clique: function () { irPara(lugarAtual === "visita" ? "parque" : "mapa"); } }));
    rodape.appendChild(el("button", { type: "button", id: "meta", clique: function () { var o = objetivo(); if (o.f) o.f(); } }));
    rodape.appendChild(el("button", { type: "button", id: "b-mel", class: "redondo", "aria-label": "Melhorias", clique: pMelhorias }, [el("span", { html: ic("sobe") }), el("small", { txt: "Melhorias" })]));
    rodape.appendChild(el("button", { type: "button", id: "b-arruma", class: "redondo", "aria-label": "Arrumar a casa", clique: function () { CASA.escolha(); } }, [el("span", { html: ic("casa") }), el("small", { txt: "Arrumar" })]));
    rodape.appendChild(el("button", { type: "button", id: "b-nucleo", class: "redondo", "aria-label": "Núcleo deste lugar", clique: function () { CAP.nucleo(lugarAtual); } }, [el("b"), el("small", { txt: "Núcleo" })]));
    [["b-frases", "Frases", "ideia", function () { PARQUE.frases(); }], ["b-gestos", "Gestos", "mao", function () { PARQUE.gestos(); }], ["b-amigos", "Amigos", "gente", function () { PARQUE.amigos(); }]].forEach(function (b) { rodape.appendChild(el("button", { type: "button", id: b[0], class: "social", clique: b[3] }, [el("span", { html: ic(b[2]) }), el("b", { txt: b[1] })])); });
  }
  function som(c) { Som.ajustar(c); s.som = { musica: Som.cfg.musica, voz: Som.cfg.voz, efeito: Som.cfg.efeito, mudo: Som.cfg.mudo }; pintaSom(); mudou(); }
  function pintaSom() { $("b-som").innerHTML = ic(Som.cfg.mudo ? "mudo" : "som"); }
  function poe(id, txt, sub) { var e = $(id), b = e.querySelector("b"); if (b && b.textContent !== txt) { if (b.textContent) { e.classList.remove("sobe"); void e.offsetWidth; e.classList.add("sobe"); } b.textContent = txt; } if (sub != null) e.querySelector("small").textContent = sub; }
  function pintar() {
    if (!s) return;
    var t = tempo(), f = M.fase(s, t), n = M.nivel(s), cheio = lotado();
    poe("b-gente", num(s.militantes) + "/" + M.lugares(s), cheio ? "lotado!" : M.ocupados(s) ? nLivres() : "militantes"); $("b-gente").classList.toggle("cheio", cheio);
    poe("b-fundos", curto(s.fundos), "fundos"); poe("b-consc", "Nível " + n);
    $("b-consc").querySelector("i").style.width = M.progressoNivel(s) * 100 + "%";
    var dia = f < 0.5, chave = dia + "|" + Math.round(s.felicidade / 5);
    if (ant.ceu !== chave) { ant.ceu = chave; $("ceu-ic").innerHTML = '<span style="display:flex;gap:4px">' + ic(dia ? "sol" : "lua") + Desenhos.rosto(s.felicidade) + "</span>"; $("ceu").setAttribute("aria-label", (dia ? "Dia" : "Noite") + ", felicidade " + Math.round(s.felicidade) + "%"); }
    var hj = M.hora(s, t); if (ant.hora !== hj) { ant.hora = hj; $("ceu").querySelector("b").textContent = hj; }
    var g0 = s.nome + "|" + s.modelo + "|" + JSON.stringify(s.bandeira);
    if (ant.grupo !== g0) { ant.grupo = g0; $("g-flag").innerHTML = s.bandeira ? Bandeira.desenho(s.bandeira) : ic("gente"); $("grupo").querySelector("b").textContent = s.nome || "Grupo do porto"; $("grupo").querySelector("small").textContent = s.modelo ? "Linha " + C.modelos[s.modelo].nome.toLowerCase() : "Ainda sem bandeira e sem linha"; }
    var o = objetivo(), k = o.t + "|" + (o.sub || "");
    if (ant.obj !== k) { ant.obj = k; $("meta").innerHTML = ic(o.ic || "exclusiva"); $("meta").appendChild(el("span", {}, [el("small", { txt: o.sub || "Próximo passo" }), el("span", { txt: o.t })])); }
    $("ir").hidden = lugarAtual === "mapa"; var junto = lugarAtual === "parque" || lugarAtual === "visita"; jogo.classList.toggle("junto", junto);
    if (junto) { var nv = PARQUE.novos(); $("b-amigos").dataset.n = nv || ""; }
    var qt = Object.keys(s.up).filter(podeComprar).length; $("b-mel").classList.toggle("tem", qt > 0 && !noite()); $("b-arruma").hidden = lugarAtual !== "casa"; var nu = CAP && s.c1 && CAP.organiza(), cid = CAP && s.c1 && lugarAtual !== "partido" && CAP.eLugar(lugarAtual); $("b-mel").hidden = !s.conversas || junto || lugarAtual === "casa" || cid; $("b-nucleo").hidden = !nu; if (nu) $("b-nucleo").querySelector("b").textContent = CAP.quanto() + "%"; $("meta").hidden = junto;
    /* luz do dia: escurece perto da metade do ciclo e clareia no fim */
    var g = 0.03, esc = f < 0.5 - g ? (f < g ? 0.5 - f / g / 2 : 0) : f < 0.5 + g ? (f - 0.5 + g) / (2 * g) : f > 1 - g ? 1 - (f - 1 + g) / g / 2 : 1;
    jogo.style.setProperty("--noite", esc.toFixed(3)); jogo.style.setProperty("--crep", (Math.sin(esc * Math.PI) * 0.42).toFixed(3));
    jogo.classList.toggle("inspirado", M.inspirado(s, M.dia(s, t)));
    etiquetas();
    if (painel && painel.quando && t >= painel.quando && !camada.querySelector(".confirma")) { var rf = painel.refaz; painel.quando = 0; return rf(); }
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
      if (k === "ceu") c.appendChild(numero(M.hora(s, t) + (noite() ? " · noite" : " · dia"), "O grupo se reúne das " + abre() + " às " + fecha()));
      if (k === "ceu") c.appendChild(numero(Math.round(s.felicidade) + "% de felicidade", "Grupo " + M.satisfacao(s), M.satisfacao(s) === "insatisfeito" ? "ruim" : ""));
      if (k === "gente") c.appendChild(livres());
      [[k === "ceu" ? "Como a felicidade muda" : "Como aumentar", x.sobe, "sobe"], [k === "ceu" ? "O que muda com a hora" : "Para que serve", x.serve, "certo"]].forEach(function (b) {
        c.appendChild(el("h3", { class: "sec", txt: b[0] })); c.appendChild(el("ul", { class: "topicos" }, b[1].map(function (p) { return el("li", {}, [el("span", { html: ic(b[2]) }), el("span", { txt: p })]); })));
      });
      c.appendChild(el("p", { class: "lembrete", txt: x.atencao }));
      if (k === "gente") c.appendChild(btn(sedeAberta() ? "Ver a obra da sede" : "Ver o canto de reunião", function () { pMelhorias("canto"); }, "", "canto"));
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
    var v = el("div", { class: "confirma", role: "alertdialog", "aria-label": titulo }), so = !painel;
    if (so) painel = { fala: true };                                 /* enquanto a pergunta está na tela, nada mais abre por cima */
    var sim = btn(rotulo, function () { v.remove(); if (so) painel = null; f(); }, "am");
    v.appendChild(el("div", {}, [el("h3", { txt: titulo }), el("p", { txt: txt }), sim, btn("Voltar", function () { v.remove(); if (so) fechar(); }, "cl")]));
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
  function liberado(id) { return id === "porto" || id === "casa" || id === "sede" || id === "parque" || id === "visita" || (id === "biblioteca" && M.bibliotecaAberta(s)) || (id === "escritorios" && !!s.comissao && !s.c1) || (!!CAP && CAP.aberto(id)); }
  function irPara(l) { lugarAtual = l; mudaCena(); fechar(); if (l === "visita") aviso("Você está na casa de " + PARQUE.dono().nome + ".", "casa"); }
  /* Câmera dos lugares maiores que a tela (parque e interiores): segue o boneco e para nas bordas. No passeio, fica no ponto que o Salomão mostra. */
  var mundo = null, cam = null, camFixa = null, paraVida = null;
  function camera(b, dt) {
    if (!mundo) return; var MW = mundo.w, MH = mundo.h, VW = W / mundo.z, VH = H / mundo.z, teto = mundo.folga[0], chao = mundo.folga[1];     /* VW e VH: o pedaço do mundo que cabe na tela; folga: o que a barra e o rodapé cobrem */
    var x = VW >= MW ? MW / 2 : Math.max(VW / 2, Math.min(MW - VW / 2, camFixa ? camFixa[0] : b.x)), y = Math.max(VH / 2 - teto, Math.min(MH - VH / 2 + chao, (camFixa ? camFixa[1] : b.y) - (camFixa ? 0 : 90)));
    if (!cam || !dt || camFixa || s.calmo) cam = [x, y]; else { var k = 1 - Math.exp(-dt / 260); cam[0] += (x - cam[0]) * k; cam[1] += (y - cam[1]) * k; }
    mundo.el.style.transform = "translate3d(" + (-(cam[0] - VW / 2) / MW * 100).toFixed(3) + "%," + (-(cam[1] - VH / 2) / MH * 100).toFixed(3) + "%,0)";
  }
  function mira(e) {                                                 /* leva a câmera até um elemento da cena */
    if (!mundo || !e || !mundo.el.contains(e)) return; var r = e.getBoundingClientRect(), q = mundo.el.getBoundingClientRect();
    camFixa = [(r.left + r.width / 2 - q.left) / q.width * mundo.w, (r.top + r.height / 2 - q.top) / q.height * mundo.h]; camera(null, 0);
  }
  function mudaCena() {
    var visita = lugarAtual === "visita", l = visita ? "casa" : lugarAtual, d = l === "casa" ? CASA.cena(P.casa, visita) : P[l], mapa = l === "mapa", parque = !!d.mundo, X = parque ? d.mundo[0] : W, Y = parque ? d.mundo[1] : H, z = !parque ? 1 : l === "parque" ? Math.max(1, W / X, H / Y) : larga ? 0.8 : 1, arte = parque ? l : l + sufixo(); indo = null;
    var cena = el("div", { class: "cena c-" + l + (parque ? " grande-c" : "") }), dentro = cena;
    PARQUE.sair(); if (paraVida) paraVida(); mundo = cam = camFixa = null;
    if (parque) { dentro = el("div", { class: "mundo", css: "width:" + X * z / W * 100 + "%;height:" + Y * z / H * 100 + "%" }); cena.appendChild(dentro); mundo = { el: dentro, w: X, h: Y, z: z, folga: l === "parque" ? [0, 0] : larga ? [150, 130] : [250, 230] }; if (d.borda) dentro.classList.add("solto"); }
    if (d.borda) duas(l + "-beira").forEach(function (i) { i.style.cssText = "inset:auto;" + onde([-d.borda[0], -d.borda[1], X + 2 * d.borda[0], Y + 2 * d.borda[1]]); dentro.appendChild(i); });      /* o gramado continua fora do desenho */
    duas(arte).forEach(function (i) { i.classList.add("tela-c"); dentro.appendChild(i); });
    function onde(o) { if (o.length) o = { x: o[0], y: o[1], w: o[2], h: o[3] }; return "left:" + pct(o.x, X) + ";top:" + pct(o.y, Y) + ";width:" + pct(o.w, X) + ";height:" + pct(o.h, Y); }
    if (mapa && d.casinha) dentro.appendChild(CASA.fachada(d.casinha, onde(d.casinha), sufixo()));
    if (mapa) (d.sobreposicoes || []).forEach(function (o) { if (liberado(o.id)) duas("mapa" + sufixo() + "-" + o.id).forEach(function (i) { i.style.cssText = onde(o); dentro.appendChild(i); }); });
    if (l === "casa" && d.moveis) dentro.appendChild(CASA.forro(visita));
    if ((l === "casa" || l === "partido") && (visita || s.bandeira)) (d.lugares || []).forEach(function (o) { var p = o.pano || (o.id === "bandeira" && d.pano); if (p) dentro.appendChild(el("div", { class: "pano", css: onde(p), html: Bandeira.desenho(visita ? PARQUE.pano() : s.bandeira, true) })); });
    paraVida = Vida.monta({ nome: arte, vida: d.vida }, dentro, X, Y, function (n) { return ARTE + n + V; }, noite, function () { return !!s.calmo; }, function () { return M.minutoDoDia(s, tempo()) / 60; });
    if (l === "casa" && d.moveis) { var mv = CASA.moveis(P.casa, W, H, visita), ceu = dentro.querySelector(".ceu-v"), pano = dentro.querySelector(".pano"); if (ceu) ceu.after(mv); else dentro.insertBefore(mv, pano); if (ceu && pano) mv.after(pano); }      /* depois das estrelas da janela: um móvel na frente dela cobre o céu */
    dentro.appendChild(el("div", { class: "crep" }));
    function caixa(o, classe, f, filhos) { dentro.appendChild(el("button", { type: "button", class: classe, "data-lug": o.id, "data-nome": nomeDe(o) || null, "aria-label": nomeDe(o) || "Prédio sem nome", clique: f, css: onde(o) }, filhos)); }
    var teto = parque ? 0 : larga ? 185 : 330, borda = larga ? 90 : 130;
    /* só o sinal "!" quando há algo a fazer; o nome aparece ao passar o mouse */
    function marca(id, x, y) { dentro.appendChild(el("span", { class: "marca", "data-et": id, "aria-hidden": "true", css: "left:" + pct(Math.max(borda, Math.min(X - borda, x)), X) + ";top:" + pct(Math.max(y, teto), Y) })); }
    if (!visita) (d.lugares || []).forEach(function (o) {
      caixa(o, "lug", function () { ate(o.id, o.para || [o.x + o.w / 2, o.y + o.h + 10], function () { tocar(o.id, o); }); });
      if (!mapa) marca(o.id, o.ex || o.x + o.w / 2, (o.pano ? o.pano.y + o.pano.h + 74 : o.ey || o.y) - 8);
      else if (liberado(o.id)) marca(o.id, o.ex || o.x + o.w / 2, o.ey || o.y);
    });
    if (d.andar) { var c0 = d.andar.inicio, al = d.andar.altura; dentro.appendChild(el("span", { class: "chao-v", "data-lug": "chao", css: onde({ x: c0[0] - al * 0.6, y: c0[1] - al * 0.25, w: al * 1.2, h: al * 0.42 }) })); }
    palco.textContent = ""; palco.appendChild(cena); etiquetas();
    if (d.andar && s.boneco) PARQUE.entrar({ lugar: lugarAtual, dados: d, el: dentro, W: X, H: Y, tela: cena, fundo: ["dia", "noite"].map(function (k) { return ARTE + arte + "-" + k + V; }), camera: parque ? camera : null, visivel: function (b) { return !cam || (Math.abs(b.x - cam[0]) < W / z / 2 + 260 && b.y > cam[1] - H / z / 2 - 40 && b.y - d.andar.altura * 1.5 < cam[1] + H / z / 2); } });
    $("fundo").style.backgroundImage = "url(" + ARTE + arte + "-dia" + V + ")";
  }
  /* Tocou em algo: o boneco anda até lá e só depois a tela abre. Quem toca de novo no mesmo lugar não espera. */
  var indo = null;
  function ate(id, p, f) {
    var eu = PARQUE.eu(); if (!eu || s.calmo || lugarAtual === "mapa" || indo === id) { indo = null; if (eu) eu.para(); return f(); }
    indo = id; var cheguei = function () { if (indo !== id) return; indo = null; if (painel) return; f(); };
    if (!eu.vai(p[0], p[1], cheguei)) cheguei();
  }
  /* Quem fica no porto, na biblioteca e na sede do Pinhão. o: { cena, eu, dados, lugar, depois } */
  var turma = [];
  function moradores(o) {
    var l = o.lugar; turma = []; if (!o.dados.pessoas) return CAP && CAP.povo(o); if (l === "porto" && noite()) return;
    o.dados.pessoas.forEach(function (q) {
      if (q.id === "aderbal" && !(CAP && s.c1)) return;                                              /* o sindicato entra na história no Capítulo 1 */
      if (q.id === "estudante" && !noite() && M.minutoDoDia(s, tempo()) < 17 * 60) return;           /* trabalha de dia e estuda de noite */
      var b = o.cena.novo({ id: q.id, svg: q.fixo ? Boneco.cadeirante(MAIS.junta(Boneco.PADRAO, MORADORES[q.id])) : MAIS.boneco(MAIS.junta(Boneco.PADRAO, MORADORES[q.id]), { pose: "diagonal" }), em: [q.x, q.y], fixo: true, rotulo: q.rotulo + ". Conversar", lado: q.lado || 1, rapidez: 0.7, toque: function () { ate("p:" + q.id, aoLado(o, b), function () { b.para(); if (!q.fixo) b.vira(o.eu.x); o.eu.vira(b.x); if (q.id === "aderbal") CAP.aderbal(); else conversa(q); }); } });
      b.quem = b.el.dataset.lug = q.id; turma.push(b); if (!q.fixo) rotina(o, b, [q.x, q.y]);
    });
    etiquetas();
  }
  /* o pedaço de chão ao lado de alguém, do lado de quem chega */
  function aoLado(o, b) { var a = o.dados.andar.altura * 0.4; return [b.x + (o.eu.x < b.x ? -a : a), b.y + 4]; }
  /* De vez em quando a pessoa vai até alguma coisa do lugar, mexe nela e volta para o seu canto. */
  function rotina(o, b, casa) {
    o.depois(8000 + Math.random() * 16000, function () {
      if (!b.rota.length && !b.gesto && !painel && !s.calmo) {
        var l = (o.dados.lugares || []).filter(function (x) { return x.para; }), x = Math.random();
        if (Math.hypot(b.x - casa[0], b.y - casa[1]) > 30) b.vai(casa[0], casa[1]);
        else if (x < 0.45 && l.length) { var q = l[Math.floor(Math.random() * l.length)]; b.vai(q.para[0] + (Math.random() - 0.5) * 60, q.para[1] + Math.random() * 30, function () { b.vira(q.x + q.w / 2); b.faz("mexe"); }); }
        else if (x < 0.7) b.faz("mexe");
      }
      rotina(o, b, casa);
    });
  }
  /* O prédio ao lado da casa não tem nome até o grupo abrir a sede. */
  function nomeDe(o) { return o.id === "partido" ? (s.c1 && CAP ? CAP.nomeSede(true) : "") : o.rotulo; }
  function guardaRoupa() { painel = { fala: true }; MAIS.criar(function () { PARQUE.vestir(); fechar(); }, fechar); }
  function etiquetas() {
    var fecha = lugarAtual === "mapa" && noite();
    if (lugarAtual === "porto" || lugarAtual === "biblioteca") turma.forEach(function (b) { var q = b.quem === "aderbal" ? CAP && CAP.alertaPorto() : alerta("p:" + b.quem), e = b.el.querySelector(".n"); if (q && !e) b.el.appendChild(el("span", { class: "n", txt: "!" })); else if (!q && e) e.remove(); });
    palco.querySelectorAll("[data-et]").forEach(function (e) {
      var id = e.dataset.et, a = alerta(id), tem = e.querySelector(".n");
      if (a && !tem) e.appendChild(el("span", { class: "n", txt: "!" })); else if (!a && tem) tem.remove();
      if (lugarAtual === "mapa") { var f = fecha && !M.funciona(s, id, tempo()), z = e.querySelector(".fechado"); if (f && !z) e.appendChild(el("span", { class: "fechado", html: ic("lua") + "<span>Abre às " + abre() + "</span>" })); else if (!f && z) z.remove(); }
    });
  }
  function podeComprar(k) { var x = M.melhoria(s, k); return !!x && !x.falta; }
  function alerta(id) {
    var t = tempo();
    if (id.slice(0, 2) === "p:") return (lugarAtual === "porto" || lugarAtual === "biblioteca") && !noite() && t >= s.conversa_em && !lotado() && primeiroDaFila() === id.slice(2);
    if (CAP && s.c1 && CAP.eLugar(lugarAtual)) return CAP.alerta(id);
    if (CAP && s.c1 && lugarAtual === "mapa" && CAP.eLugar(CAP.cena(id))) return CAP.alerta(id);
    if (id === "quadro") return !!CAP && CAP.alertaPorto();
    if (sedeAberta() && (lugarAtual === "porto" || id === "porto") && id !== "saida") return id === "porto" ? CAP.alertaPorto() : false;      /* o trabalho do grupo mudou para a sede */
    return alertaBase(id);
  }
  function alertaBase(id) {
    if (id === "mural") return podeComprar("mural") || (s.up.mural > 0 && !s.panfletagem && !M.podePanfletar(s));
    if (id === "cozinha") return podeComprar("caixinha") || !s.rifas.length && N.rifas.some(function (r, i) { return !M.podeRifa(s, i); });
    if (id === "vestiario") return podeComprar("canto");
    if (id === "armazem") return podeComprar("exclusiva");
    if (noite() && (id === "mesa" || id === "estudo")) return !!livre() && !(s.trechos[livre().id] || {}).lido;
    if (id === "mesa" || id === "estudo") return podeComprar("estudo") || M.podeAssembleia(s) || (!s.comissao && M.comissao(s).pronta) || !!livre();
    if (id === "revisao") return falta5();
    if (id === "caderno") return falta5() || (!!livre() && !(s.trechos[livre().id] || {}).lido);
    if (id === "cama") return noite();
    if (id === "porto") return !noite() && ["mural", "cozinha", "vestiario", "armazem", "mesa"].some(alertaBase);
    if (id === "biblioteca") return M.bibliotecaAberta(s) && (falta5() || (noite() && !!livre() && !(s.trechos[livre().id] || {}).lido));
    if (id === "parque") return PARQUE.novos() > 0;
    if (id === "casa") return noite();
    if (id === "escritorios") return !!s.comissao && !s.vistas.entregou && !noite();
    return false;
  }
  function falta5() { return M.revisao(s, tempo()).feitas < N.meta_diaria.perguntas && M.filaRevisao(s).length > 0; }
  function primeiroDaFila() { var l = (P[lugarAtual].pessoas || []).filter(function (o) { return o.id !== "aderbal" && turma.some(function (b) { return b.quem === o.id; }); }); return l.length ? l[s.conversas % l.length].id : ""; }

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
    fala("salomao", "Salomão", C.falas.noite[0].replace("o porto fechou", FECHOU[lugarAtual] || FECHOU.porto), op);
  }
  function pDormir() {
    if (!noite()) return aviso("São " + M.hora(s, tempo()) + ". O grupo fica junto até as " + fecha() + ".", "sol");
    abrirPainel("Dormir", function (c) {
      c.appendChild(el("ul", { class: "linhas" }, [["Agora são", el("b", { txt: M.hora(s, tempo()) })], ["O grupo volta às", el("b", { txt: abre() })], ["Cotização de manhã", el("b", { txt: "cerca de " + reais(previsto(tempo())) })],
        ["Panfletagem", el("b", { txt: s.panfletagem ? (lotado() ? "grupo lotado" : "ligada") : "desligada" })]].concat(s.panfletagem ? [["Gráfica dos panfletos", el("b", { txt: "− " + reais(M.custoPanfletagem(s)) })]] : []).map(function (l) { return el("li", {}, [el("span", { txt: l[0] }), l[1]]); })));
      c.appendChild(btn("Dormir até as " + abre(), dormir, "", "lua"));
      refazEm(s.inicio + (M.dia(s, tempo()) + 1) * M.DIA, fechar);
    }, "cama"); pintar();
  }
  function dormir() {
    limpar(); painel = { fala: true };
    var v = el("div", { class: "sono" }, el("span", { txt: "Z z z" })); camada.appendChild(v);
    setTimeout(function () { M.dormir(s, tempo()); passar(); mudou(); pintar(); }, 1300);
    setTimeout(function () { fechar(); }, 2300);
  }

  /* ---- Próximo passo: sempre diz o que fazer e por quê ---- */
  function proximoTrecho() { return livroTodo().filter(function (t) { return !(s.trechos[t.id] || {}).pronto; })[0]; }
  function livre() { var p = proximoTrecho(); return p && tempo() >= ((s.trechos[p.id] || {}).trava || 0) ? p : null; }
  function noPorto(f) { return function () { if (noite()) return anoiteceu(); if (lugarAtual !== central()) irPara(central()); f(); }; }
  function pCanto() { if (sedeAberta()) CAP.obras(); else pVestiario(); }
  function objetivo() {
    var t = tempo(), p = proximoTrecho(), pl = livre(), x = M.comissao(s), g = x.itens[2], d = x.itens[3], canto = M.melhoria(s, "canto");
    if (!s.vistas.f_porto && !noite()) return { t: "Entre no porto", sub: "É lá que o grupo se reúne", ic: "porto", f: function () { if (lugarAtual !== "mapa") irPara("mapa"); tocar("porto"); } };
    if (s.modelo && !s.nome) return { t: "Escolha nome e bandeira", sub: "O grupo precisa de uma cara", ic: "exclusiva", f: function () { identidade(true); } };
    if (s.vistas.entregou && !s.c1) return { t: "Comece o Capítulo 1", sub: "Prólogo concluído!", ic: "exclusiva", f: fimDoPrologo };
    if (noite()) {
      /* de noite o grupo não está: só o que dá para fazer sozinho */
      var so = lugarAtual === "biblioteca" || lugarAtual === "casa";
      if (pl && !(s.trechos[pl.id] || {}).lido) return { t: "Adiante a leitura", sub: "De dia é só responder com o grupo", ic: "livro", f: function () { if (!so) irPara("casa"); ler(pl.id); } };
      if (falta5()) return { t: "Faça a revisão diária", sub: "Rende cotização em dobro", ic: "livro", f: function () { if (!so) irPara("casa"); revisar(); } };
      return { t: "O grupo volta às " + abre(), sub: "Durma para pular a noite", ic: "lua", f: function () { if (lugarAtual !== "casa") irPara("casa"); pDormir(); } };
    }
    if (s.c1) {
      if (lotado()) { var tam = sedeAberta(); if (canto && !canto.falta) return { t: "Melhore o canto de reunião", sub: "Lotou: não cabe mais gente", ic: "canto", f: noPorto(pCanto) }; if (tam && !CAP.obra("tamanho").falta) return { t: "Aumente a sede", sub: "Lotou: não cabe mais gente", ic: "tamanho", f: function () { CAP.irMelhoria("tamanho"); } }; }
      if (CAP.faltaGente() && !lotado() && !s.panfletagem && !M.podePanfletar(s) && (s.trechos[(livroTodo()[5] || {}).id] || {}).pronto) return { t: "Ligue a panfletagem, no mural", sub: "Falta gente para o próximo lugar", ic: "panfleto", f: noPorto(pMural) };
      return CAP.objetivo(pl ? { t: "Estude: " + pl.titulo, sub: "Bloco " + blocoDe(pl) + " de " + N.cap1.blocos, ic: "livro", f: noPorto(function () { ler(pl.id); }) } : null);
    }
    if (lugarAtual === "casa") return { t: "Volte para o porto", sub: "Já é dia: o pessoal está lá", ic: "sol", f: function () { irPara("porto"); } };
    if (s.comissao) return { t: "Entregue a pauta nos Escritórios", sub: "É para isso que o grupo se formou", ic: "pauta", f: function () { irPara("mapa"); entrega(); } };
    if (!s.total.recrutados && !s.up.mural) return { t: "Puxe conversa com um colega", sub: "É conversando que o grupo cresce", ic: "gente", f: noPorto(function () { fechar(); aviso("Toque em quem está com o sinal amarelo.", "gente"); }) };
    if (!s.up.mural) return { t: "Monte o mural", sub: "Para falar com o porto inteiro", ic: "mural", f: noPorto(pMural) };
    if (!s.panfletagem && s.militantes < N.tarefas.panfletagem) return { t: "Chegue a " + N.tarefas.panfletagem + " militantes", sub: "Para poder panfletar: converse", ic: "gente", f: noPorto(function () { fechar(); aviso("Toque em quem está com o sinal amarelo.", "gente"); }) };
    if (!s.panfletagem && M.podePanfletar(s) === "fundos" && !M.podeAssembleia(s) && !pl) return { t: "Junte " + reais(M.custoPanfletagem(s)) + " para os panfletos", sub: "A cotização entra ao amanhecer", ic: "moeda", f: noPorto(pMural) };
    if (!s.panfletagem && !M.podePanfletar(s)) return { t: "Inicie a panfletagem, no mural", sub: "Traz gente todo amanhecer", ic: "panfleto", f: noPorto(pMural) };
    if (M.podeAssembleia(s)) return { t: "Chame a assembleia na mesa", sub: "O grupo vai escolher sua linha", ic: "gente", f: noPorto(assembleia) };
    if (x.pronta) return { t: "Forme a comissão de fábrica!", sub: "Está tudo pronto", ic: "pauta", f: noPorto(pMesa) };
    if (lotado() && canto && !canto.falta) return { t: "Melhore o canto de reunião", sub: "Lotou: não cabe mais gente", ic: "canto", f: noPorto(pVestiario) };
    if (pl) return { t: "Estude: " + pl.titulo, sub: "Estudo aumenta a Consciência", ic: "livro", f: noPorto(function () { ler(pl.id); }) };
    if (!s.modelo) return { t: s.militantes < N.escolha_do_modelo.militantes ? "Chegue a " + N.escolha_do_modelo.militantes + " militantes" : "Chegue ao nível " + N.escolha_do_modelo.nivel + " de Consciência", sub: "Para fazer a primeira assembleia", ic: "gente", f: noPorto(function () { fechar(); }) };
    if (p) return { t: "Converse enquanto espera", sub: "O trecho volta " + quando(s.trechos[p.id].trava), ic: "relogio", f: noPorto(function () { fechar(); }) };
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
      if (id === "escritorios" && !s.c1 && !liberado(id)) return aviso("Escritórios: abrem quando a comissão de fábrica estiver formada.", "cadeado");
      if (!liberado(id)) return CAP && s.c1 ? CAP.fechado(id) : aviso(id === "partido" ? "Este prédio está fechado e sem placa. Ninguém do grupo sabe ainda o que vai ser dele." : nome + ": fechado por enquanto. Abre no Capítulo 1.", "cadeado");
      if (!M.funciona(s, id, tempo())) { if (id === "porto") return anoiteceu(); return aviso(nome + ": à noite não há ninguém. Volte às " + abre() + ".", "lua"); }
      if (id === "escritorios" && !s.c1) return s.vistas.entregou ? fimDoPrologo() : entrega();
      if (CAP) id = CAP.cena(id);
      irPara(id); mudou();
      if (id === "porto" && !s.vistas.f_porto) salomao("porto", function () { passeioPorto(function () { manhaCheia(); salomao("primeira_conversa", fechar, "Certo"); }); }, "Mostrar o porto");
      return conhecer();
    }
    if (CAP && s.c1 && CAP.eLugar(lugarAtual)) return CAP.tocar(id);
    if (lugarAtual === "porto" && sedeAberta() && /^(quadro|mesa|mural|cozinha|vestiario|armazem)$/.test(id)) return CAP.portoVazio(id);
    ({ mural: pMural, mesa: pMesa, cozinha: pCozinha, vestiario: pVestiario, armazem: pArmazem, quadro: pQuadro, guardaroupa: guardaRoupa, loja: LOJA.loja, apoiase: SEDE.apoia, estudio: SEDE.estudio, redacao: SEDE.redacao, sugestoes: SEDE.sugestoes, provador: LOJA.provador, livros: pLivros, revisao: pRevisao, glossario: pGlossario, estudo: pMesa, cama: pDormir, caderno: pCaderno, saida: function () { irPara("mapa"); }, feira: function () { if (PARQUE.viuFeira) return; PARQUE.viuFeira = true; aviso("A feira ainda vai ganhar uma atividade. Em breve!", "exclusiva"); }, bandeira: function () { if (s.nome) identidade(); else pGrupo(); } }[id] || function () {})();
  }

  /* ---- Conversa: 3 ou 4 trocas. Quem é ouvido entra; quem fica em dúvida já começa melhor na próxima. ---- */
  function conversa(o) {
    if (lugarAtual === "sede") return salomao("sede_volta", fechar, "Valeu", true);
    var t = tempo();
    if (lugarAtual === "porto" && noite()) return anoiteceu();
    if (noite()) return aviso("De noite a biblioteca fica em silêncio. Dá para conversar das " + abre() + " às " + fecha() + ".", "lua");
    if (t < s.conversa_em) return aviso("O pessoal está ocupado. Volte " + quando(s.conversa_em) + ".", "relogio");
    if (!s.vistas.f_como_conversar) return salomao("como_conversar", function () { conversa(o); }, "Vamos lá");
    if (lotado()) return fala("salomao", "Salomão", C.falas.lotado[1], [["Ver como aumentar", function () { pMelhorias("canto"); }], ["Conversar mesmo assim", function () { conversar(o); }, "cl"]], { nota: "Grupo lotado: " + num(s.militantes) + " de " + M.lugares(s) + ". Conversar ainda anima o pessoal, mas ninguém entra." });
    conversar(o);
  }
  function conversar(o) {
    var minhas = C.conversas.filter(function (c) { return c.quem === o.id; }), k = "c2_" + o.id, n = s.vistas[k] || 0; if (minhas.length) dialogo(o, minhas[n % minhas.length], k, n);
  }
  /* o: { id, rotulo } de quem fala. No Capítulo 1 vêm também: ator, c (a conversa), vale(pontos, max), info(r), depois() */
  function dialogo(o, c, k, n) {
    c = c || o.c; var i = 0, pontos = 0, max = 0, antes = "", notas = [], ultima = 2, ator = o.ator || o.id;
    if (!c) return;
    function topo() {
      var b = el("div", { class: "bolas", role: "img", "aria-label": "Pergunta " + Math.min(i + 1, c.passos.length) + " de " + c.passos.length + (i ? ". Respostas até aqui: " + notas.map(function (v) { return ["ruim", "mais ou menos", "boa"][v]; }).join(", ") : "") });
      c.passos.forEach(function (_, j) { b.appendChild(el("i", { class: j < i ? ["r", "m", "s"][notas[j]] : j === i ? "a" : "" })); });
      return el("div", { class: "topo" }, [el("span", { class: "humor", html: Desenhos.rosto(max ? (pontos + (s.duvida[o.id] || 0) >= max * 0.7 ? 80 : pontos >= max * 0.4 ? 55 : 30) : 55) }), b, botaoX()]);
    }
    (function passo() {
      var p = c.passos[i];
      fala(ator, o.rotulo, p.fala, mistura(p.opcoes).map(function (op) {
        return [op.t, function () { pontos += op.p; max += 2; antes = op.r; ultima = op.p; notas[i] = op.p; i++; if (i < c.passos.length) passo(); else fim(); }, "op"];
      }), { antes: antes, topo: topo(), ruim: ultima === 0, eu: true });
    })();
    function fim() {
      var r = o.vale ? o.vale(pontos, max) : M.conversar(s, o.id, pontos, max, tempo()); if (!r) return fechar();
      if (k) s.vistas[k] = n + 1; mudou();
      var info = (o.info && o.info(r)) || { sim: r.entrou ? ["b", r.entrou > 1 ? "Entraram " + gente(r.entrou) + "!" : "Entrou 1 pessoa!", r.entrou > 1 ? "Conversa perfeita: a pessoa trouxe mais gente." : "Mais felicidade e mais uma cotização por dia."] : ["r", "Convenceu, mas não coube", "O grupo está lotado. " + ondeCabe()],
        quase: ["d", "Ficou em dúvida", "Na próxima conversa com essa pessoa, você começa em vantagem."], nao: ["r", "Não foi desta vez", "O pessoal volta a conversar " + quando(s.conversa_em) + ". Tente de outro jeito."] }[r.resultado];
      Som.efeito(r.entrou ? "gente" : "toque");
      var cx = fala(ator, o.rotulo, c[r.resultado], [[r.resultado === "sim" ? "Combinado" : "Entendi", function () {
        if (o.depois) return o.depois(r);
        if (r.entrou && lotado()) avisaLotou();
        if (r.resultado === "sim" && !s.vistas.f_depois_conversa) salomao("depois_conversa", function () { salomao("mural", function () { if (lugarAtual === "porto" && !s.up.mural && !noite()) pMural(); else fechar(); }, "Ver o mural"); });
        else if (r.resultado === "quase" && !s.vistas.f_conversa_duvida) salomao("conversa_duvida", fechar, "Certo");
        else if (r.resultado === "nao" && !s.vistas.f_conversa_ruim) salomao("conversa_ruim", fechar, "Certo");
        else if (lotado() && !s.vistas.f_lotado) salomao("lotado", fechar, "Certo");
        else fechar();
      }]], { antes: antes, topo: topo(), ruim: r.resultado === "nao" || ultima === 0 });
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
    return [{ leninista: l("Pessoas por dia, na panfletagem", M.panfletagem, dec), anarquista: l("Rende com o jogo fechado", M.horasFora, h), "social-democrata": s.c1 ? l("Resultado das negociações", function (x) { return M.exclusiva(x, "acordo") * 100; }, function (n) { return "+" + num(n) + "%"; }) : l("Custo da comissão de fábrica", function (x) { return M.comissao(x).custo; }, reais),
      trotskista: l("Felicidade por acerto no estudo", function (x) { return N.felicidade.acerto + M.exclusiva(x, "acerto_alegra"); }, function (n) { return "+" + dec(n); }), maoista: l("Espera entre as conversas", function (x) { return N.conversa.espera_segundos * (1 - M.exclusiva(x, "conversa_espera")); }, function (n) { return num(n) + " s"; }), zapatista: l("Felicidade que cai por dia", function (x) { return M.desgaste(x, tempo())[0][1]; }, function (n) { return "−" + dec(n); }) }[s.modelo]];
  }
  function melhoria(k, onde) {
    var x = M.melhoria(s, k), e = C.exp.melhorias[k], max = x.falta === "max", pinos = el("span", { class: "pinos", role: "img", "aria-label": "Nível " + x.nivel + " de " + x.maximo });
    for (var i = 0; i < x.maximo; i++) pinos.appendChild(el("i", { class: i < x.nivel ? "s" : "" }));
    var fora = noite(), rot = max ? "No máximo" : x.obra ? "A assembleia decide " + quando(x.obra.fim) : x.falta === "nivel" ? "Pede Consciência nível " + x.pede : x.falta === "fundos" ? reais(x.custo) + " (faltam " + reais(Math.ceil(x.custo - s.fundos)) + ")" : fora ? reais(x.custo) + " (só de dia)" : (x.nivel ? "Melhorar por " : "Montar por ") + reais(x.custo);
    var b = btn(rot, function () {
      if (noite()) return comOGrupo()(); var antes = comparar(k), foi = M.comprar(s, k, tempo()); if (!foi) return;
      mudou(); if (foi === "consulta") { aviso("Levado à assembleia. A resposta sai " + quando(M.melhoria(s, k).obra.fim) + ".", "gente"); refazPainel(); return pintar(); }
      destaque({ ic: k, titulo: x.nome + ": nível " + s.up[k], linhas: antes.map(function (l) { return [l[0], l[1] + " → " + l[2]]; }), som: "melhoria", tipo: "festa" });
      if (k === "mural" && s.up.mural === 1) return salomao("panfletagem", function () { pMural(); }, "Ver a panfletagem");
      refazPainel(); pintar();
    }, "am", x.falta || fora ? (x.falta === "nivel" ? "cadeado" : null) : "sobe");
    if (x.falta || fora) b.disabled = true;
    return el("section", { class: "mel" + (x.falta || fora ? "" : " pode"), "data-mel": k }, [el("div", { class: "fita" }, [el("span", { html: ic("sobe") }), el("span", { txt: onde ? "Melhoria" : "Melhoria · " + (sedeAberta() ? NA_SEDE[k] : e.onde) })]),
      el("div", { class: "cabm" }, [el("span", { class: "ico", html: ic(k) }), el("span", {}, [el("h3", { txt: x.nome }), pinos])]),
      el("p", { txt: typeof e.faz === "string" ? e.faz : e.faz[s.modelo] }),
      el("div", { class: "ad" }, max ? comparar(k).map(function (l) { return el("div", { class: "l" }, [el("small", { txt: l[0] }), el("b", { txt: l[1] })]); }) : comparar(k).map(function (l) { return el("div", { class: "l" }, [el("small", { txt: l[0] }), el("span", { class: "a" }, [el("i", { txt: "agora" }), el("b", { txt: l[1] })]), el("span", { class: "s", "aria-hidden": "true", txt: "→" }), el("span", { class: "d" }, [el("i", { txt: "depois" }), el("b", { txt: l[2] })])]); })), b]);
  }
  var NA_SEDE = { mural: "Mural", caixinha: "Cozinha", estudo: "Núcleo de formação", canto: "Obra", exclusiva: "Mesa de reunião" };
  function pMelhorias(foco) {
    abrirPainel("Melhorias", function (c) {
      ["mural", "caixinha", "canto", "estudo", "exclusiva"].forEach(function (k) {
        if (k === "exclusiva" && !s.modelo) return c.appendChild(cartao("cadeado", "Melhoria exclusiva", "Aparece depois da assembleia. Cada linha política tem a sua."));
        c.appendChild(melhoria(k));
      });
      if (sedeAberta()) ["tamanho", "nucleo", "reuniao"].forEach(function (k) { c.appendChild(CAP.melhoria(k)); });
    }, "melhorias");
    if (typeof foco === "string") { var e = camada.querySelector('[data-mel="' + foco + '"]'); if (e) e.scrollIntoView({ block: "center" }); }
  }
  function cartao(icone, titulo, texto, resto) { return el("div", { class: "cartao" }, [el("div", { class: "ico", html: ic(icone) }), el("div", {}, [el("h3", { txt: titulo }), el("p", { txt: texto })]), resto && resto.acao]); }

  var INSATISFEITO = "O grupo está insatisfeito e não cumpre tarefa. Converse com os colegas ou estude para animar o pessoal.";
  function nLivres() { var n = M.disponiveis(s); return num(n) + (n === 1 ? " livre" : " livres"); }
  function livres() { return numero(nLivres(), M.ocupados(s) ? num(M.ocupados(s)) + " em tarefa · grupo " + M.satisfacao(s) : "Ninguém em tarefa · grupo " + M.satisfacao(s), M.satisfacao(s) === "insatisfeito" ? "ruim" : ""); }
  function efeito(tipo, txt) { return el("li", { class: tipo }, [el("span", { "aria-hidden": "true", txt: tipo === "sobe" ? "▲" : "▼" }), el("span", { txt: txt })]); }
  function pMural() {
    abrirPainel("Mural", function (c) {
      if (s.up.mural) {
        var pode = M.podePanfletar(s), b = btn(s.panfletagem ? "Encerrar panfletagem" : "Iniciar panfletagem (" + N.tarefas.panfletagem + " militantes)", comOGrupo(function () { if (!s.panfletagem && M.podePanfletar(s)) return refazPainel(); s.panfletagem = !s.panfletagem; mudou(); aviso(s.panfletagem ? "O grupo saiu para panfletar" : "Panfletagem encerrada", "panfleto"); refazPainel(); pintar(); }), s.panfletagem ? "cl" : "am", "panfleto");
        if (pode) b.disabled = true;
        c.appendChild(livres());
        if (pode === "satisfacao") c.appendChild(el("p", { class: "lembrete ruim", txt: INSATISFEITO }));
        if (pode === "ocupados") c.appendChild(el("p", { class: "lembrete ruim", txt: s.militantes < N.tarefas.panfletagem ? "A panfletagem precisa de " + N.tarefas.panfletagem + " militantes. Converse com os colegas para trazer mais gente." : "Faltam militantes livres. Espere uma tarefa terminar ou traga mais gente." }));
        if (pode === "fundos") c.appendChild(el("p", { class: "lembrete ruim", txt: "Falta dinheiro para a gráfica: a panfletagem custa " + reais(M.custoPanfletagem(s)) + " por dia." }));
        if (s.panfletagem && M.satisfacao(s) === "insatisfeito") c.appendChild(el("p", { class: "lembrete ruim", txt: INSATISFEITO + " Enquanto isso, ninguém chega pela panfletagem." }));
        c.appendChild(cartao("panfleto", s.panfletagem ? "Panfletagem na rua" : "Panfletagem parada", "O grupo entrega panfletos " + (sedeAberta() ? "pela cidade" : "na porta do porto") + ". Chegam cerca de " + dec(M.panfletagem(s)) + " pessoas a cada amanhecer, até com o jogo fechado.", { acao: el("div", { class: "larga-toda" }, [el("ul", { class: "efeitos" }, [efeito("baixa", "Gráfica: " + reais(M.custoPanfletagem(s)) + " a cada amanhecer"), efeito("baixa", "Tarefa cansativa: −" + N.cansaco.panfletagem + " de felicidade a cada amanhecer")]), b]) }));
        if (lotado()) c.appendChild(el("p", { class: "lembrete ruim", txt: "O grupo está lotado: quem chegar pela panfletagem vai embora. " + ondeCabe() }));
      }
      c.appendChild(melhoria("mural", true)); if (CAP && s.c1) CAP.mural(c);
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
  function andamento(r) { return el("div", { class: "larga-toda" }, [el("div", { class: "barrinha" }, el("i", { "data-de": r.comeco, "data-fim": r.fim })), el("p", { css: "text-align:right;margin-top:4px", txt: "Fica pronta " + quando(r.fim) })]); }
  function emAndamento(r) { var x = N.rifas[r.i]; return cartao(r.f ? "mao" : "rifa", (r.f ? "Festa: " : "Rifa: ") + x.nome, militantes(r.n || x.ocupa) + ". No fim, entram " + reais(M.valorRifa(s, r.i, r.f)) + (r.f ? " e o grupo se anima." : "."), { acao: andamento(r) }); }
  function pCozinha() {
    abrirPainel("Cozinha", function (c) {
      c.appendChild(livres());
      if (s.rifas.length) { c.appendChild(el("h3", { class: "sec", txt: "Rifas na rua" })); s.rifas.forEach(function (r) { c.appendChild(emAndamento(r)); }); }
      c.appendChild(el("h3", { class: "sec", txt: "Fazer uma rifa" }));
      N.rifas.forEach(function (r, i) {
        var tem = M.rifasIguais(s, i);
        /* a mesma rifa serve a uma coisa só: juntar dinheiro, que cansa, ou virar festa, que anima e pede mais gente */
        function lado(f) {
          var p = M.podeRifa(s, i, f), n = M.ocupaRifa(s, i, f), falta = n - M.disponiveis(s), sobra = M.valorRifa(s, i, f) - r.custo;
          var txt = { limite: "Espere uma terminar", satisfacao: "Grupo insatisfeito", ocupados: falta === 1 ? "Falta 1 livre" : "Faltam " + falta + " livres", mural: "Monte o mural antes", militantes: "Pede " + militantes(n), fundos: "Faltam " + reais(Math.ceil(r.custo - s.fundos)) }[p];
          var b = btn(p ? txt : f ? "Festejar" : "Arrecadar", comOGrupo(function () { if (M.rifar(s, i, tempo(), f)) { mudou(); Som.efeito("toque"); aviso(f ? "Festa marcada!" : "Rifa na rua!", "rifa"); refazPainel(); pintar(); } }), f ? "" : "am", null); if (p) b.disabled = true;
          return el("div", { class: "lado-r" + (f ? " festa" : "") }, [el("h4", { txt: f ? "Festa" : "Dinheiro" }), el("ul", { class: "efeitos" }, [f ? efeito("sobe", "Felicidade: +" + dec(M.quantoAnima(s, "festa", r.alegria, tempo()))) : efeito("baixa", "Felicidade: −" + dec(r.cansa)), f ? el("li", { class: "igual" }, [el("span", { "aria-hidden": "true", txt: "=" }), el("span", { txt: "Só paga o custo" })]) : efeito("sobe", "Sobram " + reais(sobra)), el("li", { class: "igual" }, [el("span", { html: ic("gente") }), el("span", { txt: militantes(n) })])]), b]);
        }
        c.appendChild(cartao("rifa", r.nome, C.exp.rifas[i], { acao: el("div", { class: "larga-toda" }, [el("p", { class: "nota" }, ["Custa " + reais(r.custo) + ". Fica pronta " + quando(tempo() + M.minutosRifa(s, i, tempo()) * MIN) + " (" + duracao(M.minutosRifa(s, i, tempo()) * MIN) + " de verdade).", tem ? el("b", { class: "quantas", txt: tem + " de " + N.rifas_iguais + " na rua" }) : null]), el("div", { class: "dois lados-r" }, [lado(0), lado(1)])]) }));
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
      if (!M.ocupados(s)) c.appendChild(el("p", { class: "nota", txt: "Nenhuma por enquanto. A panfletagem começa no mural, e as rifas, na cozinha." }));
      if (CAP) CAP.tarefas(c);
      if (s.panfletagem) c.appendChild(cartao("panfleto", "Panfletagem", militantes(N.tarefas.panfletagem) + ". Chegam cerca de " + dec(M.panfletagem(s)) + " pessoas a cada amanhecer, e a gráfica custa " + reais(M.custoPanfletagem(s)) + ". Vai até o grupo encerrar."));
      s.rifas.forEach(function (r) { c.appendChild(emAndamento(r)); });
      if (s.up.mural) c.appendChild(el("div", { class: "dois" }, [btn("Mural", pMural, "cl", "mural"), btn("Cozinha", pCozinha, "cl", "rifa")]));
      var NOME = { grande: "Grupo grande: é mais gente para ouvir", dia: "Cansaço do dia a dia", panfletagem: "Panfletagem, que é cansativa", tarefas: "Muitas tarefas ao mesmo tempo" }, cai = M.desgaste(s, t);
      c.appendChild(el("h3", { class: "sec", txt: "Felicidade: " + Math.round(s.felicidade) + "%, grupo " + M.satisfacao(s) }));
      c.appendChild(el("p", { class: "nota", txt: "O que baixa, a cada amanhecer:" }));
      c.appendChild(el("ul", { class: "efeitos" }, cai.map(function (x) { return efeito(x[1] < 0 ? "sobe" : "baixa", (NOME[x[0]] || CAP.motivos[x[0]]) + (x[1] < 0 ? ": +" : ": −") + dec(Math.abs(x[1]))); })));
      c.appendChild(el("p", { class: "nota", txt: "O que aumenta:" }));
      c.appendChild(el("ul", { class: "efeitos" }, s.rifas.filter(function (r) { return r.f; }).map(function (r) { return efeito("sobe", "Festa: " + N.rifas[r.i].nome + ", quando terminar: +" + dec(M.quantoAnima(s, "festa", N.rifas[r.i].alegria, t))); }).concat([efeito("sobe", "Próxima conversa que convence: +" + dec(M.quantoAnima(s, "conversa", N.felicidade.conversa, t))), efeito("sobe", "Acerto no estudo: +" + N.felicidade.acerto)])));
      if (CAP) CAP.quadro(c);
      c.appendChild(el("h3", { class: "sec", txt: "Balanço do grupo" }));
      c.appendChild(el("ul", { class: "linhas" }, [
        li("Militantes", num(s.militantes) + " de " + M.lugares(s)), li("Próxima cotização", "às " + abre()), li("Valor previsto", reais(previsto(t))),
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
      if (!grupoAqui()) c.appendChild(el("p", { class: "lembrete", txt: "O grupo se encontra de dia, das " + abre() + " às " + fecha() + ". Agora dá para ler e revisar por conta própria." }));
      else if (M.podeAssembleia(s)) c.appendChild(cartao("gente", "Assembleia", "O grupo cresceu. Que organização vamos ser?", { acao: btn("Chamar a assembleia", comOGrupo(assembleia), "", "gente") }));
      if (grupoAqui() && !s.comissao && M.comissao(s).pronta) c.appendChild(cartao("pauta", "Comissão de fábrica", "Está tudo pronto.", { acao: btn("Formar por " + reais(M.comissao(s).custo), comOGrupo(formar), "", "pauta") }));
      trilha(c, t, prox);
      if (s.modelo && !s.comissao) {
        c.appendChild(el("h3", { class: "sec", txt: "Formar a comissão de fábrica" })); c.appendChild(el("p", { class: "nota", txt: C.exp.comissao }));
        c.appendChild(el("ul", { class: "linhas" }, M.comissao(s).itens.map(function (i) { var ok = i.tem >= i.pede, v = i.dinheiro ? reais : num; return el("li", { class: ok ? "ok" : "" }, [el("span", { txt: i.nome }), el("b", { txt: ok ? "✓ " + v(i.pede) : v(i.tem) + " de " + v(i.pede) })]); })));
      }
      c.appendChild(melhoria("estudo", true));
    }, bib ? "estudo" : "mesa");
    pintar();
  }
  function trilha(c, t, prox) {
      c.appendChild(el("h3", { class: "sec", txt: "Estudar: " + C.exp.livro.titulo }));
      var tr = el("div", { class: "trilha" });
      var ref = prox || C.trechos[C.trechos.length - 1], bl = blocoDe(ref); if (s.c1) c.appendChild(el("p", { class: "nota", txt: prox ? "Bloco " + bl + " de " + N.cap1.blocos + ": " + (C.cap1.blocos[bl - 1] || "") : "Livro terminado! Dá para reler na estante de casa." }));
      livroTodo().filter(function (x) { return blocoDe(x) === bl; }).forEach(function (x, i) {
        var e = s.trechos[x.id] || {}, vez = prox && prox.id === x.id, preso = vez && t < (e.trava || 0);
        var b = el("button", { type: "button", class: e.pronto ? "feito" : vez && !preso ? "vez" : "", "aria-label": "Trecho " + (i + 1) + ": " + x.titulo + (e.pronto ? ", estudado" : ""), clique: function () { ler(x.id); } }, [el("span", { txt: i + 1 }), el("span", { html: ic(e.pronto ? "certo" : preso ? "relogio" : vez ? "livro" : "cadeado") })]);
        if (!e.pronto && !vez) b.disabled = true;
        tr.appendChild(b);
      });
      c.appendChild(tr);
      if (prox) {
        var e = s.trechos[prox.id] || {};
        if (t < (e.trava || 0)) { c.appendChild(el("p", { class: "lembrete", txt: "“" + prox.titulo + "” volta " + quando(e.trava) + ". Dá para reler enquanto isso." })); refazEm(e.trava); }
        else c.appendChild(btn((!grupoAqui() ? e.lido ? "Reler: " : "Ler: " : e.lido ? "Continuar: " : "Estudar: ") + prox.titulo, function () { ler(prox.id); }, "", "livro"));
      }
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
  /* As perguntas são feitas com o grupo, sempre de dia: no porto ou na biblioteca. Sozinho, dá para adiantar a leitura. */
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
    else if (t < e.trava) { ir = btn("", function () {}); ir.disabled = true; ir.lastChild.textContent = "Formação " + quando(e.trava); }
    else if (!grupoAqui()) ir = e.lido ? btn("Fechar", fechar, "cl") : btn("Terminei de ler", function () { calma(function () { mudou(); fechar(); aviso("Leitura adiantada! As perguntas são com o grupo, " + naCentral() + (M.bibliotecaAberta(s) ? " ou na biblioteca" : "") + ", das " + abre() + " às " + fecha() + ".", "livro"); }); }, "", "certo");
    else ir = btn("Responder com o grupo", function () { calma(comecar); }, "", "gente");
    function comecar() { mudou(); salomao("formacao", function () { formacao(id); }, "Bora"); }
    folha(el("div", { class: "topo" }, [el("span", { txt: C.exp.livro.titulo + " · " + (i < 5 ? "Trecho " + (i + 1) : "Bloco " + blocoDe(x) + ", trecho " + (i % 5 + 1)) }), botaoX()]),
      el("div", { class: "rola" }, [el("h1", { txt: x.titulo }), el("div", { class: "obra" }, comGlossario(x, mostra)), x.nota ? el("p", { class: "nota", css: "margin-top:16px", txt: x.nota }) : null]),
      el("div", { class: "pe" }, [dica, btn("Explica pra mim", function () { fala(x.autor, x.autor === "marx" ? "Marx explica" : "Engels explica", x.fala, [["Voltar ao texto", function () { ler(id); }]], { nota: "Fala criada para o jogo. Não é citação." }); }, "am autor"), ir]));
    if (!e.pronto && t < e.trava) refazEm(e.trava, function () { var f = camada.querySelector(".folha"), y = f ? f.scrollTop : 0; ler(id); f = camada.querySelector(".folha"); if (f) f.scrollTop = y; });
    camada.querySelector(".autor").prepend(el("img", { src: retrato(x.autor), alt: "" }));
    pintar();
  }

  /* ---- Perguntas (formação e revisão) ---- */
  var GENTE = ["estivadora", "operador", "conferente", "analista", "cozinheira", "motorista", "vigia"];
  /* o: {q, topo, feito(certo), so}. "so": revisão por conta própria, no caderno, sem ninguém perguntando. */
  function perguntar(o) {
    var q = o.q, quem = GENTE[(q.id.charCodeAt(0) * 5 + q.id.charCodeAt(2)) % GENTE.length], area = el("div", { class: "acoes" }), travou = false, at = o.so ? null : Ator.criar(quem);
    painel = { fala: true }; guardaCartaz(); avisos.textContent = ""; limpar();
    camada.appendChild(el("div", { class: "veu forte" }));
    if (o.so) camada.appendChild(el("section", { class: "fala caderno", role: "dialog", "aria-modal": "true", "aria-label": "Revisão" }, [o.topo, el("div", { class: "texto" }, [el("div", { class: "pagina" }, [el("small", { txt: "Caderno de estudo" }), el("div", { txt: q.enunciado })]), area])]));
    else { camada.appendChild(el("section", { class: "fala prova", role: "dialog", "aria-modal": "true", "aria-label": "Pergunta" }, [o.topo, at, el("div", { class: "texto" }, [el("div", { class: "balao", txt: q.enunciado }), area])])); dizer(at, quem, q.enunciado); }
    function fim(certo, bt, dado) {
      if (travou) return; travou = true; Som.calar(); Som.efeito(certo ? "certo" : "errado");
      area.querySelectorAll(".op").forEach(function (b) { b.disabled = true; if (b !== bt) b.remove(); });
      bt.classList.add(certo ? "certa" : "errada");
      if (!certo) { var ruim = o.feito(false), p = painel; return setTimeout(function () { if (painel === p) autorExplica(q, dado || bt.textContent, ruim); }, s.calmo ? 0 : 750); }
      var r = o.feito(certo), b = btn(r.rotulo, r.f, certo ? "am" : "cl");
      area.appendChild(el("div", { class: "res " + (certo ? "b" : "r"), role: "status" }, [el("b", { txt: r.titulo }), el("span", { txt: r.texto })])); area.appendChild(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "end" });
    }
    if (q.tipo === "vf") [["Verdadeiro", true], ["Falso", false]].forEach(function (v) { area.appendChild(el("button", { type: "button", class: "op", txt: v[0], clique: function () { fim(q.certa === v[1], this); } })); });
    else if (q.tipo === "ligar") {
      var pares = mistura(q.pares), i = 0, bom = true;
      (function passo() {
        area.textContent = "";
        area.appendChild(el("p", { css: "margin-bottom:10px" }, [el("b", { class: "an", css: "font-size:23px;color:var(--am)", txt: pares[i][0] }), el("span", { css: "float:right;color:#fff", txt: (i + 1) + " de " + pares.length })]));
        mistura(q.opcoes).forEach(function (t) { area.appendChild(el("button", { type: "button", class: "op", txt: t, clique: function () { if (t !== pares[i][1]) bom = false; if (!bom || ++i === pares.length) fim(bom, this, pares[bom ? 0 : i][0] + ": " + t); else passo(); } })); });
      })();
    } else mistura(q.opcoes.map(function (t, i) { return [t, i]; })).forEach(function (v) { area.appendChild(el("button", { type: "button", class: "op", txt: v[0], clique: function () { fim(v[1] === q.certa, this); } })); });
  }
  /* Errou: quem escreveu o texto aparece, mostra o que a pessoa marcou, o que era certo e por quê. */
  function autorExplica(q, dado, r) {
    var x = trechoDe("t" + q.id.split(".")[0]), nome = x.autor.charAt(0).toUpperCase() + x.autor.slice(1);
    var certo = q.tipo === "vf" ? [q.certa ? "Verdadeiro" : "Falso"] : q.tipo === "ligar" ? q.pares.map(function (p) { return p[0] + ": " + p[1]; }) : [q.opcoes[q.certa]];
    var cx = fala(x.autor, nome + " explica", q.porque, [[r.rotulo, r.f]]), balao = cx.querySelector(".balao");
    cx.classList.add("explica");
    balao.insertBefore(el("div", { class: "correcao" }, [el("p", { class: "perg", txt: q.enunciado }),
      el("p", { class: "nao" }, [el("b", { txt: "Você marcou" }), el("span", { txt: dado })]),
      el("p", { class: "sim" }, [el("b", { txt: certo.length > 1 ? "As ligações certas" : "O certo é" })].concat(certo.map(function (t) { return el("span", { txt: t }); })))]), balao.children[1]);
    balao.appendChild(el("p", { class: "volta-em", role: "status", txt: r.texto }));
  }
  function subiu() {
    momento = true;
    var n = M.nivel(s), abre = Object.keys(s.up).filter(function (k) { var x = M.melhoria(s, k); return x && x.pede === n; }).map(function (k) { return M.melhoria(s, k).nome; }).concat(s.c1 ? CAP.nivel() : []);
    destaque({ ic: "livro", titulo: "Consciência nível " + n + "!", txt: abre.length ? "Agora dá para melhorar: " + abre.join(", ") + "." : "O grupo entende melhor a própria situação.", som: "melhoria", tipo: "festa" });
  }
  function formacao(id) {
    var x = trechoDe(id), e = M.trecho(s, id), q = x.perguntas.filter(function (q) { return e.certas.indexOf(q.id) < 0; })[0];
    if (!q || tempo() < e.trava) return ler(id);
    var bolas = el("div", { class: "bolas", role: "img", "aria-label": e.certas.length + " de 5 certas" });
    x.perguntas.forEach(function (_, i) { bolas.appendChild(el("i", { class: i < e.certas.length ? "s" : i === e.certas.length ? "a" : "" })); });
    perguntar({ q: q, topo: el("div", { class: "topo" }, [bolas, botaoX()]), feito: function (certo) {
      var r = M.responder(s, id, q.id, certo, x.perguntas.length, tempo()); mudou(); pintar();
      if (!certo) return { texto: (r.ganho ? r.ganho + " de Consciência. " : "") + "Este trecho volta " + quando(s.trechos[id].trava) + ". O que você acertou continua valendo.", rotulo: "Voltar ao grupo", f: function () { salomao("primeiro_erro", fechar, "Certo"); } };
      return { titulo: "Certo! +" + r.ganho + " de Consciência", texto: q.porque, rotulo: r.pronto ? "Concluir" : "Próxima", f: function () {
        if (r.subiu) subiu();
        if (r.pronto) { fechar(); aviso("“" + x.titulo + "” estudado!", "livro"); novidades(); } else formacao(id);
      } };
    } });
  }
  function novidades() {
    if (painel) return;
    if (M.bibliotecaAberta(s) && !s.vistas.f_biblioteca) { lugarAtual = "mapa"; mudaCena(); return salomao("biblioteca", fechar, "Vou lá ver"); }
    if (M.podeAssembleia(s) && !s.vistas.aviso_ass) { visto("aviso_ass"); mudou(); destaque({ ic: "gente", titulo: "O grupo quer uma assembleia!", txt: "Chame na mesa do grupo, " + naCentral() + ".", som: "gente", tipo: "festa" }); }
  }

  /* ---- Casa e biblioteca: livros, revisão e glossário ---- */
  function lidos() { return C.trechos.filter(function (t) { return (s.trechos[t.id] || {}).pronto; }); }
  function capa() { return el("span", { class: "capa", "aria-hidden": "true" }, [el("i", { txt: C.exp.livro.titulo }), el("small", { txt: "Marx e Engels" })]); }
  function pLivros() {
    abrirPainel("Livros lidos", function (c) {
      var n = lidos().length, T = livroTodo().length;
      if (!n) return c.appendChild(el("p", { class: "lembrete", txt: "A estante ainda está vazia. Quando o grupo concluir um trecho, o livro aparece aqui." }));
      c.appendChild(el("div", { class: "livro" }, [capa(), el("div", {}, [el("h3", { txt: C.exp.livro.titulo }), el("p", { txt: C.exp.livro.autor + ", " + C.exp.livro.ano }), el("div", { class: "barrinha" }, el("i", { css: "width:" + n / T * 100 + "%" })), el("p", { txt: n + " de " + T + " trechos estudados" })]), btn("Reler", pReler, "", "livro")]));
    }, "livros");
  }
  function pReler() {
    abrirPainel("Escolha o trecho", function (c) {
      var ja = lidos(); c.appendChild(el("div", { class: "livro pq" }, [capa(), el("div", {}, [el("h3", { txt: C.exp.livro.titulo }), el("p", { txt: C.exp.livro.autor })])]));
      livroTodo().slice(0, Math.max(5, ja.length + 1)).forEach(function (x, i) { var ok = ja.indexOf(x) >= 0, b = el("button", { type: "button", class: "linha", clique: function () { ler(x.id); } }, [el("b", { txt: i + 1 }), el("span", { txt: ok ? x.titulo : "Ainda não estudado" }), el("span", { html: ic(ok ? "livro" : "cadeado") })]); b.disabled = !ok; c.appendChild(b); });
      c.appendChild(btn("Voltar à estante", pLivros, "cl"));
    });
  }
  function pCaderno() {
    abrirPainel("Caderno de estudo", function (c) {
      var p = livre(), e = p && (s.trechos[p.id] || {});
      if (p) c.appendChild(cartao("livro", p.titulo, e.lido ? "Leitura adiantada. As perguntas são com o grupo, de dia, " + naCentral() + (M.bibliotecaAberta(s) ? " ou na biblioteca." : ".") : "O próximo trecho do " + C.exp.livro.titulo + ". Lendo agora, no grupo é só responder.", { acao: btn(e.lido ? "Reler" : "Ler com calma", function () { ler(p.id); }, e.lido ? "cl" : "", "livro") }));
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
    revisaoDoDia(c);
    c.appendChild(btn("Ver a recompensa diária", DIARIA.abre, "cl", "exclusiva"));
  }
  function revisaoDoDia(c) {
    var r = M.revisao(s, tempo()), fila = M.filaRevisao(s), T = N.meta_diaria.perguntas;
    if (r.feitas >= T) return c.appendChild(cartao("certo", "Meta de hoje cumprida!", s.dobro > 1 ? "As próximas " + s.dobro + " cotizações valem o dobro." : s.dobro ? "A próxima cotização vale o dobro." : "Amanhã tem mais."));
    if (!fila.length) return c.appendChild(cartao("cadeado", "Revisão diária", "Conclua um trecho com o grupo para ter o que revisar."));
    c.appendChild(cartao("exclusiva", "Revisão de hoje: " + r.feitas + " de " + T, "Cumprir a meta dobra as próximas " + N.meta_diaria.bonus_cotizacoes + " cotizações. Aqui, errar não tira pontos.", { acao: btn(r.feitas ? "Continuar" : "Começar", revisar, "", "livro") }));
  }
  function pRevisao() { abrirPainel("Revisão diária", cartaoRevisao, "revisao"); }
  function revisar() {
    var fila = M.filaRevisao(s), r = M.revisao(s, tempo()), q = fila.length && pergunta(fila[0]);
    if (!q || r.feitas >= N.meta_diaria.perguntas) return pRevisao();
    perguntar({ q: q, so: true, topo: el("div", { class: "topo" }, [el("span", { txt: "Revisão · " + (r.feitas + 1) + " de " + N.meta_diaria.perguntas }), botaoX()]), feito: function (certo) {
      var x = M.revisar(s, q.id, certo, tempo()); mudou(); pintar();
      return { titulo: "Certo! +" + x.ganho + " de Consciência", texto: certo ? q.porque : "Ela volta para a fila. Vale reler “" + trechoDe("t" + q.id.split(".")[0]).titulo + "”.", rotulo: x.fim ? "Concluir a meta" : "Próxima", f: function () { if (x.fim) destaque({ ic: "exclusiva", titulo: "Meta do dia cumprida!", txt: "As próximas " + s.dobro + " cotizações valem o dobro.", som: "melhoria", tipo: "festa" }); if (x.subiu) subiu(); if (x.fim) DIARIA.abre(); else revisar(); } };
    } });
  }

  /* ---- Assembleia ---- */
  var DEFENDE = { leninista: "operador", anarquista: "estivadora", "social-democrata": "analista", trotskista: "motorista", maoista: "cozinheira", zapatista: "conferente" };
  function efeitos(k) { var e = C.exp.modelos[k]; return el("ul", { class: "pros" }, [["mais", "Vantagem", e.vantagem], ["menos", "Desvantagem", e.desvantagem], ["so", "Melhoria exclusiva", e.exclusiva]].map(function (p) { return el("li", { class: p[0] }, [el("b", { txt: p[1] }), el("span", { txt: p[2] })]); })); }
  function assembleia() { salomao("assembleia", function () { escolher(null, mistura(Object.keys(C.modelos))); }, "Ouvir os seis"); }
  /* Seis colegas, três por tela. A ordem é sorteada, para nenhuma linha sair na frente. */
  function escolher(sel, ordem, tela) {
    tela = sel ? Math.floor(ordem.indexOf(sel) / 3) : tela || 0;
    abrirPainel("Assembleia", function (c) {
      c.appendChild(el("div", { class: "vira" }, [el("button", { type: "button", class: "mini", "aria-label": "Colegas anteriores", html: ic("volta"), clique: function () { escolher(null, ordem, 1 - tela); } }), el("span", { txt: "Colegas " + (tela * 3 + 1) + " a " + (tela * 3 + 3) + " de 6" }), el("button", { type: "button", class: "mini vai", "aria-label": "Próximos colegas", html: ic("volta"), clique: function () { escolher(null, ordem, 1 - tela); } })]));
      c.appendChild(el("div", { class: "tres" }, ordem.slice(tela * 3, tela * 3 + 3).map(function (k) { return el("button", { type: "button", "aria-pressed": String(sel === k), clique: function () { escolher(k, ordem); if (sel !== k) Som.falar(DEFENDE[k], C.modelos[k].fala); } }, [el("img", { src: retrato(DEFENDE[k]), alt: "" }), el("span", { txt: C.modelos[k].nome })]); })));
      if (!sel) { c.appendChild(el("p", { class: "grande", txt: "Toque em cada colega para ouvir a defesa." })); return c.appendChild(btn(tela ? "Ver os três primeiros" : "Ver os outros três", function () { escolher(null, ordem, 1 - tela); }, "cl", "gente")); }
      var m = C.modelos[sel];
      c.appendChild(el("div", { class: "balao", css: "margin-bottom:12px" }, [el("small", { txt: "O que defendemos: " + m.defende, class: "def" }), el("div", { txt: m.fala })]));
      c.appendChild(el("h3", { class: "sec", txt: "O que muda no jogo" })); c.appendChild(efeitos(sel));
      c.appendChild(el("p", { class: "nota", txt: "Para ler: " + m.referencia }));
      c.appendChild(btn("Votar nesta linha", comOGrupo(function () { confirmaLinha(1); })));
    });
    /* A linha não muda mais: são três confirmações, cada uma diferente, e a última é de segurar o botão. */
    function confirmaLinha(n) {
      var L = C.linha, nome = C.modelos[sel].nome.toLowerCase(), volta = function () { escolher(sel, ordem); };
      abrirPainel("Confirmação " + n + " de 3", function (d) {
        d.appendChild(el("div", { class: "passos-c", "aria-hidden": "true" }, [1, 2, 3].map(function (x) { return el("i", { class: x <= n ? "s" : "" }); })));
        d.appendChild(el("p", { class: "grande", txt: L["p" + n].split("{linha}").join(nome) }));
        if (n === 2) d.appendChild(efeitos(sel));
        if (n === 3) d.appendChild(el("p", { class: "lembrete", txt: L.nova }));
        d.appendChild(btn("Voltar", volta, "am", "volta"));
        if (n < 3) return d.appendChild(btn(n === 1 ? "Sim, quero esta linha" : "Entendi, continuar", comOGrupo(function () { confirmaLinha(n + 1); }), "cl"));
        d.appendChild(segurar("Segure para aprovar", 2000, comOGrupo(function () { s.modelo = sel; mudou(); fala(DEFENDE[sel], "O grupo", C.decisao.replace("{modelo}", C.modelos[sel].nome.toLowerCase()), [["Criar nome e bandeira", function () { salomao("definitivo", function () { identidade(true); }, "Entendi"); }]]); })));
      });
    }
    camada.querySelector(".painel").scrollTop = 0;
  }

  /* Botão que só vale depois de apertado por um tempo. Soltar antes cancela. */
  function segurar(rot, ms, f) {
    var b = el("button", { type: "button", class: "btn cl segura" }, [el("i", { "aria-hidden": "true" }), el("span", { txt: rot })]), tm = null;
    b.style.setProperty("--t", ms + "ms");
    function vai(e) { if (tm || (e.type === "keydown" && e.key !== "Enter" && e.key !== " ")) return; e.preventDefault(); b.classList.add("indo"); tm = setTimeout(function () { tm = null; b.classList.remove("indo"); f(); }, ms); }
    function para() { clearTimeout(tm); tm = null; b.classList.remove("indo"); }
    b.addEventListener("pointerdown", vai); b.addEventListener("keydown", vai);
    ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"].forEach(function (n) { b.addEventListener(n, para); }); b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    return b;
  }

  /* ---- Editor de bandeira ---- */
  function identidade(primeira, pronta) {
    var b = JSON.parse(JSON.stringify(s.bandeira || Bandeira.nova())), nome = s.nome, aba = primeira === true ? "nome" : "modelo", parte = 0, obj = b.o.length ? 0 : -1, FIM = "Bandeira e nome", PRONTAS = Bandeira.PRONTAS || {}, minhas = Object.keys(PRONTAS).filter(function (k) { return LOJA.tem("bandeira:" + k) || k === b.p; });
    if (pronta && PRONTAS[pronta]) { b.p = pronta; b.o = []; obj = -1; }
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
        c.appendChild(el("div", { class: "grade" }, Object.keys(Bandeira.MODELOS).map(function (k) { return el("button", { type: "button", "aria-pressed": String(!b.p && b.m === k), "aria-label": Bandeira.MODELOS[k][0], title: Bandeira.MODELOS[k][0], html: Bandeira.desenho({ m: k, c: preenche(k), o: [] }), clique: function () { b.c = preenche(k); b.m = k; delete b.p; refazPainel(); } }); })));
        if (minhas.length) {
          c.appendChild(el("h3", { class: "sec", txt: "Da loja" }));
          c.appendChild(el("div", { class: "grade" }, minhas.map(function (k) { return el("button", { type: "button", "aria-pressed": String(b.p === k), "aria-label": PRONTAS[k][0], title: PRONTAS[k][0], html: Bandeira.desenho({ p: k }), clique: function () { b.p = k; b.o = []; obj = -1; refazPainel(); } }); })));
        }
      } else if (aba === "cores" && b.p) {
        c.appendChild(el("p", { class: "nota", txt: "Esta bandeira da loja já vem com as cores dela. Para escolher as cores, volte a um modelo." }));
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
          c.appendChild(el("div", { class: "grade c6" }, Object.keys(Bandeira.OBJETOS).filter(function (k) { return !(Bandeira.PAGOS || {})[k] || o.i === k || LOJA.tem("simbolo:" + k); }).map(function (k) { return el("button", { type: "button", "aria-pressed": String(o.i === k), "aria-label": Bandeira.OBJETOS[k][0], title: Bandeira.OBJETOS[k][0], html: Bandeira.simbolo(k, "roxo"), clique: function () { o.i = k; refazPainel(); } }); })));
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
    var pano = el("canvas", { class: "tremula", role: "img", "aria-label": "Bandeira do grupo ao vento" }), dias = M.dia(s, s.comissao) + 1, cartas = C.album.cartas.filter(function (c) { return s.album[c.id]; });
    var li = function (a, b) { return el("li", {}, [el("span", { txt: a }), el("b", { txt: b })]); };
    var fila = el("div", { class: "fila", "aria-hidden": "true" }, ["estivadora", "operador", "eu", "conferente", "analista"].map(function (q) { return q === "eu" ? (s.boneco ? el("span", { class: "voce", html: MAIS.boneco(s.boneco, { busto: true }) }) : null) : el("img", { src: retrato(q), alt: "" }); }));
    var cx = el("section", { class: "fimcena", role: "dialog", "aria-label": "Fim do Prólogo" }, [
      el("h1", { txt: "Fim do Prólogo" }), el("div", { class: "lado" }, [el("div", { class: "mastro" }, pano), el("p", { class: "an nome", txt: s.nome }), fila]), el("div", { class: "lado" }, [
      el("p", { class: "conto", txt: "Eram quatro na mesa do refeitório. Hoje são " + num(s.militantes) + ". A pauta foi entregue, e a empresa vai ter que responder." }),
      el("h2", { txt: "O balanço da luta" }),
      el("ul", { class: "linhas" }, [li("Dias no porto", num(dias)), li("Pessoas que entraram", num(s.total.recrutados)), li("Conversas", num(s.conversas)), li("Dinheiro arrecadado", reais(s.total.arrecadado)), li("Perguntas certas", num(s.total.acertos)), li("Linha política", C.modelos[s.modelo].nome)]),
      el("div", { class: "resumo-f" }, [el("h3", { txt: "O que vocês estudaram" }), el("p", { class: "nota", txt: C.exp.livro.titulo + ", de " + C.exp.livro.autor }), el("ol", {}, lidos().slice(0, 5).map(function (x) { return el("li", { txt: x.titulo }); }))]),
      el("div", { class: "resumo-f" }, [el("h3", { txt: "Cartas ganhas: " + cartas.length + " de " + C.album.cartas.length }), el("p", { txt: cartas.length ? cartas.map(function (c) { return c.n; }).join(", ") + "." : "Nenhuma por enquanto." })]),
      el("p", { class: "vem" }, [el("b", { txt: "Capítulo 1" }), "A história continua em Cargueiro Azul, agora com a cidade inteira."]),
      s.c1 ? null : btn("Começar o Capítulo 1", function () { fechar(); CAP.comecar(); }, "am", "exclusiva"), btn("Continuar jogando", function () { irPara("mapa"); }, s.c1 ? "am" : "cl")])]);
    camada.appendChild(cx); Bandeira.tremular(pano, s.bandeira, !!s.calmo); if (!s.calmo) MAIS.fogos(cx, 7); Som.premio("lendaria");
  }

  /* cena de fim de capítulo: { titulo, sub, conto, linhas, vem } */
  function fimCena(o) {
    painel = { fim: true }; limpar(); var pano = el("canvas", { class: "tremula", role: "img", "aria-label": "Bandeira do grupo ao vento" });
    var cx = el("section", { class: "fimcena", role: "dialog", "aria-label": o.titulo }, [el("h1", { txt: o.titulo }), el("div", { class: "lado" }, [el("div", { class: "mastro" }, pano), el("p", { class: "an nome", txt: s.nome }), el("p", { class: "conto sub", txt: o.sub })]), el("div", { class: "lado" }, [el("p", { class: "conto", txt: o.conto }), el("h2", { txt: "O balanço da luta" }),
      el("ul", { class: "linhas" }, o.linhas.map(function (l) { return el("li", {}, [el("span", { txt: l[0] }), el("b", { txt: l[1] })]); })), el("p", { class: "vem" }, [el("b", { txt: o.vem[0] }), o.vem[1]]), btn("Continuar jogando", function () { irPara("mapa"); }, "am")])]);
    camada.appendChild(cx); Bandeira.tremular(pano, s.bandeira, !!s.calmo); if (!s.calmo) MAIS.fogos(cx, 9); Som.premio("lendaria");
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
    PARQUE.esquece(); lugarAtual = "mapa"; ant = {}; momento = false; cartaz.textContent = ""; clearTimeout(cartazAberto); cartazAberto = noCartaz = null; filaCartaz = [];
    var r = chegar(); sujo = true; salvar(); ajustar(); mudaCena(); ant.noite = noite(); painel = null; limpar(); comecar(r);
  }
  function apagar(i) { conta.partidas[i] = null; if (i === conta.atual) { naCapa = true; PARQUE.esquece(); lugarAtual = "mapa"; var velho = s, outra = [0, 1, 2].filter(function (j) { return comecada(conta.partidas[j]); })[0]; s = null; if (outra != null) { conta.atual = outra; s = conta.partidas[outra]; chegar(); } else s = conta.partidas[i] = partidaNova(); s.letra = velho.letra; s.calmo = velho.calmo; s.som = velho.som; ant = {}; mudaCena(); } sujo = true; salvar(); }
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
    c.appendChild(btn("Testar som", testarSom, "cl", "som"));
  }
  /* Ajuda a descobrir por que não sai som em um aparelho: testa três jeitos de tocar e mostra um código para mandar à equipe. */
  function testarSom() {
    var etapa = 0;
    function relato() { var e = Som.relato(); return "estado " + e.estado + " · relógio " + (e.anda ? "anda" : "parado") + " · " + e.taxa + " Hz · modo " + e.modo + " · volumes " + [e.musica, e.voz, e.efeito].map(function (v) { return Math.round(v * 100); }).join("/") + (e.mudo ? " · mudo" : ""); }
    function tela(depois) {
      abrirPainel("Testar som", function (c) {
        if (Som.cfg.mudo) { c.appendChild(el("p", { class: "lembrete ruim", txt: "O som do jogo está desligado." })); return c.appendChild(btn("Ligar o som do jogo", function () { som({ mudo: false }); tela(); }, "am", "som")); }
        if (!etapa) { c.appendChild(el("p", { class: "grande", txt: "Aumente o volume de mídia do aparelho e toque no botão. Devem sair três notas." })); return c.appendChild(btn("Tocar as três notas", function () { toca(1); }, "am", "som")); }
        if (depois) return c.appendChild(el("p", { class: "grande", role: "status", txt: "Tocando…" }));
        var e = Som.relato(), ok = e.estado === "running" && e.anda;
        c.appendChild(cartao(ok ? "certo" : "mudo", ok ? "O navegador liberou o áudio" : "O navegador ainda não liberou o áudio", etapa === 3 ? "Este último teste usou o tocador comum do navegador." : ok ? "O jogo está mandando som para o aparelho." : "Toque de novo em “Tocar”. Se continuar, tente fechar e abrir o navegador."));
        c.appendChild(el("p", { class: "grande", txt: "Você ouviu?" }));
        c.appendChild(btn("Ouvi", function () { Som.guardaModo(); fechar(); aviso(etapa === 3 ? "O aparelho toca, mas falta um ajuste no jogo. Mande o código para a equipe." : "Som funcionando!", "som"); }, "am", "certo"));
        c.appendChild(btn(etapa < 3 ? "Não ouvi: tentar de outro jeito" : "Não ouvi nada", function () { if (etapa < 3) toca(etapa + 1); else { etapa = 4; tela(); } }, "cl"));
        if (etapa > 1) {
          c.appendChild(el("h3", { class: "sec", txt: "O que conferir no aparelho" }));
          c.appendChild(el("ul", { class: "topicos" }, ["O volume de mídia é separado do volume do toque: aumente com um vídeo tocando.", "No Chrome: toque no ícone ao lado do endereço, depois em Permissões, e deixe o Som permitido.", "Veja se há fone ou caixa Bluetooth conectada.", "Se abriu o jogo por dentro de outro aplicativo, abra pelo navegador."].map(function (x) { return el("li", {}, [el("span", { html: ic("certo") }), el("span", { txt: x })]); })));
        }
        c.appendChild(el("p", { class: "nota", txt: "Código para mandar à equipe: " + relato() }));
      });
    }
    function toca(n) { etapa = n; Som.testar(n); tela(true); setTimeout(function () { if (painel && painel.titulo === "Testar som") tela(); }, 1700); }
    tela();
  }
  function testeCarta() {
    abrirPainel("Ganhar uma carta", function (c) {
      var A = C.album; c.appendChild(el("p", { class: "nota", txt: "Escolha a raridade para ver a animação. A carta é sorteada entre as que faltam e fica no álbum." }));
      Object.keys(A.raridades).forEach(function (r) { var l = A.cartas.filter(function (x) { return x.r === r && !s.album[x.id]; }), b = btn(A.raridades[r] + (l.length ? "" : ": todas ganhas"), function () { var x = l[Math.floor(Math.random() * l.length)]; M.darCarta(s, x.id, tempo()); s.vistas.testou = 1; mudou(); MAIS.ganhar(x.id, testeCarta); }, "cl", "album"); b.disabled = !l.length; c.appendChild(b); });
    });
  }
  function pular(f) { C.trechos.forEach(function (x) { if (!f(numero_t(x))) return; var e = s.trechos[x.id]; if (e) e.trava = 0; x.perguntas.forEach(function (q) { M.responder(s, x.id, q.id, true, x.perguntas.length, tempo()); }); }); }
  /* atalho de teste: deixa a partida como ela sai do Prólogo */
  function prontoParaCap1() {
    pular(function (n) { return n <= 5; }); s.modelo = s.modelo || "leninista"; s.nome = s.nome || "Grupo de teste"; s.bandeira = s.bandeira || Bandeira.nova(); s.comissao = s.comissao || tempo(); s.explica = !!s.explica;
    ["mural", "caixinha", "estudo"].forEach(function (k) { s.up[k] = Math.max(s.up[k], 2); }); s.up.canto = Math.max(s.up.canto, 3); s.militantes = Math.max(s.militantes, 40); s.fundos = Math.max(s.fundos, 300);
    ["entregou", "f_abertura", "f_porto", "t_porto", "f_mapa", "f_cidade", "aviso_ass"].concat(["primeira_conversa", "como_conversar", "depois_conversa", "conversa_duvida", "conversa_ruim", "mural", "panfletagem", "primeiro_trecho", "formacao", "primeiro_erro", "primeira_noite", "casa", "assembleia", "fundacao", "biblioteca", "comissao", "definitivo"].map(function (x) { return "f_" + x; })).forEach(function (k) { s.vistas[k] = 1; });
  }
  function ajustes() {
    abrirPainel("Ajustes", function (c) {
      c.appendChild(btn("Partidas salvas", partidas, "", "album"));
      c.appendChild(btn("Recompensa diária", DIARIA.abre, "cl", "exclusiva"));
      c.appendChild(el("h3", { class: "sec", txt: "Som" })); volumes(c);
      c.appendChild(el("h3", { class: "sec", txt: "Tamanho da letra" }));
      c.appendChild(el("div", { class: "grade c3" }, [[1, "A"], [1.15, "A+"], [1.3, "A++"]].map(function (v) { return el("button", { type: "button", "aria-pressed": String((s.letra || 1) === v[0]), css: "background:#fff;font-weight:700", txt: v[1], clique: function () { s.letra = v[0]; ajustar(); mudou(); refazPainel(); } }); })));
      c.appendChild(btn(s.calmo ? "Ligar as animações" : "Reduzir as animações", function () { s.calmo = !s.calmo; ajustar(); mudou(); refazPainel(); }, "cl"));
      c.appendChild(btn("Ver a apresentação de novo", function () { irPara("mapa"); salomao("abertura", function () { passeioTopo(function () { if (!s.vistas.f_porto || noite()) return fechar(); irPara("porto"); passeioPorto(fechar); }); }, "Me mostra", true); }, "cl", "exclusiva"));
      c.appendChild(btn("Dicionário", pDicionario, "cl", "livro"));
      if (!painelTeste) return;                                  /* só o administrador vê; quem decide é o banco */
      c.appendChild(el("h3", { class: "sec", txt: "Painel de teste" }));
      c.appendChild(el("p", { class: "nota", txt: "Só existe no protótipo, para você ver tudo sem esperar." }));
      c.appendChild(btn("Avançar meio dia (10 min)", function () { s.salto = (s.salto || 0) + M.DIA / 2; s.vistas.testou = 1; passar(); mudou(); fechar(); }, "cl", "sol"));
      c.appendChild(btn("Pular o livro (5 trechos)", function () {
        pular(function (n) { return n <= 5; });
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
      if (CAP) { c.appendChild(el("h3", { class: "sec", txt: "Teste do Capítulo 1" })); CAP.teste(c); }
    });
  }

  /* ---- Tempo ---- */
  function passar() {
    var antes = s.militantes, r = M.avancar(s, tempo()), l;
    if (r.dias) {
      l = [["Cotização", "+" + reais(r.fundos)]];
      if (s.panfletagem) l.push(r.militantes ? ["Panfletagem", "+" + gente(r.militantes)] : r.recusou ? ["Panfletagem: o grupo está insatisfeito e não foi", "+0"] : ["Panfletagem", "ninguém coube"]);
      if (r.panfletos) l.push(["Gráfica dos panfletos", "−" + reais(r.panfletos)]);
      if (r.barrados && r.militantes) l.push(["Não couberam", gente(r.barrados)]);
      if (CAP) l = l.concat(CAP.linhas(r));
      destaque({ ic: r.inspirados ? "raio" : "sol", titulo: r.inspirados ? "Amanheceu, e o grupo estava inspirado: tudo em dobro!" : "Amanheceu!", linhas: l, som: "manha" });
      if (antes < M.lugares(s) && lotado()) avisaLotou();
    }
    if (r.semDinheiro) destaque({ ic: "panfleto", titulo: "A panfletagem parou", txt: C.falas.sem_dinheiro_panfleto[0], som: "cheio", tipo: "alerta" });
    if (r.rifas.length) { destaque({ ic: "rifa", titulo: r.rifas.length > 1 ? r.rifas.length + " rifas acabaram!" : r.rifas[0].festa ? "A festa acabou!" : "A rifa acabou!", linhas: juntas(r.rifas).concat([["Felicidade", (function (v) { return (v < 0 ? "−" : "+") + dec(Math.abs(v)); })(r.rifas.reduce(function (n, x) { return n + x.alegria; }, 0))]]), som: "moeda", tipo: "festa" }); if (painel && (painel.titulo === "Cozinha" || painel.titulo === "Quadro de organização")) refazPainel(); }
    (r.obras || []).forEach(function (o) { var x = N.cap1.melhorias[o.k] ? CAP.obra(o.k) : M.melhoria(s, o.k); if (!x) return; destaque({ ic: o.k, titulo: "A assembleia aprovou: " + x.nome, txt: "Agora no nível " + x.nivel + ".", som: "melhoria", tipo: "festa" }); if (o.k === "mural" && x.nivel === 1) s.vistas.f_panfletagem_espera = 1; if (painel && painel.titulo) refazPainel(); });
    if (r.dias || r.rifas.length || (r.obras || []).length) mudou();
    if (CAP) CAP.eventos(r);
    var n = noite(); if (ant.noite != null && ant.noite !== n) { Som.trilha(n ? "noite" : "dia"); if (n) Som.efeito("noite"); } ant.noite = n;
    return r;
  }
  function juntas(l) { var o = {}; l.forEach(function (x) { var k = o[x.nome] || (o[x.nome] = { n: 0, v: 0 }); k.n++; k.v += x.valor; }); return Object.keys(o).map(function (k) { return [k + (o[k].n > 1 ? " (" + o[k].n + ")" : ""), "+" + reais(o[k].v)]; }); }
  function resumo(r, antes) {
    var g = Math.floor(s.militantes - antes.m), linhas = [["Tempo contado", duracao(r.contado) + " de " + M.horasFora(s) + " h"], ["Cotização", "+" + reais(r.fundos)]];
    if (r.rifas.length) linhas.push([r.rifas.length > 1 ? "Rifas" : "Rifa", "+" + reais(r.rifas.reduce(function (n, x) { return n + x.valor; }, 0))]);
    if (r.panfletos) linhas.push(["Gráfica dos panfletos", "−" + reais(r.panfletos)]);
    if (r.semDinheiro) linhas.push(["Panfletagem", "parou sem dinheiro"]);
    if (CAP) linhas = linhas.concat(CAP.linhas(r));
    linhas.push(["Militantes", (g < 0 ? "−" : "+") + Math.abs(g)]); if (r.barrados) linhas.push(["Não couberam", gente(r.barrados)]);
    var cx = fala("salomao", "Salomão", C.falas.volta[0], [["Voltar ao trabalho", function () { fechar(); novidades(); }]]), tx = cx.querySelector(".texto"); if (linhas.length > 5) cx.classList.add("resumo"); if (CAP) CAP.eventos(r);
    tx.insertBefore(el("ul", { class: "linhas", css: "width:100%;margin:12px 0 0;flex:none" }, linhas.map(function (l) { return el("li", {}, [el("span", { txt: l[0] }), el("b", { txt: l[1] })]); })), tx.lastChild);
  }
  function batida() { if (parado || !s) return; passar(); pintar(); turno(); conhecer(); if (CAP) CAP.batida(); DIARIA.tenta(); convidar(); if (performance.now() - ultimoSalvo > 60000) { sujo = true; salvar(); } }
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
    var antes = { m: s.militantes }, ultimo = s.ultimo, r = M.avancar(s, tempo(), true);
    return tempo() - ultimo > 3 * MIN && s.vistas.f_porto ? { r: r, antes: antes } : null;
  }
  function inicio(r) {
    naCapa = true; pintar();
    MAIS.capa(comecada(s), function () { comecar(r); }, partidas);
  }
  function comecar(r) {
    naCapa = false; pintar();
    preparo(function () {
      /* antes de tudo: quer que as palavras de militante sejam explicadas? */
      if (!s.vistas.f_abertura && s.explica == null) { var disse = function (v) { return function () { s.explica = v; mudou(); comecar(r); }; }; return fala("salomao", "Salomão", C.falas.explicar[0], [["Pode explicar", disse(true)], ["Prefiro pular", disse(false), "cl"]]); }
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
    ["porto", "casa", "sede", "biblioteca", "parque"].concat(s.c1 ? Object.keys(s.c1.abertos) : []).forEach(function (c) { if (!P[c]) return; if (c === "biblioteca" && M.nivel(s) < 2) return; var y = P[c].mundo ? c : c + x; l.push(y + "-dia", y + "-noite"); });
    Ator.nomes().forEach(function (id) { if (M.nivel(s) < 2 && (id === "bibliotecaria" || id === "estudante")) return; ["corpo-1", "corpo-2", "corpo-3", "cabeca", "boca-1", "boca-2", "boca-3", "olhos"].forEach(function (y) { l.push("fala-" + id + "-" + y); }); });
    var i = 0; (function lote() { l.slice(i, i += 6).forEach(function (n) { new Image().src = ARTE + n + V; }); if (i < l.length) setTimeout(lote, 500); })();
  }
  function mostrar(qual) { ["espera", "negado", "falha", "jogo"].forEach(function (i) { $(i).hidden = i !== qual; }); }
  function carregar() {
    mostrar("espera");
    return Nuvem.abrir().then(function (r) {
      painelTeste = r.painel_teste === true; volta(r);
      return Promise.all([Nuvem.conteudo(), Nuvem.json("numeros.json"), Nuvem.json("arte/cenas.json?v=" + VA), Nuvem.json("arte/cenas-larga.json?v=" + VA), Nuvem.json("arte/falas.json?v=" + VA), Nuvem.json("arte/abertura.json?v=" + VA).catch(function () { return null; }), Nuvem.json("arte/cartas.json?v=" + VA).catch(function () { return {}; }), Nuvem.json("arte/lugares.json?v=" + VA)]).then(function (x) {
        CARTAS = x[6] || {}; ABERTURA = x[5] || {}; temMapas = !!x[5];
        C = x[0]; N = x[1]; PECAS = { alta: Object.assign(x[2], x[7]), larga: Object.assign(x[3], x[7]) }; Ator.preparar(x[4], V); M = Motor(N); var X1 = C.cap1 ? Motor1(M) : null;
        document.title = "Luta de Classes | Pinhão-Vermelho";
        var H = { ic: ic, reais: reais, num: num, cartao: cartao, fechar: fechar, aviso: aviso, cartas: function () { return CARTAS; }, el: el, btn: btn, tela: tela, abrirPainel: abrirPainel, mudou: mudou, confirmar: confirmar, dizer: dizer, sufixo: sufixo, v: function () { return V; }, s: function () { return s; }, C: function () { return C; },
          ondas: function () { return ABERTURA.ondas; }, ceu: function () { return (ABERTURA.ceu || {})[larga ? "larga" : "alta"] || []; }, abertura: function () { return ABERTURA[larga ? "larga" : "alta"] || []; } };
        H.lugar = function () { return lugarAtual; }; H.telas = function () { return PECAS; }; H.recena = mudaCena; H.vestir = function () { PARQUE.vestir(); }; H.festa = function () { Som.premio("rara"); }; H.editaBandeira = function (p) { identidade(false, p); }; H.peca = function (l) { return P[l]; }; H.irPara = irPara; H.refaz = refazPainel; H.modo = function (m) { jogo.classList.toggle("arruma", m === "arruma"); painel = m ? { fala: true } : null; }; H.tamanho = function () { return mundo ? [mundo.w, mundo.h] : [W, H_()]; };
        CASA = Casa(H); H.casa = CASA; MAIS = Mais(H); H.boneco = MAIS.boneco; H.junta = MAIS.junta; H.refaz = refazPainel; H.silencio = Som.pausar; SEDE = Sede(H); LOJA = Loja(H); H.loja = LOJA; LOJA.comeca();
        DIARIA = Recompensa({ el: el, btn: btn, ic: ic, reais: reais, abrirPainel: abrirPainel, refaz: refazPainel, destaque: destaque, mudou: mudou, salvar: salvar, pinta: pintar, subiu: subiu, revisar: revisar, temRevisao: function () { return M.filaRevisao(s).length > 0; }, tempo: tempo, s: function () { return s; }, conta: function () { return conta; }, M: function () { return M; }, N: function () { return N; }, loja: function () { return LOJA; }, ocupado: function () { return parado || naCapa; } });
        H.recompensa = DIARIA.abre;
        H.mistura = mistura; H.agora = agoraReal; H.irPara = irPara; H.pinta = pintar; H.destaque = destaque; H.quando = refazEm; H.voz = function (x) { Som.falar("voce", x); };
        H.alcance = function () { return P.parque.andar.altura * 3.2; }; PARQUE = Parque(H);
        if (X1) {
          var H1 = Object.create(H), mais1 = { M: M, X: X1, tempo: tempo, quando: quando, noite: noite, fala: fala, salomao: salomao, passeio: passeio, dialogo: dialogo, comOGrupo: comOGrupo, dec: dec, duracao: duracao, numero: numero, efeito: efeito, previsto: previsto, melhorias: pMelhorias, quadro: pQuadro, mural: pMural, cozinha: pCozinha, mel0: melhoria, base: alertaBase, trilha: function (c) { trilha(c, tempo(), proximoTrecho()); }, carta: function (id, depois) { if (!M.darCarta(s, id, tempo())) return depois(); mudou(); MAIS.ganhar(id, depois); }, abre: abre, fimCena: fimCena, pular: pular, prontoParaCap1: prontoParaCap1, som: Som.efeito, tambor: Som.tambor, notas: Som.notas, premio: Som.premio, fogos: function (cx, n) { MAIS.fogos(cx, n); }, arte: function (n) { return ARTE + n + V; },
            momento: function () { momento = true; }, ate: ate, aoLado: aoLado, rotina: rotina, aberto: function () { return painel; }, temCartaz: function () { return !!cartazAberto || filaCartaz.length > 0; }, bandeira: function () { if (s.nome) identidade(); else pGrupo(); } };
          Object.keys(mais1).forEach(function (k) { H1[k] = mais1[k]; }); CAP = Cap1(H1);
        }
        H.povo = moradores;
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
  function H_() { return H; }
  $("falha-de-novo").onclick = function () { location.reload(); };
  window.addEventListener("resize", function () { if (!s || !P) return; if (medir()) { if (CASA.editando()) { CASA.esquece(); jogo.classList.remove("arruma"); fechar(); } mudaCena(); pintar(); } else PARQUE.refaz(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && painel && painel.titulo && !parado && camada.querySelector(".x:not([hidden])")) fechar(); });
  var saiu = 0, painelTeste = false;
  document.addEventListener("visibilitychange", function () {
    if (!s || parado) return;
    if (document.hidden) { saiu = Date.now(); passar(); sujo = true; salvar(true); }
    /* o relógio da página pode parar com a tela apagada: ao voltar, confere com o servidor */
    else if (saiu && Date.now() - saiu > 30000) Nuvem.salvar(conta).then(function (r) {
      var antes = { m: s.militantes }, ultimo = s.ultimo; base = r.agora; p0 = performance.now();
      var a = M.avancar(s, tempo(), true); mudou(); pintar();
      if (tempo() - ultimo > 3 * MIN && !painel) resumo(a, antes); else if (a.dias) destaque({ ic: "sol", titulo: "Enquanto isso, amanheceu", linhas: [["Cotização", "+" + reais(a.fundos)]] });
    }).catch(function (e) { if (e.tipo === "outro") travar("O jogo foi aberto em outro aparelho.", "Continuar neste aqui"); });
  });
  window.addEventListener("pagehide", function () { if (s && !parado) { sujo = true; salvar(true); } });
  carregar();
})();

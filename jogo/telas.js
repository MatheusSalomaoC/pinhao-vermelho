/* Luta de Classes: telas. As regras estão em motor.js; aqui só se mostra e se toca. */
(function () {
  "use strict";
  var M, N, C, P, s;                       /* motor, números, conteúdo (textos), peças (posições), partida */
  var base = 0, p0 = 0, salvoEm = 0;       /* relógio do servidor */
  var lugarAtual = "mapa", painel = null, sujo = false, ultimoSalvo = 0, parado = false, espera = null;
  var ic = Desenhos.icone, $ = function (id) { return document.getElementById(id); };
  var jogo = $("jogo"), palco = $("palco"), barra = $("barra"), rodape = $("rodape"), camada = $("camada"), avisos = $("avisos");
  var ARTE = "arte/", V = ".webp?v=1", MIN = 60000;     /* trocar V quando a arte mudar */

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
  function reais(n) { return "R$ " + num(n); }
  function curto(n) { return n < 10000 ? reais(n) : "R$ " + (Math.floor(n / 100) / 10).toLocaleString("pt-BR", { maximumFractionDigits: n < 100000 ? 1 : 0 }) + " mil"; }
  function relogio(ms) { var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + ":" + ("0" + m).slice(-2) : m) + ":" + ("0" + t % 60).slice(-2); }
  function duracao(ms) { var m = Math.round(ms / MIN), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? d + (d > 1 ? " dias" : " dia") + (h % 24 ? " e " + h % 24 + " h" : "") : h ? h + " h" + (m % 60 ? " e " + m % 60 + " min" : "") : m + " min"; }
  function mistura(v) { v = v.slice(); for (var i = v.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = v[i]; v[i] = v[j]; v[j] = x; } return v; }
  function aviso(txt, icone) { var a = el("div", { class: "aviso" }, [el("span", { html: ic(icone || "certo") }), el("span", { txt: txt })]); avisos.appendChild(a); while (avisos.children.length > 3) avisos.firstChild.remove(); setTimeout(function () { a.remove(); }, 4200); }
  function retrato(id) { return ARTE + "retrato-" + id + V; }
  function pct(v, t) { return (v / t * 100).toFixed(3) + "%"; }
  function trechoDe(id) { return C.trechos.filter(function (t) { return t.id === id; })[0]; }
  function pergunta(qid) { return trechoDe("t" + qid.split(".")[0]).perguntas.filter(function (q) { return q.id === qid; })[0]; }
  function visto(k) { if (s.vistas[k]) return true; s.vistas[k] = 1; return false; }

  /* ---- Salvar ---- */
  function mudou() { sujo = true; if (!espera) espera = setTimeout(function () { espera = null; salvar(); }, 2500); }
  function salvar(saindo) {
    if (!s || parado || !sujo) return;
    sujo = false; ultimoSalvo = performance.now();
    Nuvem.salvar(s, saindo).catch(function (e) {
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
  function fechar() { painel = null; camada.textContent = ""; pintar(); }
  function abrirPainel(titulo, monta) {
    var rola = painel && painel.titulo === titulo ? camada.querySelector(".painel").scrollTop : null;
    painel = { titulo: titulo, monta: monta };
    var corpo = el("div"), x = el("button", { type: "button", class: "x", "aria-label": "Fechar", html: ic("fecha"), clique: fechar });
    var cx = el("section", { class: "painel", role: "dialog", "aria-modal": "true", "aria-label": titulo }, [el("div", { class: "cab" }, [el("h2", { txt: titulo }), x]), corpo]);
    camada.textContent = "";
    camada.appendChild(el("div", { class: "veu", clique: fechar })); camada.appendChild(cx);
    monta(corpo);
    if (rola != null) { cx.style.animation = "none"; cx.scrollTop = rola; } else x.focus({ preventScroll: true });
  }
  function refazPainel() { if (painel && painel.monta) abrirPainel(painel.titulo, painel.monta); }
  /* Personagem grande com balão. acoes: [[texto, função, classe]] */
  function fala(quem, nome, txt, acoes, aviso2) {
    painel = { fala: true }; avisos.textContent = "";
    var ac = el("div", { class: "acoes" });
    acoes.forEach(function (a) { ac.appendChild(a[2] === "op" ? el("button", { type: "button", class: "op", txt: a[0], clique: a[1] }) : btn(a[0], a[1], a[2] || "am")); });
    var cx = el("section", { class: "fala", role: "dialog", "aria-modal": "true", "aria-label": nome }, [
      el("img", { class: "quem", src: retrato(quem), alt: "" }),
      el("div", { class: "balao" }, [el("small", { txt: nome }), el("div", { txt: txt }), aviso2 ? el("p", { class: "av", txt: aviso2 }) : null]), ac]);
    camada.textContent = ""; camada.appendChild(el("div", { class: "veu" })); camada.appendChild(cx);
    ac.firstChild.focus({ preventScroll: true });
    return cx;
  }
  function salomao(chave, depois, rotulo) {
    if (visto("f_" + chave)) return depois();
    mudou(); fala("salomao", "Salomão", C.falas[chave], [[rotulo || "Vamos", depois]]);
  }

  /* ---- Barra e rodapé ---- */
  var ant = {};
  function ficha(id, html, extra) { return '<div class="ficha" id="' + id + '">' + html + (extra || "") + "</div>"; }
  function montarBarra() {
    barra.innerHTML = ficha("b-gente", ic("gente") + '<span><b></b><small></small></span>') + ficha("b-fundos", ic("moeda") + '<span><b></b><small></small></span>') +
      ficha("b-consc", ic("livro") + '<span><b></b><small>Consciência</small></span><i></i>') + ficha("ceu", '<span id="ceu-ic"></span><small></small>');
    rodape.appendChild(el("button", { type: "button", id: "ir", class: "redondo", clique: function () { if (lugarAtual === "mapa") ajustes(); else irPara("mapa"); } }));
    rodape.appendChild(el("button", { type: "button", id: "meta", clique: function () { var o = objetivo(); if (o.f) o.f(); } }));
  }
  function poe(id, txt, sub) { var e = $(id), b = e.querySelector("b"); if (b && b.textContent !== txt) { if (b.textContent) { e.classList.remove("sobe"); void e.offsetWidth; e.classList.add("sobe"); } b.textContent = txt; } if (sub != null) e.querySelector("small").textContent = sub; }
  function pintar() {
    if (!s) return;
    var t = tempo(), f = M.fase(s, t), n = M.nivel(s);
    poe("b-gente", num(s.militantes) + "/" + M.lugares(s), "militantes");
    poe("b-fundos", curto(s.fundos), "fundos"); poe("b-consc", "Nível " + n);
    $("b-consc").querySelector("i").style.width = M.progressoNivel(s) * 100 + "%";
    var dia = f < 0.5, chave = dia + "|" + Math.round(s.felicidade / 5);
    if (ant.ceu !== chave) { ant.ceu = chave; $("ceu-ic").innerHTML = '<span style="display:flex;gap:4px">' + ic(dia ? "sol" : "lua") + Desenhos.rosto(s.felicidade) + "</span>"; $("ceu").title = "Felicidade " + Math.round(s.felicidade) + "%"; }
    $("ceu").querySelector("small").textContent = relogio((dia ? 0.5 - f : 1 - f) * M.DIA);
    var o = objetivo(), k = o.t + "|" + (o.sub || "");
    if (ant.obj !== k) { ant.obj = k; $("meta").innerHTML = ic(o.ic || "exclusiva"); $("meta").appendChild(el("span", {}, [el("small", { txt: o.sub || "Próximo passo" }), el("span", { txt: o.t })])); }
    if (ant.ir !== lugarAtual) { ant.ir = lugarAtual; $("ir").innerHTML = ic(lugarAtual === "mapa" ? "ajuste" : "mapa"); $("ir").setAttribute("aria-label", lugarAtual === "mapa" ? "Ajustes" : "Voltar ao mapa"); }
    /* luz do dia: escurece perto da metade do ciclo e clareia no fim */
    var g = 0.05, noite = f < 0.5 - g ? (f < g ? 0.5 - f / g / 2 : 0) : f < 0.5 + g ? (f - 0.5 + g) / (2 * g) : f > 1 - g ? 1 - (f - 1 + g) / g / 2 : 1;
    jogo.style.setProperty("--noite", noite.toFixed(3)); jogo.style.setProperty("--crep", (Math.sin(noite * Math.PI) * 0.42).toFixed(3));
    jogo.classList.toggle("inspirado", M.inspirado(s, M.dia(s, t)));
    etiquetas();
    camada.querySelectorAll("[data-ate]").forEach(function (e) { e.textContent = relogio(+e.dataset.ate - t); });
    camada.querySelectorAll("[data-de]").forEach(function (e) { e.style.width = Math.min(100, (t - e.dataset.de) / (e.dataset.fim - e.dataset.de) * 100) + "%"; });
  }

  /* ---- Cenas ---- */
  function duas(nome, classe) { return [el("img", { src: ARTE + nome + "-dia" + V, alt: "", class: classe }), el("img", { src: ARTE + nome + "-noite" + V, alt: "", class: "noite " + (classe || "") })]; }
  function aberto(id) { return id === "porto" || (id === "biblioteca" && M.bibliotecaAberta(s)) || (id === "escritorios" && !!s.comissao); }
  function irPara(l) { lugarAtual = l; mudaCena(); fechar(); }
  function mudaCena() {
    var d = P[lugarAtual], cena = el("div", { class: "cena" }, duas(lugarAtual));
    if (lugarAtual === "mapa") (d.sobreposicoes || []).forEach(function (o) {
      if (!aberto(o.id)) return;
      duas("mapa-" + o.id).forEach(function (i) { i.style.cssText = "left:" + pct(o.x, 1080) + ";top:" + pct(o.y, 1920) + ";width:" + pct(o.w, 1080) + ";height:" + pct(o.h, 1920); cena.appendChild(i); });
    });
    cena.appendChild(el("div", { class: "crep" }));
    function caixa(o, classe, f, filhos) {
      cena.appendChild(el("button", { type: "button", class: classe, "aria-label": o.rotulo, clique: f, css: "left:" + pct(o.x, 1080) + ";top:" + pct(o.y, 1920) + ";width:" + pct(o.w, 1080) + ";height:" + pct(o.h, 1920) }, filhos));
    }
    function etiqueta(id, o, classe, x, y) { cena.appendChild(el("span", { class: "et " + classe, "data-et": id, "aria-hidden": "true", css: "left:" + pct(Math.max(130, Math.min(950, x)), 1080) + ";top:" + pct(Math.max(y, 235), 1920), txt: o.rotulo })); }
    (d.lugares || []).forEach(function (o) {
      caixa(o, "lug", function () { tocar(o.id, o); });
      if (lugarAtual !== "mapa" || aberto(o.id)) etiqueta(o.id, o, "", o.ex || o.x + o.w / 2, (o.ey || o.y) - 8);
    });
    (d.pessoas || []).forEach(function (o, i) {
      var b = lugarAtual + "-" + o.id, q = [];
      ["1", "2"].forEach(function (k) { q.push(el("img", { src: ARTE + b + "-dia-" + k + V, alt: "", class: "q" + k })); q.push(el("span", { class: "noite", css: "position:absolute;inset:0" }, el("img", { src: ARTE + b + "-noite-" + k + V, alt: "", class: "q" + k }))); });
      q.forEach(function (e) { e.style.animationDelay = -i * 0.6 + "s"; (e.querySelector ? e.querySelectorAll("img") : []).forEach(function (m) { m.style.animationDelay = -i * 0.6 + "s"; }); });
      caixa(o, "pes", function () { conversa(o); }, q);
      etiqueta("p:" + o.id, o, "p", o.x + o.w / 2, o.y - 6);
    });
    palco.textContent = ""; palco.appendChild(cena);
    $("fundo").style.backgroundImage = "url(" + ARTE + lugarAtual + "-dia" + V + ")";
  }
  function etiquetas() {
    palco.querySelectorAll("[data-et]").forEach(function (e) {
      var a = alerta(e.dataset.et), tem = e.querySelector(".n");
      if (a && !tem) e.appendChild(el("span", { class: "n", txt: "!" })); else if (!a && tem) tem.remove();
    });
  }
  function podeComprar(k) { var x = M.melhoria(s, k); return x && !x.falta; }
  function alerta(id) {
    var t = tempo();
    if (id.slice(0, 2) === "p:") return t >= s.conversa_em && s.militantes < M.lugares(s) && primeiroDaFila() === id.slice(2);
    if (id === "mural") return podeComprar("mural") || (s.up.mural && !s.panfletagem);
    if (id === "cozinha") return podeComprar("caixinha") || N.rifas.some(function (r, i) { return !M.podeRifa(s, i); });
    if (id === "vestiario") return podeComprar("canto");
    if (id === "armazem") return podeComprar("exclusiva");
    if (id === "mesa" || id === "estudo") return podeComprar("estudo") || M.podeAssembleia(s) || (!s.comissao && M.comissao(s).pronta) || !!livre();
    if (id === "revisao") return M.revisao(s, t).feitas < N.meta_diaria.perguntas && M.filaRevisao(s).length > 0;
    if (id === "porto") return ["mural", "cozinha", "vestiario", "armazem", "mesa"].some(alerta);
    if (id === "biblioteca") return alerta("revisao");
    if (id === "escritorios") return !!s.comissao && !s.vistas.entregou;
    return false;
  }
  function primeiroDaFila() { var l = (P[lugarAtual].pessoas || []); return l.length ? l[s.conversas % l.length].id : ""; }

  /* ---- Próximo passo ---- */
  function proximoTrecho() { return C.trechos.filter(function (t) { return !(s.trechos[t.id] || {}).pronto; })[0]; }
  function livre() { var p = proximoTrecho(); return p && tempo() >= ((s.trechos[p.id] || {}).trava || 0) ? p : null; }
  function noPorto(f) { return function () { if (lugarAtual !== "porto") irPara("porto"); f(); }; }
  function objetivo() {
    var t = tempo(), p = proximoTrecho(), x;
    if (!s.vistas.f_refeitorio) return { t: "Entre no porto", ic: "gente", f: function () { tocar("porto"); } };
    if (!s.conversas) return { t: "Toque em um colega e puxe conversa", ic: "gente", f: noPorto(function () { fechar(); }) };
    if (!s.up.mural) return { t: "Monte o mural do comitê", ic: "mural", f: noPorto(pMural) };
    if (!s.panfletagem) return { t: "Ligue a panfletagem no mural", ic: "panfleto", f: noPorto(pMural) };
    if (s.comissao && !s.vistas.entregou) return { t: "Entregue a pauta nos Escritórios", ic: "pauta", f: function () { irPara("mapa"); entrega(); } };
    if (M.podeAssembleia(s)) return { t: "Chame a assembleia na mesa do grupo", ic: "gente", f: noPorto(assembleia) };
    if (s.modelo && !s.nome) return { t: "Escolha nome e símbolo", ic: "exclusiva", f: function () { identidade({ forma: "estrela", cor: "vermelho" }, ""); } };
    if (s.vistas.entregou) return { t: "Prólogo concluído!", sub: s.nome, ic: "exclusiva", f: fimDoPrologo };
    if (p && !(t < ((s.trechos[p.id] || {}).trava || 0))) return { t: "Estude: " + p.titulo, ic: "livro", f: noPorto(function () { ler(p.id); }) };
    if (!s.modelo) return { t: s.militantes < N.escolha_do_modelo.militantes ? "Chegue a " + N.escolha_do_modelo.militantes + " militantes" : "Chegue ao nível " + N.escolha_do_modelo.nivel + " de Consciência", ic: "gente", f: noPorto(function () { fechar(); }) };
    x = M.comissao(s);
    if (x.pronta) return { t: "Forme a comissão de fábrica!", ic: "pauta", f: noPorto(pMesa) };
    var g = x.itens[2], d = x.itens[3];
    if (p) return { t: "Converse e melhore o comitê", sub: "Trecho volta em " + relogio(s.trechos[p.id].trava - t), ic: "relogio", f: noPorto(function () { fechar(); }) };
    if (g.tem < g.pede && s.militantes >= M.lugares(s)) return { t: "Melhore o canto de reunião", sub: "Não cabe mais gente", ic: "canto", f: noPorto(pVestiario) };
    if (g.tem < g.pede) return { t: "Faltam " + (g.pede - g.tem) + " militantes", sub: "Para a comissão de fábrica", ic: "gente", f: noPorto(pMesa) };
    if (d.tem < d.pede) return { t: "Junte " + reais(d.pede) + " de fundo", sub: "Para a comissão de fábrica", ic: "moeda", f: noPorto(pMesa) };
    return { t: "Suba para o nível " + x.itens[1].pede, sub: "Faça a revisão na biblioteca", ic: "livro", f: function () { if (M.bibliotecaAberta(s)) { irPara("biblioteca"); pRevisao(); } } };
  }

  /* ---- Toques ---- */
  var FECHADO = { biblioteca: "Abre no nível " + 3 + " de Consciência.", escritorios: "Abre quando a comissão de fábrica estiver formada." };
  function tocar(id, o) {
    if (lugarAtual === "mapa") {
      if (!aberto(id)) return aviso((o ? o.rotulo + ": " : "") + (FECHADO[id] || "Ainda fechado. Fica para os próximos capítulos."), "cadeado");
      if (id === "escritorios") return s.vistas.entregou ? aviso("A pauta foi entregue. O capítulo 1 vem aí.", "pauta") : entrega();
      irPara(id); mudou();
      if (id === "porto" && !s.vistas.f_refeitorio) salomao("refeitorio", function () { salomao("primeira_conversa", fechar, "Certo"); });
      return;
    }
    ({ mural: pMural, mesa: pMesa, cozinha: pCozinha, vestiario: pVestiario, armazem: pArmazem, cais: pCais, livros: pLivros, revisao: pRevisao, glossario: pGlossario, estudo: pMesa }[id] || function () {})();
  }

  /* ---- Conversa ---- */
  function conversa(o) {
    var t = tempo();
    if (t < s.conversa_em) return aviso(o.rotulo + " está no serviço. Volte em " + relogio(s.conversa_em - t) + ".", "relogio");
    var minhas = C.conversas.filter(function (c) { return c.quem === o.id; }), k = "c_" + o.id, i = s.vistas[k] || 0, c = minhas[i % minhas.length];
    if (!c) return;
    fala(o.id, o.rotulo, c.fala, mistura(c.opcoes).map(function (op) {
      return [op.t, function () {
        var r = M.conversar(s, !!op.bom, tempo()); s.vistas[k] = i + 1; mudou();
        if (r && r.entrou) aviso("+1 militante", "gente"); else if (op.bom) aviso("Não cabe mais gente: melhore o canto de reunião, no vestiário.", "gente");
        fala(o.id, o.rotulo, op.r, [[op.bom ? "Combinado" : "Entendi", function () {
          if (op.bom && !s.vistas.f_depois_conversa) salomao("depois_conversa", function () { salomao("mural", function () { fechar(); if (lugarAtual === "porto" && !s.up.mural) pMural(); }, "Ver o mural"); });
          else fechar();
        }]]);
      }, "op"];
    }));
  }

  /* ---- Melhorias ---- */
  var EFEITO = {
    mural: function () { return "Panfletagem traz +" + N.melhorias.mural.panfletagem_pessoas_por_dia + " pessoas por dia"; },
    caixinha: function () { return "Cotização +" + N.melhorias.caixinha.cotizacao * 100 + "%"; },
    estudo: function () { return "Consciência +" + N.melhorias.estudo.consciencia * 100 + "% por acerto"; },
    canto: function (n) { var c = N.melhorias.canto; return n < c.lugares.length ? "Cabem " + c.lugares[n] + " pessoas. Rende " + c.horas_fora[n] + " h com o jogo fechado" : "Cabem " + c.lugares[n - 1] + " pessoas"; },
    exclusiva: function () { return { leninista: "Panfletagem +15% por nível", anarquista: "+1 hora de rendimento com o jogo fechado", "social-democrata": "Comissão 10% mais barata por nível" }[s.modelo]; }
  };
  function cartao(icone, titulo, texto, resto) { return el("div", { class: "cartao" }, [el("div", { class: "ico", html: ic(icone) }), el("div", {}, [el("h3", { txt: titulo }), el("p", { txt: texto })].concat(resto && resto.pinos ? [resto.pinos] : [])), resto && resto.acao]); }
  function melhoria(k) {
    var x = M.melhoria(s, k), pinos = el("div", { class: "pinos", role: "img", "aria-label": "Nível " + x.nivel + " de " + x.maximo });
    for (var i = 0; i < x.maximo; i++) pinos.appendChild(el("i", { class: i < x.nivel ? "s" : "" }));
    var b = btn(x.falta === "max" ? "No máximo" : x.falta === "nivel" ? "Pede Consciência nível " + x.pede : reais(x.custo), function () {
      if (!M.comprar(s, k)) return;
      mudou(); aviso(x.nome + ": nível " + s.up[k], k); refazPainel(); pintar();
      if (k === "mural" && s.up.mural === 1) mudaEspera();
    }, "", x.falta ? null : "moeda");
    if (x.falta) b.disabled = true;
    if (x.falta === "fundos") b.lastChild.textContent = reais(x.custo) + " (faltam " + reais(Math.ceil(x.custo - s.fundos)) + ")";
    return cartao(k, x.nome, EFEITO[k](x.nivel), { pinos: pinos, acao: b });
  }
  function mudaEspera() { pintar(); }
  function pMural() {
    abrirPainel("Mural", function (c) {
      if (s.up.mural) {
        var b = btn(s.panfletagem ? "Parar a panfletagem" : "Mandar panfletar", function () { s.panfletagem = !s.panfletagem; mudou(); aviso(s.panfletagem ? "O grupo saiu para panfletar" : "Panfletagem parada", "panfleto"); refazPainel(); pintar(); }, s.panfletagem ? "cl" : "am", "panfleto");
        c.appendChild(cartao("panfleto", s.panfletagem ? "Panfletagem na rua" : "Panfletagem parada", "Traz cerca de " + M.panfletagem(s).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " pessoas a cada amanhecer, até com o jogo fechado.", { acao: b }));
      }
      c.appendChild(melhoria("mural"));
    });
  }
  function pVestiario() { abrirPainel("Vestiário", function (c) { c.appendChild(melhoria("canto")); }); }
  function pArmazem() {
    abrirPainel("Armazém", function (c) {
      if (s.modelo) return c.appendChild(melhoria("exclusiva"));
      c.appendChild(cartao("cadeado", "Um espaço vazio", "O grupo decide o que fazer aqui depois da assembleia."));
    });
  }
  function pCozinha() {
    abrirPainel("Cozinha", function (c) {
      if (s.rifa) {
        var r = N.rifas[s.rifa.i];
        c.appendChild(cartao("rifa", "Rifa: " + r.nome, "Volta com " + reais(r.arrecada), { acao: el("div", { class: "larga" }, [el("div", { class: "barrinha" }, el("i", { "data-de": s.rifa.comeco, "data-fim": s.rifa.fim })), el("p", { css: "text-align:right;margin-top:4px" }, ["Falta ", el("span", { "data-ate": s.rifa.fim })])]) }));
      } else N.rifas.forEach(function (r, i) {
        var f = M.podeRifa(s, i), txt = { mural: "Pede o mural", militantes: "Pede " + r.militantes + " militantes", fundos: "Faltam " + reais(Math.ceil(r.custo - s.fundos)) }[f];
        if (i > 1 && f === "militantes" && s.militantes < N.rifas[i - 1].militantes) return;
        var b = btn(f ? txt : "Rifar por " + reais(r.custo), function () { if (M.rifar(s, i, tempo())) { mudou(); aviso("Rifa na rua!", "rifa"); refazPainel(); pintar(); } }, "am", f ? null : "rifa"); if (f) b.disabled = true;
        c.appendChild(cartao("rifa", r.nome, "Volta com " + reais(r.arrecada) + " em " + M.minutosRifa(s, i, tempo()).toLocaleString("pt-BR") + " min", { acao: b }));
      });
      c.appendChild(melhoria("caixinha"));
    });
    pintar();
  }
  function pCais() {
    abrirPainel("Balanço do grupo", function (c) {
      var t = tempo(), li = function (a, b, k) { return el("li", { class: k }, [el("span", { txt: a }), typeof b === "string" ? el("b", { txt: b }) : b]); };
      var insp = M.inspirado(s, M.dia(s, t));
      c.appendChild(el("ul", { class: "linhas" }, [
        li("Próxima cotização", el("b", { "data-ate": t + (1 - M.fase(s, t)) * M.DIA })),
        li("Valor previsto", reais(Math.round(M.cotizacao(s) * (insp ? N.inspiracao.multiplicador : 1) * (s.dobro ? N.meta_diaria.bonus_cotizacao : 1)))),
        li("Felicidade do grupo", Math.round(s.felicidade) + "%"),
        li("Panfletagem", s.panfletagem ? "ligada" : "parada"),
        li("Rende com o jogo fechado", M.horasFora(s) + " h")]));
      if (insp) c.appendChild(cartao("raio", "Dia inspirado!", "Cotização e panfletagem valem o dobro, e a rifa corre mais rápido."));
      if (s.dobro) c.appendChild(cartao("exclusiva", "Meta cumprida", "As próximas " + s.dobro + " cotizações valem o dobro."));
      c.appendChild(el("p", { class: "nota", txt: "Conversa, rifa e acerto no estudo deixam o grupo mais feliz. Quanto mais feliz, maior a cotização." }));
      if (s.nome) c.appendChild(el("div", { css: "display:flex;gap:14px;align-items:center" }, [el("div", { css: "width:84px;flex:none", html: Desenhos.simbolo(s.simbolo) }), el("div", {}, [el("h3", { txt: s.nome, css: "font-size:23px;overflow-wrap:anywhere" }), el("p", { txt: C.modelos[s.modelo].nome })])]));
    });
    pintar();
  }

  /* ---- Mesa do grupo: estudo, assembleia e comissão ---- */
  function pMesa() {
    abrirPainel(lugarAtual === "biblioteca" ? "Estudo em grupo" : "Mesa do grupo", function (c) {
      var t = tempo(), prox = proximoTrecho();
      if (M.podeAssembleia(s)) c.appendChild(cartao("gente", "Assembleia", "O grupo cresceu. Que organização vamos ser?", { acao: btn("Chamar a assembleia", assembleia, "", "gente") }));
      if (!s.comissao && M.comissao(s).pronta) c.appendChild(cartao("pauta", "Comissão de fábrica", "Está tudo pronto.", { acao: btn("Formar por " + reais(M.comissao(s).custo), formar, "", "pauta") }));
      c.appendChild(el("h3", { txt: "Manifesto Comunista", css: "margin-bottom:8px;font-size:19px" }));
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
        if (t < (e.trava || 0)) c.appendChild(el("p", { class: "nota" }, ["“" + prox.titulo + "” descansa por ", el("b", { "data-ate": e.trava }), ". Dá para reler enquanto isso."]));
        else c.appendChild(btn("Estudar: " + prox.titulo, function () { ler(prox.id); }, "", "livro"));
        c.appendChild(el("div", { css: "height:14px" }));
      }
      c.appendChild(melhoria("estudo"));
      if (s.modelo && !s.comissao) {
        c.appendChild(el("h3", { txt: "Comissão de fábrica", css: "margin:14px 0 8px;font-size:19px" }));
        c.appendChild(el("ul", { class: "linhas" }, M.comissao(s).itens.map(function (i) { var ok = i.tem >= i.pede, v = i.dinheiro ? reais : num; return el("li", { class: ok ? "ok" : "" }, [el("span", { txt: i.nome }), el("b", { txt: ok ? "✓ " + v(i.pede) : v(i.tem) + " de " + v(i.pede) })]); })));
      }
    });
    pintar();
  }

  /* ---- Leitura ---- */
  function folha(topo, corpo, pe) {
    painel = { folha: true }; avisos.textContent = ""; camada.textContent = "";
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
  function ler(id) {
    if (!s.vistas.f_primeiro_trecho) return salomao("primeiro_trecho", function () { ler(id); }, "Abrir o livro");
    var x = trechoDe(id), e = M.trecho(s, id), chegou = performance.now(), i = C.trechos.indexOf(x);
    var palavras = x.texto.join(" ").split(/\s+/).length, minimo = palavras / 400 * MIN;
    var dica = el("div", { "aria-live": "polite" });
    function mostra(g) { dica.textContent = ""; dica.appendChild(el("div", { class: "dica" }, [el("b", { txt: g.termo + ": " }), g.texto])); }
    var t = tempo(), ir;
    if (e.pronto) ir = btn("Fechar", fechar, "cl");
    else if (t < e.trava) { ir = btn("", function () {}); ir.disabled = true; ir.lastChild.textContent = ""; ir.lastChild.appendChild(document.createTextNode("Formação em ")); ir.lastChild.appendChild(el("span", { "data-ate": e.trava })); }
    else ir = btn("Dar a formação", function () {
      var gasto = performance.now() - chegou;
      if (!e.lido && gasto < minimo) return fala("salomao", "Salomão", "O foco do jogo é aprender enquanto se diverte, você está aprendendo ou só pulando tudo?", [["Vou ler com calma", function () { ler(id); }], ["Já li, pode seguir", function () { e.lido = 1; comecar(); }, "cl"]]);
      e.lido = 1; comecar();
    }, "", "gente");
    function comecar() { mudou(); salomao("formacao", function () { formacao(id); }, "Bora"); }
    folha(el("div", { class: "topo" }, [el("span", { txt: "Manifesto Comunista · Trecho " + (i + 1) }), botaoX()]),
      el("div", { class: "rola" }, [el("h1", { txt: x.titulo }), el("div", { class: "obra" }, comGlossario(x, mostra)), x.nota ? el("p", { class: "nota", css: "margin-top:16px", txt: x.nota }) : null]),
      el("div", { class: "pe" }, [dica, btn("Explica pra mim", function () { fala(x.autor, x.autor === "marx" ? "Marx explica" : "Engels explica", x.fala, [["Voltar ao texto", function () { ler(id); }]], "Fala criada para o jogo. Não é citação."); }, "am autor"), ir]));
    camada.querySelector(".autor").prepend(el("img", { src: retrato(x.autor), alt: "" }));
    pintar();
  }

  /* ---- Perguntas (formação e revisão) ---- */
  var GENTE = ["estivadora", "operador", "conferente", "analista"];
  function perguntar(o) {                   /* o: {q, topo, feito(certo, porque)} */
    var q = o.q, quem = GENTE[(q.id.charCodeAt(0) + q.id.charCodeAt(2)) % 4], area = el("div", { class: "acoes" }), travou = false;
    painel = { fala: true }; avisos.textContent = ""; camada.textContent = "";
    camada.appendChild(el("div", { class: "veu forte" }));
    camada.appendChild(el("section", { class: "fala prova", role: "dialog", "aria-modal": "true", "aria-label": "Pergunta" }, [o.topo, el("img", { class: "quem", src: retrato(quem), alt: "" }), el("div", { class: "balao", txt: q.enunciado }), area]));
    function fim(certo, bt) {
      if (travou) return; travou = true;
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
  function formacao(id) {
    var x = trechoDe(id), e = M.trecho(s, id), q = x.perguntas.filter(function (q) { return e.certas.indexOf(q.id) < 0; })[0];
    if (!q || tempo() < e.trava) return ler(id);
    var bolas = el("div", { class: "bolas", role: "img", "aria-label": e.certas.length + " de 5 certas" });
    x.perguntas.forEach(function (_, i) { bolas.appendChild(el("i", { class: i < e.certas.length ? "s" : i === e.certas.length ? "a" : "" })); });
    perguntar({ q: q, topo: el("div", { class: "topo" }, [bolas, botaoX()]), feito: function (certo) {
      var r = M.responder(s, id, q.id, certo, x.perguntas.length, tempo()); mudou(); pintar();
      if (!certo) return { titulo: "Ainda não", texto: (r.ganho ? r.ganho + " de Consciência. " : "") + "Este trecho descansa " + N.consciencia.espera_erro_minutos + " minutos. O que você acertou continua valendo.", rotulo: "Voltar ao grupo", f: function () { salomao("primeiro_erro", fechar, "Certo"); } };
      return { titulo: "Certo! +" + r.ganho + " de Consciência", texto: q.porque, rotulo: r.pronto ? "Concluir" : "Próxima", f: function () {
        var seguir = r.pronto ? function () { fechar(); aviso("“" + x.titulo + "” estudado!", "livro"); novidades(); } : function () { formacao(id); };
        if (r.subiu) { aviso("Consciência nível " + M.nivel(s) + "!", "livro"); } seguir();
      } };
    } });
  }
  function novidades() {
    if (painel) return;
    if (M.bibliotecaAberta(s) && !s.vistas.f_biblioteca) { lugarAtual = "mapa"; mudaCena(); return salomao("biblioteca", fechar, "Vou lá ver"); }
    if (M.podeAssembleia(s) && !s.vistas.aviso_ass) { visto("aviso_ass"); mudou(); aviso("O grupo quer fazer uma assembleia!", "gente"); }
  }

  /* ---- Biblioteca ---- */
  function lidos() { return C.trechos.filter(function (t) { return (s.trechos[t.id] || {}).pronto; }); }
  function pLivros() {
    abrirPainel("Livros lidos", function (c) {
      var l = lidos();
      if (!l.length) c.appendChild(el("p", { txt: "A estante ainda está vazia." }));
      l.forEach(function (x) { c.appendChild(cartao("livro", x.titulo, "Manifesto Comunista · Trecho " + (C.trechos.indexOf(x) + 1), { acao: btn("Reler", function () { ler(x.id); }, "cl") })); });
    });
  }
  function pGlossario() {
    abrirPainel("Glossário", function (c) {
      var g = []; C.trechos.forEach(function (t) { if (s.trechos[t.id]) g = g.concat(t.glossario); });
      g.sort(function (a, b) { return a.termo.localeCompare(b.termo, "pt"); });
      if (!g.length) return c.appendChild(el("p", { txt: "As palavras dos trechos que você ler aparecem aqui." }));
      c.appendChild(el("ul", { class: "linhas" }, g.map(function (x) { return el("li", { css: "display:block" }, [el("b", { txt: x.termo, css: "display:block;white-space:normal" }), x.texto]); })));
    });
  }
  function pRevisao() {
    abrirPainel("Revisão de hoje", function (c) {
      var r = M.revisao(s, tempo()), fila = M.filaRevisao(s), T = N.meta_diaria.perguntas, bolas = el("div", { class: "bolas", css: "margin-bottom:14px" });
      for (var i = 0; i < T; i++) bolas.appendChild(el("i", { class: i < r.feitas ? "s" : "" }));
      c.appendChild(bolas);
      if (r.feitas >= T) return c.appendChild(cartao("certo", "Meta de hoje cumprida!", s.dobro ? "As próximas " + s.dobro + " cotizações valem o dobro." : "Amanhã tem mais."));
      if (!fila.length) return c.appendChild(el("p", { txt: "Conclua um trecho na mesa do grupo para ter o que revisar." }));
      c.appendChild(cartao("livro", r.feitas + " de " + T + " perguntas", "Cumprir a meta dobra as próximas " + N.meta_diaria.bonus_cotizacoes + " cotizações. Aqui, errar não tira pontos.", { acao: btn(r.feitas ? "Continuar" : "Começar", revisar, "", "livro") }));
    });
  }
  function revisar() {
    var fila = M.filaRevisao(s), r = M.revisao(s, tempo()), q = fila.length && pergunta(fila[0]);
    if (!q || r.feitas >= N.meta_diaria.perguntas) return pRevisao();
    perguntar({ q: q, topo: el("div", { class: "topo" }, [el("span", { txt: "Revisão · " + (r.feitas + 1) + " de " + N.meta_diaria.perguntas }), botaoX()]), feito: function (certo) {
      var x = M.revisar(s, q.id, certo, tempo()); mudou(); pintar();
      return { titulo: certo ? "Certo! +" + x.ganho + " de Consciência" : "Ainda não", texto: certo ? q.porque : "Ela volta para a fila. Vale reler “" + trechoDe("t" + q.id.split(".")[0]).titulo + "”.", rotulo: x.fim ? "Concluir a meta" : "Próxima", f: function () { if (x.fim) aviso("Meta cumprida: cotização em dobro!", "exclusiva"); if (x.subiu) aviso("Consciência nível " + M.nivel(s) + "!", "livro"); revisar(); } };
    } });
  }

  /* ---- Assembleia ---- */
  var DEFENDE = { leninista: "operador", anarquista: "estivadora", "social-democrata": "analista" };
  var PROS = {
    leninista: [["mais", "Consciência +20%"], ["menos", "O grupo cansa mais rápido"], ["so", "Jornal do comitê"]],
    anarquista: [["mais", "Fica inspirado com mais facilidade"], ["menos", "Cotização −15%"], ["so", "Caixa de apoio mútuo"]],
    "social-democrata": [["mais", "Cotização +20%"], ["menos", "Panfletagem −15%"], ["so", "Assessoria jurídica"]]
  };
  function assembleia() { salomao("assembleia", function () { escolher(null, mistura(Object.keys(C.modelos))); }, "Ouvir os três"); }
  function escolher(sel, ordem) {
    abrirPainel("Assembleia", function (c) {
      c.appendChild(el("div", { class: "tres" }, ordem.map(function (k) { return el("button", { type: "button", "aria-pressed": String(sel === k), clique: function () { escolher(k, ordem); } }, [el("img", { src: retrato(DEFENDE[k]), alt: "" }), el("span", { txt: C.modelos[k].nome })]); })));
      if (!sel) return c.appendChild(el("p", { txt: "Toque em cada colega para ouvir a defesa." }));
      var m = C.modelos[sel];
      c.appendChild(el("div", { class: "balao", css: "margin-bottom:12px" }, [el("small", { txt: "O que defendemos: " + m.defende, class: "def" }), el("div", { txt: m.fala })]));
      c.appendChild(el("ul", { class: "pros" }, PROS[sel].map(function (p) { return el("li", { class: p[0], txt: p[1] }); })));
      c.appendChild(el("p", { class: "nota", txt: "Para ler: " + m.referencia }));
      c.appendChild(btn("Votar nesta linha", function () {
        abrirPainel("Confirmar o voto", function (d) {
          d.appendChild(el("p", { css: "margin-bottom:16px;font-size:1.1em", txt: "O comitê vai seguir a linha " + sel + ". Neste protótipo, a escolha só muda recomeçando." }));
          d.appendChild(btn("Aprovar em assembleia", function () { s.modelo = sel; mudou(); fala(DEFENDE[sel], "O grupo", C.decisao.replace("{modelo}", sel), [["Escolher nome e símbolo", function () { identidade({ forma: "estrela", cor: "vermelho" }, ""); }]]); }));
          d.appendChild(btn("Ouvir de novo", function () { escolher(sel, ordem); }, "cl"));
        });
      }));
    });
    camada.querySelector(".painel").scrollTop = 0;
  }
  function identidade(e, nome) {
    abrirPainel("Nome e símbolo", function (c) {
      var campo = el("input", { class: "campo", id: "nome", maxlength: 28, autocomplete: "off", value: nome, placeholder: "Ex.: Comitê do Refeitório" });
      var ver = el("div", { css: "width:118px;margin:0 auto 14px", html: Desenhos.simbolo(e) });
      function muda(k, v) { e[k] = v; identidade(e, campo.value); }
      c.appendChild(ver); c.appendChild(el("label", { for: "nome", txt: "Nome da organização" })); c.appendChild(campo);
      c.appendChild(el("div", { class: "grade" }, Object.keys(Desenhos.SIMBOLOS).map(function (f) { return el("button", { type: "button", "aria-pressed": String(e.forma === f), "aria-label": Desenhos.SIMBOLOS[f][0], html: Desenhos.simbolo({ forma: f, cor: e.cor }), clique: function () { muda("forma", f); } }); })));
      c.appendChild(el("div", { class: "grade c4" }, Object.keys(Desenhos.CORES).map(function (k) { return el("button", { type: "button", "aria-pressed": String(e.cor === k), "aria-label": k, clique: function () { muda("cor", k); } }, el("span", { css: "background:" + Desenhos.CORES[k][0] })); })));
      c.appendChild(btn("Fundar", function () {
        var n = campo.value.trim().replace(/\s+/g, " ");
        if (n.length < 3) { campo.focus(); return aviso("Escreva um nome com 3 letras ou mais.", "pauta"); }
        s.nome = n; s.simbolo = e; mudou(); fechar(); aviso(n + " está fundada!", "exclusiva"); novidades();
      }));
      c.previousSibling.querySelector(".x").hidden = !s.nome;
    });
  }

  /* ---- Fim do Prólogo ---- */
  function formar() {
    if (!M.formarComissao(s, tempo())) return;
    mudou(); aviso("Comissão de fábrica formada!", "pauta");
    salomao("comissao", function () { irPara("mapa"); aviso("Os Escritórios abriram.", "pauta"); }, "Vamos");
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
    painel = { fim: true }; camada.textContent = "";
    var li = function (a, b) { return el("li", {}, [el("span", { txt: a }), el("b", { txt: b })]); };
    camada.appendChild(el("section", { class: "fimcena", role: "dialog", "aria-label": "Fim do Prólogo" }, [
      el("div", { html: Desenhos.simbolo(s.simbolo || {}) , css: "width:150px" }), el("p", { class: "an", css: "font-size:26px;overflow-wrap:anywhere", txt: s.nome }), el("h1", { txt: "Fim do Prólogo" }),
      el("p", { css: "font-size:1.12em", txt: "Eram quatro na mesa do refeitório. A pauta foi entregue, e a empresa vai ter que responder." }),
      el("ul", { class: "linhas" }, [li("Militantes", num(s.militantes)), li("Trechos estudados", String(lidos().length)), li("Perguntas certas", num(s.total.acertos)), li("Dinheiro arrecadado", reais(s.total.arrecadado)), li("Tempo de luta", duracao(s.comissao - s.inicio - (s.salto || 0)))]),
      btn("Continuar no porto", function () { irPara("porto"); }, "am")]));
  }

  /* ---- Ajustes e painel de teste ---- */
  function ajustar() { document.documentElement.style.setProperty("--fs", s.letra || 1); jogo.classList.toggle("calmo", !!s.calmo); jogo.classList.toggle("anima", !s.calmo); }
  function ajustes() {
    abrirPainel("Ajustes", function (c) {
      c.appendChild(el("p", { class: "nota", txt: "Tamanho da letra" }));
      c.appendChild(el("div", { class: "grade c4", css: "grid-template-columns:repeat(3,1fr)" }, [[1, "A"], [1.15, "A+"], [1.3, "A++"]].map(function (v) { return el("button", { type: "button", "aria-pressed": String((s.letra || 1) === v[0]), css: "background:#fff;font-weight:700", txt: v[1], clique: function () { s.letra = v[0]; ajustar(); mudou(); refazPainel(); } }); })));
      c.appendChild(btn(s.calmo ? "Ligar as animações" : "Reduzir as animações", function () { s.calmo = !s.calmo; ajustar(); mudou(); refazPainel(); }, "cl"));
      c.appendChild(el("h3", { txt: "Painel de teste", css: "margin:22px 0 2px;font-size:19px" }));
      c.appendChild(el("p", { class: "nota", txt: "Só existe no protótipo, para você ver tudo sem esperar." }));
      c.appendChild(btn("Avançar meio dia (10 min)", function () { s.salto = (s.salto || 0) + M.DIA / 2; s.vistas.testou = 1; passar(); mudou(); fechar(); }, "cl", "sol"));
      c.appendChild(btn("Ganhar R$ 1.000", function () { s.fundos += 1000; s.vistas.testou = 1; mudou(); pintar(); }, "cl", "moeda"));
      c.appendChild(btn("Ganhar 10 militantes", function () { s.militantes = Math.min(M.lugares(s), s.militantes + 10); s.vistas.testou = 1; mudou(); pintar(); }, "cl", "gente"));
      c.appendChild(btn("Recomeçar do zero", function () {
        abrirPainel("Recomeçar?", function (d) {
          d.appendChild(el("p", { css: "margin-bottom:16px;font-size:1.1em", txt: "Isso apaga esta partida inteira. Não dá para desfazer." }));
          d.appendChild(btn("Apagar e recomeçar", function () { s = partidaNova(); sujo = true; salvar(); lugarAtual = "mapa"; ajustar(); mudaCena(); fechar(); inicio(null); }));
          d.appendChild(btn("Cancelar", ajustes, "cl"));
        });
      }, "cl"));
    });
  }

  /* ---- Tempo ---- */
  function passar() {
    var r = M.avancar(s, tempo());
    if (r.dias) {
      if (r.inspirados) aviso("O grupo estava inspirado: tudo em dobro!", "raio");
      aviso("Amanheceu: +" + reais(r.fundos) + (r.militantes ? " e +" + r.militantes + (r.militantes > 1 ? " militantes" : " militante") : ""), "sol");
      if (r.cheio) aviso("Não cabe mais gente: melhore o canto de reunião.", "gente");
    }
    if (r.rifa) { aviso("Rifa concluída: +" + reais(r.rifa.valor), "rifa"); if (painel && painel.titulo === "Cozinha") refazPainel(); }
    if (r.dias || r.rifa) mudou();
    return r;
  }
  function resumo(r, antes) {
    var g = Math.floor(s.militantes - antes.m), linhas = [["Tempo contado", duracao(r.contado) + " de " + M.horasFora(s) + " h"], ["Cotização", "+" + reais(r.fundos)]];
    if (r.rifa) linhas.push(["Rifa", "+" + reais(r.rifa.valor)]);
    linhas.push(["Militantes", "+" + g]);
    var cx = fala("salomao", "Salomão", C.falas.volta, [["Voltar ao trabalho", function () { fechar(); novidades(); }]]);
    cx.insertBefore(el("ul", { class: "linhas", css: "width:100%;margin:12px 0 0;flex:none" }, linhas.map(function (l) { return el("li", {}, [el("span", { txt: l[0] }), el("b", { txt: l[1] })]); })), cx.lastChild);
  }
  function batida() { if (parado || !s) return; passar(); pintar(); if (performance.now() - ultimoSalvo > 60000) { sujo = true; salvar(); } }
  function volta(r) { base = r.agora; p0 = performance.now(); salvoEm = r.salvo_em; }

  /* ---- Começo ---- */
  function partidaNova() {
    var n = M.novo(base + (performance.now() - p0), Math.floor(Math.random() * 2147483647));
    n.inicio -= M.DIA * 0.05;                                       /* começa com o dia já claro */
    return n;
  }
  function inicio(r) {
    pintar();
    if (r) return resumo(r.r, r.antes);
    if (!s.vistas.f_abertura) salomao("abertura", fechar, "Vamos!");
  }
  function adiantar() {                     /* baixa as próximas imagens com calma, para a cena não piscar ao abrir */
    var l = [];
    ["porto", "biblioteca"].forEach(function (c) { l.push(c + "-dia", c + "-noite"); (P[c].pessoas || []).forEach(function (o) { l.push("retrato-" + o.id); ["dia-1", "noite-1", "dia-2", "noite-2"].forEach(function (x) { l.push(c + "-" + o.id + "-" + x); }); }); });
    l.concat(["retrato-salomao", "retrato-marx", "retrato-engels"]).forEach(function (n) { new Image().src = ARTE + n + V; });
  }
  function mostrar(qual) { ["espera", "negado", "falha", "jogo"].forEach(function (i) { $(i).hidden = i !== qual; }); }
  function carregar() {
    mostrar("espera");
    return Nuvem.abrir().then(function (r) {
      volta(r);
      return Promise.all([Nuvem.conteudo(), Nuvem.json("numeros.json"), Nuvem.json("arte/cenas.json?v=1")]).then(function (x) {
        C = x[0]; N = x[1]; P = x[2]; M = Motor(N);
        document.title = "Luta de Classes | Pinhão-Vermelho";
        s = r.estado && r.estado.v ? r.estado : partidaNova();
        s.ultimo = Math.min(s.ultimo, salvoEm + (s.salto || 0) + 5000, tempo());   /* o tempo fora conta pelo relógio do servidor */
        var antes = { m: s.militantes }, ultimo = s.ultimo, a = M.avancar(s, tempo());
        mostrar("jogo"); if (!barra.firstChild) montarBarra(); ajustar(); mudaCena();
        sujo = true; salvar();
        inicio(tempo() - ultimo > 3 * MIN && s.vistas.f_refeitorio ? { r: a, antes: antes } : null);
        setInterval(batida, 1000); setTimeout(adiantar, 1500);
      });
    }).catch(function (e) {
      if (e.tipo === "negado") return mostrar("negado");
      $("falha-texto").textContent = e.tipo === "rede" ? "Confira a internet e tente de novo." : "Algo deu errado ao abrir."; mostrar("falha");
      if (!e.tipo && window.console) console.error(e);
    });
  }
  $("falha-de-novo").onclick = function () { location.reload(); };
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && painel && painel.titulo && !parado && camada.querySelector(".x:not([hidden])")) fechar(); });
  var saiu = 0;
  document.addEventListener("visibilitychange", function () {
    if (!s || parado) return;
    if (document.hidden) { saiu = Date.now(); passar(); sujo = true; salvar(true); }
    /* o relógio da página pode parar com a tela apagada: ao voltar, confere com o servidor */
    else if (saiu && Date.now() - saiu > 30000) Nuvem.salvar(s).then(function (r) {
      var antes = { m: s.militantes }, ultimo = s.ultimo; base = r.agora; p0 = performance.now();
      var a = M.avancar(s, tempo()); mudou(); pintar();
      if (tempo() - ultimo > 3 * MIN && !painel) resumo(a, antes); else if (a.dias) aviso("Enquanto isso: +" + reais(a.fundos), "sol");
    }).catch(function (e) { if (e.tipo === "outro") travar("O jogo foi aberto em outro aparelho.", "Continuar neste aqui"); });
  });
  window.addEventListener("pagehide", function () { if (s && !parado) { sujo = true; salvar(true); } });
  carregar();
})();

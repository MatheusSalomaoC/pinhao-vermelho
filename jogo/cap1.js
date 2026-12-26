/* Luta de Classes: telas do Capítulo 1. As regras estão em motor1.js (X); os textos ficam no banco (H.C().cap1).
   Recebe de telas.js as ferramentas de que precisa (H). Cada lugar da cidade é uma cena em que o boneco anda. */
var Cap1 = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, ic = H.ic, num = H.num, reais = H.reais, M = H.M, X = H.X, N = M.N, K = N.cap1;
  var CENA = { campo: "fazenda", "casa-do-campo": "fazenda", "fabrica-1": "metalurgica", "fabrica-2": "madeireira" }, MAPA = { fazenda: "campo", metalurgica: "fabrica-1", madeireira: "fabrica-2" };
  var ICONE = { partido: "exclusiva", padaria: "cafe", mercado: "banca", fazenda: "plantio", farmacia: "saude", escola: "livro", madeireira: "serraria", metalurgica: "oficina", universidade: "nucleo", prefeitura: "pauta", escritorios: "porto", sindicato: "gente", defesa: "gente" };
  var REC = { alimentos: ["Alimentos", "plantio"], madeira: ["Madeira", "serraria"], metal: ["Metal", "oficina"], insumos: ["Insumos", "banca"], cestas: ["Cestas de greve", "rifa"], remedios: ["Remédios", "saude"] };
  var MOV = { secundarista: "Movimento secundarista", universitario: "Movimento universitário" };
  var DO = { padaria: "da padaria", mercado: "do mercado", farmacia: "da farmácia", escola: "da escola", universidade: "da universidade", escritorios: "dos escritórios" };
  var ultimaQueixa = 0, turma = [];

  function s() { return H.s(); }
  function T() { return H.C().cap1; }
  function L() { return T().linhas[s().modelo]; }
  function t() { return H.tempo(); }
  function cenaDe(id) { return CENA[id] || id; }
  function ligado() { return !!s().c1; }
  function um(l) { return l[Math.floor(Math.random() * l.length)]; }
  function visto(k) { var v = s().vistas; if (v[k]) return true; v[k] = 1; return false; }
  function troca(txt) { return txt.split("{sede}").join(nomeSede()).split("{grupo}").join(s().nome || "o grupo"); }
  function nomeSede() { return (L() && L().sede) || T().nomes.partido; }
  function nome(l) { return l === "partido" ? nomeSede() : l === "sindicato" ? "Porto" : T().nomes[l]; }
  /* no mapa, o prédio só ganha nome depois que o grupo abre a sede */
  function nomeNoMapa() { return X.aberto(s(), "partido") ? nomeSede() : ""; }
  function aberto(id) { var l = cenaDe(id); return ligado() && K.ordem.indexOf(l) >= 0 && X.aberto(s(), l); }
  function eLugar(l) { return K.ordem.indexOf(l) >= 0; }
  /* mercado e farmácia não fecham: à noite sobra pouca gente, mas dá para conversar, comprar e vender */
  function noturno(l) { return l === "mercado" || l === "farmacia"; }
  function aqui(f) { return H.noite() && noturno(H.lugar()) ? f : GRUPO(f); }
  function ir(l, f) { return function () { if (H.lugar() !== l) H.irPara(l); if (f) f(); }; }
  function S_() { return L().sind; }                                 /* o sindicato, do jeito da linha */
  function doPorto() { return (s().modelo === "zapatista" ? "Assembleia" : "Sindicato") + " do porto"; }

  /* ---- Gente da cidade: aparência fixa, sempre a mesma para a mesma pessoa ---- */
  var ROUPA = { padaria: ["#fff3bd", "#b3162f"], mercado: ["#1a8d4f", "#f5c400"], fazenda: ["#c9a26b", "#6b8f3a"], farmacia: ["#e8f3f0", "#2d6cae"], escola: ["#5a1f82", "#2d6cae"], madeireira: ["#b5651d", "#4b6b3a"], metalurgica: ["#2f4f7f", "#6b6f7a"], universidade: ["#9b1228", "#27334d"], prefeitura: ["#e9e2d0", "#4a4650"], escritorios: ["#dfe6f2", "#27334d"], partido: ["#b3162f", "#5a1f82"], sindicato: ["#d98a1f", "#4a4650"] };
  function cara(l, i, g) {
    var h = 7; (l + i).split("").forEach(function (x) { h = (h * 31 + x.charCodeAt(0)) >>> 0; });
    function de(lista) { h = (h * 1103515245 + 12345) >>> 0; return lista[(h >>> 8) % lista.length]; }
    var f = g === "f", c = { genero: f ? "feminino" : "masculino", peso: de([0.3, 0.45, 0.6, 0.8]), musculos: de([0.2, 0.4, 0.6]), altura: de([0.35, 0.5, 0.65, 0.75]), pele: "p" + (1 + (i * 4 + l.length * 2 + (h >>> 5) % 2) % 9), rosto: de(["oval", "redondo", "quadrado", "coracao", "comprido"]),
      cabelo: f ? de(["black", "cacheadoLongo", "chanel", "coque", "curto"]) : de(["curto", "raspado", "curto", "black"]), cabeloCor: de(["#1c1214", "#1c1214", "#3b2219", "#6b3f25", "#8f8a88"]), barba: f ? "nenhum" : de(["nenhum", "curta", "bigode", "nenhum"]),
      blusa: de(["camiseta", "camisa", "listrada", "moletom"]), blusaCor: ROUPA[l][i % 2], calca: de(["jeans", "social", "cargo"]), calcaCor: de(["#27334d", "#2f4f7f", "#4a4650"]), tenis: de(["tenis", "bota", "sapatilha"]), tenisCor: de(["#7a4a28", "#2a2430", "#f4f0f5"]), acessorios: {} };
    if (de([0, 1, 2]) === 0) c.acessorios.olhos = "oculosRedondo"; if (f && de([0, 1]) === 0) c.acessorios.orelha = "argolas"; if (l === "madeireira" || l === "metalurgica") c.acessorios.cabeca = "capacete"; else if (l === "fazenda") c.acessorios.cabeca = "chapeuPalha";
    return c;
  }
  /* i: número da pessoa no lugar, ou "dono" */
  function pessoa(l, i) {
    var d = i === "dono" ? T().donos[l] : T().gente[l][i], n = i === "dono" ? 8 : i, conf = cara(l, n, d[2]);
    if (i === "dono") { conf.blusa = "camisa"; conf.blusaCor = "#fff"; conf.calca = "social"; delete conf.acessorios.cabeca; }
    return { id: l + ":" + i, nome: d[0], papel: d[1], conf: conf, voz: d[2] + (n + l.length) % 4 };
  }
  function pelego() { var d = T().pelego; return { id: "pelego", nome: d[0], papel: d[1], conf: { genero: "masculino", peso: 0.7, musculos: 0.2, altura: 0.6, pele: "p2", rosto: "cheio", cabelo: "curto", cabeloCor: "#6b3f25", barba: "bigode", blusa: "camisa", blusaCor: "#fff", paleto: "nenhum", calca: "social", calcaCor: "#4a4650", tenis: "social", tenisCor: "#2a2430", acessorios: { pescoco: "gravata" } }, voz: "m2" }; }
  function ator(p) { return { id: p.id, svg: H.boneco(p.conf, { busto: true }), voz: p.voz }; }

  /* ---- Minijogos: aparecem no painel do que cada um tem a ver ---- */
  var JOGO = null;
  function mini(c, lista) {
    if (!T().mini) return; if (!JOGO) { var H2 = Object.create(H); H2.nomeDo = nome; H2.nomeGrupo = function () { return s().nome || "O grupo"; }; H2.gente = function (l) { return T().gente[l]; }; H2.alguem = function () { var k = Object.keys(T().gente), l = um(k); return pessoa(l, Math.floor(Math.random() * T().gente[l].length)); }; JOGO = Minijogos(H2); }
    sec(c, "Mão na massa"); lista.forEach(function (x) { c.appendChild(JOGO.cartao(x[0], x[1])); });
  }
  function mural(c) { if (X.aberto(s(), "partido")) mini(c, [["panfletagem", "partido"], ["boletim", "partido"]]); }

  /* As pessoas que andam pelo lugar. o: { cena, eu, dados, lugar, depois } */
  function povo(o) {
    var l = o.lugar, lista = T().gente[l]; turma = []; if (!lista || (H.noite() && !noturno(l))) return;
    var pts = o.dados.pontos || [o.dados.andar.inicio], n = Math.min(lista.length, 6);
    if (H.noite()) { var d = M.dia(s(), t()); poe(d % n, pts[d % n % pts.length]); poe((d + 3) % n, pts[(d + 3) % n % pts.length]); return sinais(); }     /* o turno da noite muda a cada dia */
    for (var i = 0; i < n; i++) poe(i, pts[i % pts.length]);
    if (T().donos[l]) poe("dono", pts[pts.length - 1]);
    function poe(i, em) {
      var p = pessoa(l, i), b = o.cena.novo({ id: p.id, svg: H.boneco(p.conf, { pose: "diagonal" }), em: em, rotulo: p.nome + ", " + p.papel + ". Conversar", lado: em[0] > o.eu.x ? -1 : 1, rapidez: 0.6, toque: function () { H.ate(p.id, H.aoLado(o, b), function () { b.para(); b.vira(o.eu.x); o.eu.vira(b.x); toque(l, i, b); }); } });
      b.quem = i; b.el.dataset.quem = i; turma.push(b);
      (function vida() { o.depois(9000 + Math.random() * 14000, function () { if (!b.rota.length && !H.aberto()) { if (Math.random() < 0.35 && T().ditos[l]) b.diz(um(T().ditos[l])); } vida(); }); })(); H.rotina(o, b, em);
    }
    sinais();
  }
  /* o sinal "!" em cima de quem ainda falta ouvir */
  function sinais() {
    var l = H.lugar(); if (!ligado() || !eLugar(l) || !turma.length) return;
    var pode = (!H.noite() || noturno(l)) && t() >= s().conversa_em && X.ORG.indexOf(l) >= 0, o = pode ? X.org(s(), l) : null;
    turma.forEach(function (b) { var q = pode && (b.quem === "dono" ? X.podeDono(s(), l) : !o.gente[b.quem]), e = b.el.querySelector(".n"); if (q && !e) b.el.appendChild(el("span", { class: "n", txt: "!" })); else if (!q && e) e.remove(); });
  }
  function toque(l, i, b) {
    if (X.ORG.indexOf(l) >= 0) return conversa(l, i);
    var p = pessoa(l, i); H.fala(ator(p), p.nome + ", " + p.papel, troca(T().ditos[l][(i + M.dia(s(), t())) % T().ditos[l].length]), l === "partido" && X.podeAcolher(s(), t()) ? [["Desabafar", pAcolher], ["Até já", H.fechar, "cl"]] : [["Até já", H.fechar]]);
  }

  /* ---- Conversas que organizam o lugar ---- */
  function conversa(l, i) {
    var p = pessoa(l, i), o = X.org(s(), l), dono = i === "dono", c = T().conversas;
    if (dono && X.aliado(s(), l)) return H.fala(ator(p), p.nome + ", " + p.papel, T().donos[l][3], [["Combinado", H.fechar]]);
    if (dono && !X.podeDono(s(), l)) return H.fala(ator(p), p.nome + ", " + p.papel, T().dono_espera, [["Entendi", H.fechar]], { nota: "Essa conversa abre com o lugar " + K.org.dono[o.dono] + "% organizado. Agora: " + X.pct(s(), l) + "%." });
    if (!dono && o.gente[i]) return H.fala(ator(p), p.nome + ", " + p.papel, um(T().nucleo_falas), [["Ver o núcleo", function () { pNucleo(l); }], ["Até já", H.fechar, "cl"]], { nota: "Já faz parte do núcleo daqui." });
    if (t() < s().conversa_em) return H.aviso("O pessoal está ocupado. Volte " + H.quando(s().conversa_em) + ".", "relogio");
    H.dialogo({ ator: ator(p), id: p.id, rotulo: p.nome + ", " + p.papel, c: dono ? c.donos[l][o.dono] : c[l][i], vale: function (pontos, max) { return X.conversar(s(), l, i, pontos, max, t(), dono); },
      info: function (r) {
        if (r.resultado !== "sim") return null;
        return dono ? ["b", ["Primeira conversa feita", "Ficou pensando no assunto", "Já ouve vocês de outro jeito", "Falta só mais uma", "Agora está do lado do grupo!"][r.dono - 1], r.dono < DONO ? "Conversas com quem é dono: " + r.dono + " de " + DONO + "." : T().donos[l][4]] : ["b", "Entrou para o núcleo!", "Mais " + r.mais + "% do lugar organizado. Agora: " + X.pct(s(), l) + "%."];
      }, depois: function () { H.fechar(); if (X.completo(s(), l)) completou(l); } });
  }
  function completou(l) {
    if (visto("ok_" + l)) return; H.mudou(); H.momento();
    H.destaque({ ic: ICONE[l], titulo: nome(l) + ": tudo organizado!", txt: T().vantagens[l], som: "melhoria", tipo: "festa" }); H.pinta();
  }
  function conferir() { K.ordem.concat("sindicato").forEach(function (l) { if (l !== "partido" && X.completo(s(), l)) completou(l); }); ["secundarista", "universitario"].forEach(function (k) { if (s().c1.mov[k] >= 100 && !visto("ok_" + k)) { H.mudou(); H.destaque({ ic: "gente", titulo: k === "secundarista" ? "Nasceu o movimento secundarista!" : "Nasceu o movimento universitário!", txt: T().vantagens[k], som: "melhoria", tipo: "festa" }); } }); }

  /* ---- Peças dos painéis ---- */
  function medidor(v, rot) { return el("div", { class: "medidor" }, [el("div", { class: "barrinha" }, el("i", { css: "width:" + Math.max(2, Math.min(100, v)) + "%" })), el("span", { txt: rot || Math.round(v) + "%" })]); }
  function li(a, b, k) { return el("li", { class: k || "" }, [el("span", { txt: a }), typeof b === "string" ? el("b", { txt: b }) : b]); }
  function sec(c, txt) { c.appendChild(el("h3", { class: "sec", txt: txt })); }
  function nota(c, txt, classe) { c.appendChild(el("p", { class: classe || "nota", txt: txt })); }
  function desliga(b, sim) { if (sim) b.disabled = true; return b; }
  function painel(titulo, chave, f) { H.abrirPainel(titulo, f, chave); H.pinta(); }
  var GRUPO = H.comOGrupo, DONO = K.org.dono.length;

  /* Melhorias do capítulo, no mesmo desenho das do porto */
  function comparar(k) {
    var a = s(), d = JSON.parse(JSON.stringify(a)); d.c1.up[k] = X.up(d, k) + 1;
    function l(r, f, v) { return [r, v(f(a)), v(f(d))]; }
    var pc = function (v) { return Math.round(v) + "%"; }, lug = { plantio: "fazenda", serraria: "madeireira", oficina: "metalurgica" }[k];
    if (k === "tamanho") return [l("Lugares no grupo", M.lugares, num)];
    if (k === "nucleo") return [l("Consciência por acerto", M.ganhoAcerto, num)];
    if (k === "reuniao") return [l("Cada reunião de núcleo organiza", function (x) { return X.defT("reuniao", x).org; }, function (v) { return "+" + v + "%"; })];
    if (k === "cafe") return [l("Felicidade por café", X.alegriaCafe, function (v) { return "+" + H.dec(v); })];
    if (k === "banca") return [l("Doces e artesanato, por dia", X.banca, reais), a.modelo === "social-democrata" ? l("Preço para comprar", function (x) { return 100 * X.compra(x, "insumos") / K.precos.insumos; }, pc) : l("Preço para vender", function (x) { return 100 * X.venda(x, "alimentos") / K.precos.alimentos; }, pc)];
    if (k === "turmas") return [l("Vagas na formação", X.vagasForm, num), l("Consciência por hora, com todas as vagas", function (x) { return X.up(x, "turmas") * K.formacao.por_hora; }, H.dec)];
    if (k === "movuni") return [l("Força da tarefa do movimento", function (x) { return K.tarefas.movimento.passo * (1 + 0.2 * X.up(x, "movuni")); }, function (v) { return "+" + Math.round(v) + "%"; }), l("Consciência por acerto", M.ganhoAcerto, num)];
    return [l("Vagas de trabalho", function (x) { return X.vagas(x, lug); }, num), l("Produção de cada pessoa", function (x) { return 100 * (1 + 0.15 * X.up(x, k)); }, pc)];
  }
  function IC(k) { return k === "reuniao" ? "gente" : k; }
  function melhoria(k) {
    var x = X.melhoria(s(), k), max = x.falta === "max", pinos = el("span", { class: "pinos", role: "img", "aria-label": "Nível " + x.nivel + " de " + x.maximo }), fora = H.noite();
    for (var i = 0; i < x.maximo; i++) pinos.appendChild(el("i", { class: i < x.nivel ? "s" : "" }));
    var preco = reais(x.custo || 0) + (x.madeira ? " + " + x.madeira + " de madeira" : "") + (x.metal ? " + " + x.metal + " de metal" : "");
    var rot = max ? "No máximo" : x.obra ? "A assembleia decide " + H.quando(x.obra.fim) : x.falta === "nivel" ? "Pede Consciência nível " + x.pede : x.falta === "fundos" ? preco + " (faltam " + reais(Math.ceil(x.custo - s().fundos)) + ")" : x.falta ? preco + " (falta " + x.falta + ")" : fora ? preco + " (só de dia)" : (x.nivel ? "Melhorar por " : "Montar por ") + preco;
    var b = desliga(btn(rot, GRUPO(function () {
      var antes = comparar(k), foi = X.comprar(s(), k, t()); if (!foi) return; H.mudou();
      if (foi === "consulta") H.aviso("Levado à assembleia. A resposta sai " + H.quando(X.melhoria(s(), k).obra.fim) + ".", "gente");
      else H.destaque({ ic: IC(k), titulo: x.nome + ": nível " + X.up(s(), k), linhas: antes.map(function (l) { return [l[0], l[1] + " → " + l[2]]; }), som: "melhoria", tipo: "festa" });
      H.refaz(); H.pinta();
    }), "am", x.falta || fora ? (x.falta === "nivel" ? "cadeado" : null) : "sobe"), x.falta || fora);
    return el("section", { class: "mel" + (x.falta || fora ? "" : " pode"), "data-mel": k }, [el("div", { class: "fita" }, [el("span", { html: ic("sobe") }), el("span", { txt: "Melhoria" })]), el("div", { class: "cabm" }, [el("span", { class: "ico", html: ic(IC(k)) }), el("span", {}, [el("h3", { txt: x.nome }), pinos])]), el("p", { txt: troca(T().melhorias[k]) }),
      el("div", { class: "ad" }, comparar(k).map(function (l) { return max ? el("div", { class: "l" }, [el("small", { txt: l[0] }), el("b", { txt: l[1] })]) : el("div", { class: "l" }, [el("small", { txt: l[0] }), el("span", { class: "a" }, [el("i", { txt: "agora" }), el("b", { txt: l[1] })]), el("span", { class: "s", "aria-hidden": "true", txt: "→" }), el("span", { class: "d" }, [el("i", { txt: "depois" }), el("b", { txt: l[2] })])]); })), b]);
  }

  /* Tarefa com hora para acabar */
  function textoT(k, n, l) { if (k === "sindloc") { var q = S_().passos[Math.min(2, n == null ? X.sindLocal(s(), l) : n)]; return [q[0], q[1].split("{do}").join(DO[l]), "gente"]; } if (k === "defesa") { var d = T().defesa.niveis; return d[Math.min(d.length - 1, n == null ? X.defesa(s()) : n)]; } var e = L().tarefas || {}; return e[k] || T().tarefas[k]; }
  function andamento(x) { return el("div", { class: "larga-toda" }, [el("div", { class: "barrinha" }, el("i", { "data-de": x.ini, "data-fim": x.fim })), el("p", { css: "text-align:right;margin-top:4px", txt: "Fica pronta " + H.quando(x.fim) })]); }
  function ganhos(k, l) {
    if (k === "sindloc") return ["Passo " + (X.sindLocal(s(), l) + 1) + " de " + K.sindicato.passos].concat(X.sindLocal(s(), l) === K.sindicato.passos - 1 ? ["Cotização: +" + Math.round(K.sindicato.cotizacao * 100) + "%"] : []);
    var d = X.defT(k, s()), r = []; if (k === "defesa") r.push("Força de defesa: nível " + (X.defesa(s()) + 1));
    if (d.org) r.push("Lugar organizado: +" + d.org + "%"); if (d.mov) r.push(MOV[d.mov] + ": +" + Math.round(d.passo * (d.mov === "universitario" ? 1 + 0.2 * X.up(s(), "movuni") : 1)) + "%"); if (d.sind) r.push("Força no sindicato: +" + d.sind + "%"); if (d.campanha) r.push("Força da campanha: +" + d.campanha); if (d.forca) r.push("Força fora da eleição: +" + d.forca + "%");
    if (d.aprov) r.push("Aprovação: +" + d.aprov); if (d.gente) r.push("Chegam " + d.gente + " pessoas"); if (d.consc) r.push("Consciência: +" + d.consc); if (d.formados) r.push(d.formados + " pessoas formadas"); if (d.remedios) r.push("Remédios: +" + d.remedios); if (d.alegria) r.push("Felicidade: +" + d.alegria); return r;
  }
  function tarefa(k, l, extra) {
    var x = s().c1.tar.filter(function (y) { return y.k === k && y.l === l; })[0], d = X.defT(k, s()), tx = textoT(k, null, l), icone = tx[2] || "gente";
    if (x) return H.cartao(icone, tx[0], num(x.n) + " militantes na tarefa.", { acao: andamento(x) });
    var f = extra || X.podeT(s(), k, l), custo = X.custoT(s(), k, l), minutos = X.minutosT(s(), k, t());
    var rot = typeof extra === "string" && extra ? extra : f === "satisfacao" ? "O grupo está insatisfeito" : f === "ocupados" ? "Faltam " + (d.ocupa - M.disponiveis(s())) + " militantes livres" : f === "fundos" ? "Faltam " + reais(Math.ceil(custo - s().fundos)) : "Começar (" + d.ocupa + " militantes)";
    var b = desliga(btn(rot, GRUPO(function () { if (!X.tarefa(s(), k, l, t())) return; H.mudou(); H.som("toque"); H.aviso(tx[0] + ": começou!", icone); H.refaz(); H.pinta(); }), "am", f ? null : icone), f);
    return H.cartao(icone, tx[0], troca(tx[1]), { acao: el("div", { class: "larga-toda" }, [el("ul", { class: "efeitos" }, ganhos(k, l).map(function (g) { return H.efeito("sobe", g); })), el("p", { class: "nota", txt: (custo ? "Custa " + reais(custo) + ". " : "Não custa dinheiro. ") + "Fica pronta " + H.quando(t() + minutos * 60000) + " (" + H.duracao(minutos * 60000) + " de verdade)." }), b]) });
  }

  /* ---- Núcleo de cada lugar ---- */
  function pNucleo(l) {
    painel("Núcleo: " + nome(l), "nucleo_lugar", function (c) {
      var o = X.org(s(), l), n = X.nucleo(s(), l), G = T().gente[l];
      c.appendChild(H.numero(X.pct(s(), l) + "% organizado", X.completo(s(), l) ? "Este lugar já conta para a vitória" : n + " de " + G.length + " pessoas no núcleo"));
      c.appendChild(medidor(X.pct(s(), l)));
      c.appendChild(el("div", { class: "caras-n" }, G.map(function (g, i) { return el("button", { type: "button", class: o.gente[i] ? "ja" : "", "aria-label": g[0] + (o.gente[i] ? ", no núcleo" : ", falta conversar"), clique: GRUPO(function () { conversa(l, i); }) }, [el("span", { html: H.boneco(pessoa(l, i).conf, { busto: true }) }), el("b", { txt: g[0] })]); })));
      if (T().donos[l]) { var p = pessoa(l, "dono"); c.appendChild(H.cartao("gente", p.nome + ", " + p.papel, X.aliado(s(), l) ? "Está do lado do grupo. " + T().donos[l][4] : "Conversas: " + o.dono + " de " + DONO + ". " + (X.podeDono(s(), l) ? "Dá para conversar agora." : "A próxima abre com " + K.org.dono[o.dono] + "% do lugar organizado."), X.podeDono(s(), l) ? { acao: btn("Conversar", GRUPO(function () { conversa(l, "dono"); }), "", "gente") } : null)); }
      if (!X.completo(s(), l)) c.appendChild(tarefa("reuniao", l, n ? "" : "Convença alguém primeiro"));
      if (X.bloco(s()) >= K.sindicato.bloco) c.appendChild(cartaoSind(l));
      var jg = { mercado: "contracheque", farmacia: "contracheque", padaria: "base", universidade: "estudo", escritorios: "boato" }[l]; if (jg) mini(c, [[jg, l]]);
      nota(c, T().vantagens[l], "lembrete");
    });
  }

  /* ---- Um sindicato por local de trabalho, do jeito de cada linha. Quem é dono não entra. ---- */
  function cartaoSind(l) { var n = X.sindLocal(s(), l), ok = X.temSind(s(), l); return H.cartao(ok ? "certo" : "gente", S_().nome + " " + DO[l], ok ? S_().pronto.replace("{do}", DO[l]) : "Passos: " + n + " de " + K.sindicato.passos + ".", ok ? null : { acao: btn(S_().botao, function () { pSindicatoDe(l); }, "cl", "gente") }); }
  function pSindicatoDe(l) {
    painel(S_().nome + " " + DO[l], null, function (c) {
      var n = X.sindLocal(s(), l), m = K.sindicato.passos, f = X.podeT(s(), "sindloc", l);
      c.appendChild(H.numero(n + " de " + m, n >= m ? S_().pronto.replace("{do}", DO[l]) : "passos")); c.appendChild(medidor(n / m * 100, n + " de " + m)); nota(c, S_().como, "grande");
      if (n < m) c.appendChild(tarefa("sindloc", l, f === "bloco" ? "Abre no bloco " + K.sindicato.bloco + " do livro" : f === "organizar" ? "Organize " + K.sindicato.organizado + "% do lugar antes" : ""));
      else nota(c, "A cotização do grupo rende " + Math.round(K.sindicato.cotizacao * 100) + "% a mais, e este lugar já pode entrar em greve quando estiver 100% organizado.", "lembrete");
    });
  }

  /* ---- Sede ---- */
  function pContas() {
    painel("Aluguel e contas", "contas", function (c) {
      var x = s().c1, a = x.aluguel, f = X.faltaAluguel(s(), t());
      c.appendChild(H.numero(reais(s().fundos), "no caixa do grupo"));
      c.appendChild(el("ul", { class: "linhas" }, a.comprada ? [li("A sede", "é do grupo")] : [li("Aluguel", reais(K.sede.aluguel)), li("Vence em", f + (f === 1 ? " dia do jogo" : " dias do jogo"))]));
      if (x.divida > 0) { nota(c, "Dívida de " + reais(Math.ceil(x.divida)) + ". Enquanto houver dívida, 30% do que entra vai para ela e nenhum lugar novo abre. A sede não fecha.", "lembrete ruim"); c.appendChild(desliga(btn("Pagar agora " + reais(Math.min(Math.ceil(x.divida), Math.floor(s().fundos))), function () { X.quitar(s()); H.mudou(); H.refaz(); H.pinta(); }, "am", "moeda"), s().fundos < 1)); }
      if (!a.comprada) { var v = X.precoSede(s()), falta = v - s().fundos; c.appendChild(H.cartao("porto", "Comprar a sede", "Sem aluguel para sempre.", { acao: desliga(btn(x.divida > 0 ? "Quite a dívida antes" : falta > 0 ? reais(v) + " (faltam " + reais(Math.ceil(falta)) + ")" : "Comprar por " + reais(v), function () { H.confirmar("Comprar a sede?", reais(v) + " saem do caixa do grupo.", "Comprar", function () { if (!X.comprarSede(s())) return; H.mudou(); H.destaque({ ic: "exclusiva", titulo: "A sede agora é do grupo!", txt: "Acabou o aluguel.", som: "melhoria", tipo: "festa" }); H.fechar(); }); }, "am", "moeda"), falta > 0 || x.divida > 0) })); }
      sec(c, "Por dia do jogo"); c.appendChild(el("ul", { class: "linhas" }, contas())); mini(c, [["contas", "partido"]]);
    });
  }
  function contas() {
    var x = s().c1, l = [li("Cotização", "+" + reais(H.previsto(t())))];
    if (X.aberto(s(), "mercado") && X.banca(s())) l.push(li("Banca", "+" + reais(X.banca(s()))));
    X.COOP.forEach(function (k) { if (x.coop[k] && X.trabalhando(s(), k)) { var q = Math.round(X.producao(s(), k) * (1 - X.parte(s()))); l.push(li(nome(k), x.coop[k].destino === "vender" ? "+" + reais(q * X.venda(s(), X.RECURSO[k])) : num(q) + " de " + X.RECURSO[k])); if (X.folhaDePagamento(s(), k)) l.push(li("Salários: " + nome(k).toLowerCase(), "−" + reais(X.folhaDePagamento(s(), k)))); } });
    if (s().panfletagem) l.push(li("Gráfica dos panfletos", "−" + reais(M.custoPanfletagem(s())))); if (x.cafe) l.push(li("Café da manhã", "−" + reais(X.custoCafe(s())))); if (!x.aluguel.comprada && X.aberto(s(), "partido")) l.push(li("Aluguel, dividido por dia", "−" + reais(K.sede.aluguel / K.sede.dias)));
    return l;
  }
  function pAcolher() {
    if (!X.podeAcolher(s(), t())) return painel("Conversa de acolhimento", "acolher", function (c) { nota(c, s().felicidade >= N.satisfacao.incomodado ? "O grupo está bem (" + Math.round(s().felicidade) + "% de felicidade). Este canto é para quando o cansaço bater." : "Vocês já conversaram hoje. Amanhã tem mais.", "grande"); });
    var i = 0, l = um(T().conversas.acolher), p = pessoa("partido", l.quem || 0);
    (function passo() {
      var q = l.passos[i++], fim = i === l.passos.length;
      H.fala(ator(p), p.nome + ", " + p.papel, q.fala, q.opcoes.map(function (o) { return [o, fim ? function () { var g = X.acolher(s(), t()); H.mudou(); H.fechar(); H.destaque({ ic: "mao", titulo: "Desabafar ajuda", txt: "Felicidade: +" + g + "%. Já dá para fazer pelo menos uma tarefa.", som: "gente", tipo: "festa" }); H.pinta(); } : passo, "op"]; }), { eu: false });
    })();
  }
  function pMesaSede() {
    painel("Mesa de reunião", "mesa_sede", function (c) {
      var x = s().c1, prox = X.proximo(s());
      nota(c, L().decide, "grande");
      if (x.racha) { var q = x.racha; c.appendChild(H.cartao("gente", "Parte do grupo saiu", num(q.gente) + " pessoas montaram outro grupo. Elas voltam com conversa e com a felicidade acima de " + N.satisfacao.incomodado + "%. Conversas boas: " + q.conversas + " de " + K.crise.conversas + ".", { acao: desliga(btn(t() < s().conversa_em ? "Volte " + H.quando(s().conversa_em) : "Ir conversar", GRUPO(pRacha), "", "gente"), t() < s().conversa_em) })); }
      if (X.aberto(s(), "partido")) { sec(c, "Da nossa linha"); c.appendChild(H.mel0("exclusiva", true)); }
      if (prox) { sec(c, "Próximo lugar"); c.appendChild(H.cartao(ICONE[prox], nome(prox), T().chamada[prox], { acao: btn("Ver o que falta", function () { fechado(prox); }, "", "mapa") })); }
      if (X.bloco(s()) >= K.sindicato.bloco) { sec(c, "Nos lugares de trabalho"); c.appendChild(H.cartao("gente", doPorto(), L().sindicato, { acao: btn("Ver como está", pSindicato, "cl", "gente") })); X.ORG.forEach(function (l) { if (X.aberto(s(), l)) c.appendChild(cartaoSind(l)); }); }
      if (X.temDefesa(s())) { sec(c, "Aqui na sede"); c.appendChild(H.cartao("gente", L().defesa[0], "Força de defesa: nível " + X.defesa(s()) + " de " + K.defesa.niveis.length + ".", { acao: btn("Ver o grupo", pDefesa, "cl", "gente") })); }
      mini(c, [["assembleia", "partido"]]);
      if (x.pref.vagaLei) c.appendChild(H.cartao("pauta", "Uma lei para escolher", "O mandato pode aprovar uma lei que fica.", { acao: btn("Escolher", pLeis, "", "pauta") }));
    });
  }
  function pRacha() {
    var l = T().conversas.racha, q = s().c1.racha, p = pessoa("partido", 1); if (!q) return H.fechar();
    H.dialogo({ ator: ator(p), id: "racha", rotulo: T().racha_nome, c: l[q.conversas % l.length], vale: function (a, b) { var r = M.conversar(s(), "racha", a, b, t()); if (r) r.volta = X.reconquistar(s(), r.resultado === "sim"); return r; },
      info: function (r) { return r.volta && r.volta.voltou ? ["b", "Eles voltaram!", gente(r.volta.voltou) + " de volta ao grupo."] : r.resultado === "sim" ? ["b", "A conversa andou", s().felicidade <= N.satisfacao.incomodado ? "Para voltarem, a felicidade precisa passar de 50%." : "Continue conversando."] : null; }, depois: H.fechar });
  }
  function gente(n) { return num(n) + (n === 1 ? " pessoa" : " pessoas"); }

  /* Parte da cidade no Quadro de organização */
  function quadro(c) {
    var x = s().c1; if (!x) return; sec(c, "A cidade");
    if (x.divida > 0) nota(c, "Dívida do aluguel: " + reais(Math.ceil(x.divida)) + ". Nenhum lugar novo abre até quitar.", "lembrete ruim");
    c.appendChild(el("div", { class: "cidade-q" }, K.ordem.concat(X.bloco(s()) >= K.sindicato.bloco ? "sindicato" : []).map(function (l) {
      var ab = l === "sindicato" || X.aberto(s(), l), vez = X.proximo(s()) === l, v = l === "sindicato" ? Math.round(x.sind) : X.pct(s(), l);
      return el("button", { type: "button", class: ab ? (v >= 100 ? "ok" : "") : vez ? "vez" : "fora", clique: function () { if (l === "sindicato") pSindicato(); else if (!ab) fechado(l); else if (X.ORG.indexOf(l) >= 0) pNucleo(l); else { H.fechar(); H.irPara(l); } } }, [el("span", { html: ic(ab ? ICONE[l] : "cadeado") }), el("b", { txt: l === "sindicato" ? doPorto() : nome(l) }), el("small", { txt: ab ? (l === "partido" ? "aberta" : v + "%") : vez ? "é o próximo" : "depois" })]);
    })));
    if (X.aberto(s(), "prefeitura")) c.appendChild(el("ul", { class: "linhas" }, [li("Próxima eleição", "em " + Math.max(0, x.pref.dia - M.dia(s(), t())) + " dias do jogo"), li("Aprovação do movimento", Math.round(x.pref.aprov) + "%")]));
    var e = x.est, tem = Object.keys(REC).filter(function (k) { return e[k] >= 1; }); if (tem.length) { sec(c, "Estoque"); c.appendChild(estoque(tem)); }
  }
  function cartaoT(y) { var x = textoT(y.k, null, y.l); return H.cartao(x[2] || "gente", x[0], (y.l === "sindicato" ? "Porto" : nome(y.l)) + ", " + num(y.n) + " militantes.", { acao: andamento(y) }); }
  function tarefas(c) { if (ligado()) s().c1.tar.forEach(function (y) { c.appendChild(cartaoT(y)); }); }
  function estoque(l) { var e = s().c1.est; return el("div", { class: "conta tres-c" }, l.map(function (k) { return el("span", {}, [el("small", { txt: REC[k][0] }), el("b", { txt: num(e[k]) })]); })); }

  /* ---- Padaria, mercado e farmácia ---- */
  function pCafe() {
    painel("Café da manhã", "cafe", function (c) {
      var x = s().c1, v = X.custoCafe(s()), f = x.coop.fazenda;
      c.appendChild(H.cartao("cafe", x.cafe ? "O café está servido" : "Sem café por enquanto", "Todo amanhecer, para " + num(s().militantes) + " pessoas: " + reais(v) + ". Felicidade: +" + H.dec(X.alegriaCafe(s())) + "." + (f && f.destino === "cafe" ? " Os alimentos da fazenda pagam uma parte." : ""), { acao: btn(x.cafe ? "Suspender o café" : "Servir todo dia", GRUPO(function () { x.cafe = x.cafe ? 0 : 1; H.mudou(); H.refaz(); H.pinta(); }), x.cafe ? "cl" : "am", "cafe") }));
      c.appendChild(melhoria("cafe"));
    });
  }
  function pUrna(l) {
    painel("Reclamações", "urna", function (c) {
      var n = X.naUrna(s(), l), r = X.recolhidas(s()), falta = X.podeT(s(), "mutirao", r[0] && r[0].l);
      c.appendChild(H.cartao("pauta", n ? "Há " + n + (n === 1 ? " reclamação" : " reclamações") + " na caixa" : "Caixa vazia", n ? s().c1.recl.filter(function (x) { return x.l === l && !x.pego; }).map(function (x) { return "“" + textoR(x) + "”"; }).join(" ") : "O pessoal do bairro escreve de vez em quando. Volte outro dia.", n ? { acao: btn("Recolher", aqui(function () { X.recolher(s(), l); H.mudou(); H.refaz(); H.pinta(); }), "", "pauta") } : null));
      if (r.length) resolver(c, r, falta);
    });
  }
  function textoR(x) { var l = T().reclamacoes[x.l]; return l[x.i % l.length]; }
  function resolver(c, r, falta) {
    sec(c, "Recolhidas: " + r.length); nota(c, "A próxima, de " + nome(r[0].l).toLowerCase() + ": “" + textoR(r[0]) + "”", "lembrete"); var d = K.tarefas.mutirao;
    c.appendChild(desliga(btn(falta ? { andamento: "Já há um mutirão nesse lugar", satisfacao: "O grupo está insatisfeito", ocupados: "Faltam militantes livres", fundos: "Faltam fundos" }[falta] : "Resolver em mutirão (" + d.ocupa + " militantes, " + reais(d.custo) + ")", GRUPO(function () { if (X.mutirao(s(), t())) { H.mudou(); H.aviso("O mutirão começou.", "gente"); H.refaz(); H.pinta(); } }), "am", falta ? null : "gente"), falta));
    if (X.aberto(s(), "prefeitura")) c.appendChild(desliga(btn(s().c1.prot.length >= 3 ? "A prefeitura já tem três sem resposta" : L().protocolo, GRUPO(function () { if (X.protocolar(s(), t())) { H.mudou(); H.aviso("Entregue. A resposta vem em " + K.pref.resposta + " dias do jogo.", "pauta"); H.refaz(); H.pinta(); } }), "cl", "pauta"), s().c1.prot.length >= 3));
  }
  function pBanca() {
    painel("Banca da cooperativa", "banca", function (c) {
      var v = X.banca(s()); c.appendChild(H.numero(v ? reais(v) + " por dia" : "Banca fechada", v ? "com doces e artesanato do grupo" : "Monte a banca para vender doces e artesanato")); c.appendChild(melhoria("banca"));
    });
  }
  function pCompra() {
    painel("Compras e vendas", "compra", function (c) {
      var e = s().c1.est; sec(c, "Vender"); if (["alimentos", "madeira", "metal"].every(function (k) { return e[k] < 1; })) nota(c, "Nada para vender ainda. O que as cooperativas guardarem no estoque aparece aqui.");
      ["alimentos", "madeira", "metal"].forEach(function (k) {
        var n = Math.floor(e[k]), v = X.venda(s(), k); if (!n) return;
        c.appendChild(H.cartao(REC[k][1], REC[k][0] + ": " + num(n), "Cada um sai por R$ " + H.dec(v) + ".", { acao: el("div", { class: "dois larga-toda" }, [50, 1e9].map(function (q) { var m = Math.min(q, n); return desliga(btn(q > 50 ? "Tudo: " + reais(n * v) : m + ": " + reais(m * v), aqui(function () { var g = X.vender(s(), k, q); if (g) { H.mudou(); H.som("moeda"); H.aviso("Vendido: +" + reais(g), "moeda"); H.refaz(); H.pinta(); } }), "cl"), !n); })) }));
      });
      sec(c, "Comprar"); nota(c, "Insumos são sementes, ferramentas e combustível: sem eles, a cooperativa produz só a metade.");
      ["insumos", "madeira", "metal", "alimentos"].forEach(function (k) {
        var v = X.compra(s(), k); c.appendChild(H.cartao(REC[k][1], REC[k][0] + ": " + num(e[k]), "Cada um custa R$ " + H.dec(v) + ".", { acao: el("div", { class: "dois larga-toda" }, [20, 100].map(function (q) { var g = Math.ceil(q * v); return desliga(btn(q + " por " + reais(g), aqui(function () { if (X.comprarItem(s(), k, q)) { H.mudou(); H.som("moeda"); H.refaz(); H.pinta(); } }), "cl"), s().fundos < g); })) }));
      });
      c.appendChild(btn(s().c1.auto ? "Parar de comprar insumos sozinho" : "Comprar insumos sozinho, todo dia", function () { s().c1.auto = s().c1.auto ? 0 : 1; H.mudou(); H.refaz(); }, "cl", "relogio"));
    });
  }
  function pFarmacia(k) {
    painel(textoT(k)[0], k, function (c) {
      var o = X.org(s(), "farmacia"); c.appendChild(tarefa(k, "farmacia"));
      nota(c, X.aliado(s(), "farmacia") ? "Quem é dono da farmácia está com o grupo: a ação sai de graça." : "Por enquanto, o movimento paga tudo pelo caixa. Se quem é dono for convencido, sai de graça.", "lembrete");
      if (k === "posto") c.appendChild(H.numero(num(s().c1.est.remedios), "remédios guardados para as greves"));
    });
  }

  /* ---- Cooperativas ---- */
  function pGenteCoop(l) {
    painel("Quem faz o quê", "coop_tarefas", function (c) {
      var k = s().c1.coop[l], n = X.trabalhando(s(), l), v = X.vagas(s(), l), eq = X.equilibrio(k.gente), nomes = T().coop[l];
      c.appendChild(H.numero(n + " de " + v + " vagas", num(M.disponiveis(s())) + " militantes livres")); if (M.satisfacao(s()) === "insatisfeito") nota(c, "O grupo está insatisfeito e não assume trabalho novo.", "lembrete ruim");
      nomes.forEach(function (q, i) {
        function mexe(d) { return GRUPO(function () { if (X.distribuir(s(), l, i, d)) { H.mudou(); H.refaz(); H.pinta(); } }); }
        c.appendChild(el("div", { class: "turno-c" }, [el("b", { txt: q }), el("button", { type: "button", "aria-label": "Tirar 5 de " + q, txt: "−5", clique: mexe(-5) }), el("button", { type: "button", "aria-label": "Tirar 1 de " + q, txt: "−", clique: mexe(-1) }), el("strong", { txt: k.gente[i] }), el("button", { type: "button", "aria-label": "Pôr 1 em " + q, txt: "+", clique: mexe(1) }), el("button", { type: "button", "aria-label": "Pôr 5 em " + q, txt: "+5", clique: mexe(5) })]));
      });
      c.appendChild(btn("Dividir por igual", GRUPO(function () { var alvo = Math.floor(Math.min(v, n + M.disponiveis(s())) / 3); [0, 1, 2].forEach(function (i) { if (k.gente[i] > alvo) X.distribuir(s(), l, i, alvo - k.gente[i]); }); [0, 1, 2].forEach(function (i) { if (k.gente[i] < alvo) X.distribuir(s(), l, i, alvo - k.gente[i]); }); H.mudou(); H.refaz(); H.pinta(); }), "cl", "gente"));
      nota(c, n ? (eq > 0.95 ? "Trabalho equilibrado: rende o máximo." : "Alguém está sobrecarregado: a cooperativa rende " + Math.round(eq * 100) + "%. As três tarefas dependem uma da outra.") : "Ninguém trabalhando ainda.", "lembrete");
      if (n) c.appendChild(H.numero(num(X.producao(s(), l)) + " de " + X.RECURSO[l] + " por dia", "Usa " + X.precisaInsumos(s(), l) + " insumos por dia. No estoque: " + num(s().c1.est.insumos)));
      mini(c, [[l === "fazenda" ? "visitas" : "inspecao", l]]);
    });
  }
  function pAssembleiaCoop(l) {
    painel("Assembleia da cooperativa", "coop_assembleia", function (c) {
      var k = s().c1.coop[l]; nota(c, L().coop, "grande");
      if (s().modelo === "zapatista") nota(c, "Aqui não há salário: " + Math.round(K.coop.parte_zapatista * 100) + "% da produção fica com quem trabalha. A assembleia decide quanto cada família recebe.", "lembrete");
      else sec(c, s().modelo === "anarquista" ? "Quanto cada cooperado retira" : "Salário de quem trabalha aqui");
      c.appendChild(el("div", { class: "grade c3 escolhe" }, K.coop.salarios.map(function (q, i) { return el("button", { type: "button", "aria-pressed": String(k.salario === i), clique: GRUPO(function () { k.salario = i; H.mudou(); H.refaz(); }) }, [el("b", { txt: q.nome[0].toUpperCase() + q.nome.slice(1) }), el("small", { txt: (s().modelo === "zapatista" ? "" : reais(q.paga) + " por pessoa. ") + "Rende " + Math.round(q.rende * 100) + "%, felicidade " + (q.alegria > 0 ? "+" : "") + q.alegria + " por dia" })]); })));
      if (X.folhaDePagamento(s(), l)) c.appendChild(H.numero(reais(X.folhaDePagamento(s(), l)) + " por dia", "para " + X.trabalhando(s(), l) + " pessoas"));
      destino(c, l);
    });
  }
  function destino(c, l) {
    var k = s().c1.coop[l], R = { vender: ["Vender", "Vira dinheiro no caixa"], cafe: ["Café", "Paga o café da manhã"], cestas: ["Cesta de greve", K.alimentos_por_cesta + " alimentos fazem uma cesta"], estoque: ["Estoque", l === "fazenda" ? "Guarda para depois" : "Guarda para as obras"] };
    sec(c, "Para onde vai o que se produz"); c.appendChild(el("div", { class: "grade c2 escolhe" }, X.destinos(l).map(function (d) { return el("button", { type: "button", "aria-pressed": String(k.destino === d), clique: GRUPO(function () { k.destino = d; H.mudou(); H.refaz(); }) }, [el("b", { txt: R[d][0] }), el("small", { txt: R[d][1] })]); })));
  }
  function pEstoque(l) {
    painel(l === "fazenda" ? "Colheita e estoque" : "Estoque", "coop_estoque", function (c) {
      var e = s().c1.est; c.appendChild(estoque(l === "fazenda" ? ["alimentos", "cestas", "insumos"] : [X.RECURSO[l], "insumos"]));
      if (l === "fazenda") { var n = Math.floor(e.alimentos / K.alimentos_por_cesta); c.appendChild(H.cartao("rifa", "Montar cestas de greve", K.alimentos_por_cesta + " alimentos por cesta. Elas fazem a greve durar.", { acao: desliga(btn(n ? "Montar " + num(n) + (n === 1 ? " cesta" : " cestas") : "Faltam alimentos", GRUPO(function () { X.cesta(s(), n); H.mudou(); H.refaz(); }), "cl", "rifa"), !n) })); }
      destino(c, l);
    });
  }
  function pMelhoria(titulo, k, chave) { painel(titulo, chave || k, function (c) { c.appendChild(melhoria(k)); }); }

  /* ---- Escola e universidade ---- */
  function pFormacao() {
    painel("Formação", "formacao_escola", function (c) {
      var x = s().c1, v = X.vagasForm(s());
      if (!v) nota(c, "Ainda não há turma. Monte a primeira em “Turmas”.", "lembrete");
      else {
        function vai(n) { return GRUPO(function () { X.enviar(s(), n); H.mudou(); H.refaz(); H.pinta(); }); }
        c.appendChild(H.numero(H.dec(X.porHora(s())) + " de Consciência por hora", x.form + " de " + v + " vagas ocupadas. Rende até com o jogo fechado"));
        c.appendChild(el("div", { class: "dois" }, [desliga(btn("Ocupar todas", vai(v), "am", "gente"), x.form >= v || !M.disponiveis(s())), desliga(btn("Chamar de volta", vai(0), "cl"), !x.form)]));
      }
      sec(c, "Ensino fundamental e médio"); c.appendChild(H.numero(num(x.formados) + " pessoas formadas", "Tarefas " + Math.round(Math.min(K.formados.maximo, Math.floor(x.formados / K.formados.cada) * K.formados.mais_rapido) * 100) + "% mais rápidas"));
      c.appendChild(tarefa("fundamental", "escola")); c.appendChild(tarefa("medio", "escola"));
    });
  }
  function pMovimento(k) {
    var uni = k === "universitario", v = s().c1.mov[k];
    painel(uni ? "Movimento universitário" : "Movimento secundarista", uni ? "movimento" : "gremio", function (c) {
      v = s().c1.mov[k]; c.appendChild(H.numero(v >= 100 ? "Fundado!" : Math.round(v) + "%", v >= 100 ? T().vantagens[k] : "do caminho até a fundação")); c.appendChild(medidor(v));
      if (v < 100) c.appendChild(uni ? tarefa("movimento", "universidade", X.up(s(), "movuni") ? "" : "Monte o primeiro nível, abaixo") : tarefa("gremio", "escola"));
      if (uni) c.appendChild(melhoria("movuni")); else mini(c, [["pauta", "escola"]]);
    });
  }
  function pTarefa(k, l, chave) { painel(textoT(k)[0], chave || k, function (c) { c.appendChild(tarefa(k, l)); }); }

  /* ---- Prefeitura ---- */
  function pEleicao() {
    painel(X.disputa(s()) ? "Eleição" : "O dia da eleição", "eleicao", function (c) {
      var p = s().c1.pref, d = Math.max(0, p.dia - M.dia(s(), t())); nota(c, L().prefeitura, "grande");
      c.appendChild(H.numero("Faltam " + d + (d === 1 ? " dia" : " dias"), "do jogo para a próxima eleição"));
      if (X.disputa(s())) {
        var q = X.chance(s()); c.appendChild(H.numero(q + " de " + K.pref.vence, p.venceu ? "Vitórias: " + p.venceu : q >= K.pref.vence ? "Força suficiente para vencer" : "Força da candidatura: ainda não vence", q >= K.pref.vence ? "" : "ruim"));
        c.appendChild(el("ul", { class: "linhas" }, [li("Aprovação do movimento", Math.round(p.aprov) + "%"), li("Força da campanha", String(p.campanha)), li("Lugares organizados", String(X.feitos(s()))), li("Nível de Consciência", String(M.nivel(s())))])); c.appendChild(tarefa("comicio", "prefeitura"));
        nota(c, "Perder não tira nada do grupo.", "lembrete"); if (p.leis.length || p.vagaLei) c.appendChild(btn("Ver as leis", pLeis, "cl", "pauta"));
      } else { c.appendChild(H.numero(Math.round(p.forca) + "%", "de força fora da eleição")); c.appendChild(medidor(p.forca)); if (p.forca < 100) c.appendChild(tarefa("fora", "prefeitura")); }
    });
  }
  function pProtocolo() {
    painel(s().modelo === "zapatista" ? "Denúncias" : "Levar reclamações", "protocolo", function (c) {
      var p = s().c1, r = X.recolhidas(s()); c.appendChild(H.numero(Math.round(p.pref.aprov) + "% de aprovação", "Resolver aumenta; promessa sem resultado baixa"));
      if (p.prot.length) { sec(c, "Esperando resposta"); c.appendChild(el("ul", { class: "linhas" }, p.prot.map(function (x) { return li(textoR(x), "em " + Math.max(1, x.dia - M.dia(s(), t())) + " d"); }))); }
      if (r.length) resolver(c, r, X.podeT(s(), "mutirao", r[0].l)); else nota(c, "Nenhuma reclamação recolhida. Passe nas caixas da padaria, do mercado e da farmácia.", "lembrete");
    });
  }
  function pTribuna() { painel("Tribuna", "tribuna", function (c) { nota(c, L().tribuna, "grande"); c.appendChild(tarefa(X.disputa(s()) ? "comicio" : "fora", "prefeitura", X.disputa(s()) || s().c1.pref.forca < 100 ? "" : "Já está feito")); mini(c, [["audiencia", "prefeitura"]]); }); }
  function pLeis() {
    painel("Leis do mandato", "leis", function (c) {
      var p = s().c1.pref; c.appendChild(H.numero(p.vagaLei ? "Dá para aprovar " + p.vagaLei : "Nenhuma vaga agora", "Cada eleição vencida permite uma lei"));
      Object.keys(T().leis).forEach(function (k) { var x = T().leis[k], ja = p.leis.indexOf(k) >= 0; c.appendChild(H.cartao(ja ? "certo" : "pauta", x[0], x[1], ja ? null : { acao: desliga(btn("Aprovar", function () { if (X.criarLei(s(), k)) { H.mudou(); H.destaque({ ic: "pauta", titulo: "Lei aprovada: " + x[0], txt: x[1], som: "melhoria", tipo: "festa" }); H.refaz(); } }, "", "certo"), !p.vagaLei) })); });
    });
  }

  /* ---- Porto: o sindicato ---- */
  function pSindicato() {
    painel(doPorto(), "sindicato", function (c) {
      var v = Math.round(s().c1.sind), p = pelego(), ok = v >= 100;
      c.appendChild(H.numero(v + "%", ok ? L().sindicato_ok : "dos portuários com o grupo")); c.appendChild(medidor(v)); nota(c, L().sindicato, "grande");
      if (ok) return nota(c, T().vantagens.sindicato, "lembrete");
      var cedo = t() < s().conversa_em; c.appendChild(el("div", { class: "pessoa" }, [el("span", { class: "rosto", html: H.boneco(p.conf, { busto: true }) }), el("div", {}, [el("h3", { txt: p.nome }), el("p", { txt: p.papel })])]));
      c.appendChild(desliga(btn(cedo ? "O pessoal volta " + H.quando(s().conversa_em) : "Enfrentar na conversa", GRUPO(function () {
        var l = T().conversas.sindicato, n = s().vistas.c_sind || 0;
        H.dialogo({ ator: ator(p), id: "pelego", rotulo: p.nome + ", " + p.papel, c: l[n % l.length], vale: function (a, b) { s().vistas.c_sind = n + 1; return X.conversar(s(), "sindicato", 0, a, b, t()); }, info: function (r) { return r.resultado === "sim" ? ["b", "Quem estava ouvindo gostou!", "Mais " + r.mais + "% dos portuários com o grupo."] : r.resultado === "quase" ? ["d", "Ninguém saiu convencido", "Na próxima, você começa em vantagem."] : ["r", "Ele levou a melhor desta vez", "Os colegas voltam a ouvir " + H.quando(s().conversa_em) + "."]; }, depois: function () { H.fechar(); conferir(); } });
      }), "am", "gente"), cedo)); c.appendChild(tarefa("chapa", "sindicato"));
    });
  }

  /* ---- Grupo de defesa: cuida do pessoal, nunca vai para o confronto ---- */
  function pDefesa() {
    painel(L().defesa[0], "defesa", function (c) {
      var n = X.defesa(s()), m = K.defesa.niveis.length;
      c.appendChild(H.numero(n + " de " + m, "Força de defesa")); c.appendChild(medidor(n / m * 100, "Nível " + n)); nota(c, L().defesa[1], "grande");
      if (n < m) c.appendChild(tarefa("defesa", "partido")); nota(c, T().defesa[n < m ? "nota" : "completo"], "lembrete");
      if (n) { sec(c, "O que o grupo já faz"); T().defesa.niveis.slice(0, n).forEach(function (x) { c.appendChild(H.cartao("certo", x[0], x[1])); }); }
    });
  }

  /* ---- Escritórios: negociar, greve e greve geral ---- */
  function lugaresDeGreve() { return ["porto"].concat(X.ORG); }
  function nomeG(l) { return l === "porto" ? "Porto" : l === "geral" ? (voto() ? "Campanha da maioria" : "Greve geral") : nome(l); }
  function voto() { return X.peloVoto(s()); }                       /* esta linha chega lá pela eleição, sem greve geral */
  function pNegociar() {
    painel("Negociar", "negociar", function (c) {
      nota(c, T().negociar, "lembrete");
      lugaresDeGreve().forEach(function (l) {
        var n = s().c1.neg[l], d = M.dia(s(), t()), espera = n && d < n.dia, f = X.forca(s(), l); if (s().c1.vitorias[l]) return c.appendChild(H.cartao("certo", nomeG(l), "Conquista garantida em greve."));
        c.appendChild(H.cartao("pauta", nomeG(l), "Força do grupo: " + f + "%." + (n ? " " + um([T().neg[n.r][n.vezes % T().neg[n.r].length]]) + (n.ganho && n.r === "pouco" ? " Veio um abono de " + reais(n.ganho) + "." : "") : ""), { acao: desliga(btn(espera ? "Nova reunião em " + (n.dia - d) + " d" : "Pedir reunião", GRUPO(function () { X.negociar(s(), l, t()); H.mudou(); H.refaz(); H.pinta(); }), "cl", espera ? null : "pauta"), espera) }));
      });
    });
  }
  function diaG(g) { return g.dia ? "dia " + g.dia + " de " + g.total : "começou hoje"; }
  function emGreve(c) { var g = s().c1.greve; if (!g) return false;
    c.appendChild(H.numero(g.dia ? "Dia " + g.dia + " de " + g.total : "Primeiro dia", "Em greve: " + nomeG(g.l))); c.appendChild(medidor(g.dia / g.total * 100)); c.appendChild(el("ul", { class: "linhas" }, [li("Gasta por dia", reais(X.custoGreve(s(), g.l))), li("No fundo de greve", reais(s().c1.fundo)), li("Cestas guardadas", num(s().c1.est.cestas)), li("Remédios guardados", num(s().c1.est.remedios))])); return true; }
  function pGreve() {
    painel("Greves", "greve", function (c) {
      if (emGreve(c)) return nota(c, "Cada amanhecer conta um dia. Se o fundo acabar, o pessoal volta ao trabalho e tenta de novo depois, sem perder o que já tinha.", "lembrete");
      lugaresDeGreve().forEach(function (l) {
        var p = X.podeGreve(s(), l), v = X.custoGreve(s(), l), R = { feita: "Já conquistou", sindicato: S_().botao, organizar: "Organizado: " + X.pct(s(), l) + "% (pede 100%)", satisfacao: "O grupo está insatisfeito", fundo: "Fundo mínimo: " + reais(v * K.greve.dias * 0.5), andamento: "Já há uma greve", escritorios: "Fechado" };
        c.appendChild(H.cartao(p === "feita" ? "certo" : "pauta", nomeG(l), p === "feita" ? T().conquista[l] : K.greve.dias + " dias do jogo, " + reais(v) + " por dia do fundo. Cestas e remédios baixam a conta.", p === "feita" ? null : p === "sindicato" ? { acao: btn(R.sindicato, function () { if (l === "porto") pSindicato(); else pSindicatoDe(l); }, "cl", "gente") } : { acao: desliga(btn(p ? R[p] : "Levar à assembleia", GRUPO(function () { H.confirmar("Entrar em greve?", L().greve, "Entrar em greve", function () { if (X.parar(s(), l, t())) { H.mudou(); H.destaque({ ic: "pauta", titulo: nomeG(l) + " parou!", txt: "A greve foi aprovada em assembleia.", som: "gente", tipo: "festa" }); H.refaz(); H.pinta(); } }); }), "am", p ? null : "certo"), p) }));
      });
    });
  }
  function pCofre() {
    painel("Fundo de greve", "cofre", function (c) {
      c.appendChild(H.numero(reais(s().c1.fundo), "guardados para as greves")); c.appendChild(H.numero(reais(s().fundos), "no caixa do grupo"));
      c.appendChild(el("div", { class: "grade c3 escolhe" }, [0.1, 0.5, 1].map(function (q) { var v = Math.floor(s().fundos * q); return desliga(el("button", { type: "button", clique: GRUPO(function () { function vai() { X.guardar(s(), v); H.mudou(); H.som("moeda"); H.refaz(); H.pinta(); } if (q === 1) H.confirmar("Guardar tudo?", "O caixa do grupo fica vazio, e o que entra no fundo não volta.", "Guardar " + reais(v), vai); else vai(); }) }, [el("b", { txt: q === 1 ? "Tudo" : q * 100 + "%" }), el("small", { txt: reais(v) })]), v < 1); })));
      nota(c, "O que entra no fundo fica no fundo: não volta para o caixa.", "lembrete");
    });
  }
  function pGeral() {
    var V = voto() && L().geral; painel(V ? V.titulo : "Greve geral", V ? null : "geral", function (c) {
      var g = X.geral(s()), R = { livro: "Blocos do livro", consciencia: "Nível de Consciência", lugares: "Lugares organizados", sindicato: doPorto(), sindicatos: s().modelo === "zapatista" ? "Lugares com assembleia própria" : "Lugares com sindicato", secundarista: "Movimento secundarista", universitario: "Movimento universitário", sede: "Tamanho da sede", militantes: "Militantes", fundo: "Fundo de greve", cestas: "Cestas de alimentos", remedios: "Remédios", defesa: "Força de defesa", acordos: "Greves vencidas nos lugares", equipes: "Cooperativas com equipe completa", alimentos: "Alimentos no estoque", madeira: "Madeira no estoque", metal: "Metal no estoque" };
      nota(c, V ? V.pede : "A cidade inteira parada ao mesmo tempo. Antes de começar, é preciso juntar tudo isto:", "grande");
      c.appendChild(el("ul", { class: "linhas" }, g.itens.map(function (i) { var ok = i.tem >= i.pede, v = i.k === "fundo" ? reais : num, p = /^(sindicato|secundarista|universitario)$/.test(i.k) ? "%" : ""; return li(R[i.k], ok ? "✓ " + v(i.pede) + p : v(i.tem) + p + " de " + v(i.pede) + p, ok ? "ok" : ""); })));
      if (g.falta.length) nota(c, "Falta organizar: " + g.falta.map(function (l) { return nome(l); }).join(", ") + ".", "lembrete");
      if (!V && X.defesa(s()) < K.defesa.niveis.length) { nota(c, T().defesa.porque, "lembrete"); c.appendChild(X.temDefesa(s()) ? btn("Ver: " + L().defesa[0], pDefesa, "cl", "gente") : btn("Primeiro: " + doPorto().toLowerCase(), pSindicato, "cl", "gente")); }
      if (!X.aberto(s(), "escritorios")) nota(c, "A etapa final só começa com os escritórios desbloqueados.", "lembrete"); else c.appendChild(btn("Ir até o fundo de greve", ir("escritorios", pCofre), "cl", "moeda"));
      if (V) return c.appendChild(desliga(btn(s().c1.fim ? "A cidade já venceu" : g.pronta ? V.botao : "Ainda não está tudo pronto", GRUPO(function () { H.confirmar(V.titulo, V.confirma, V.botao, etapa); }), "am", g.pronta ? "pauta" : "cadeado"), !g.pronta));
      c.appendChild(desliga(btn(s().c1.fim ? "A cidade já venceu" : g.pronta ? "Convocar a greve geral" : "Ainda não está tudo pronto", GRUPO(function () { H.salomao("greve_geral", function () { pGeral(); H.confirmar("Parar a cidade?", L().greve, "Greve geral!", etapa); }, "Vamos"); }), "am", g.pronta ? "certo" : "cadeado"), !g.pronta));
    });
  }

  /* Juntou tudo: a cidade para (ou vota) e o capítulo termina, sem espera. */
  function etapa() { if (!X.parar(s(), "geral", t())) return; vencer(); }
  function vencer() { X.terminar(s(), t()); H.mudou(); passagem(final); }
  /* Passagem provisória dos sete dias: a animação de verdade será feita junto com o gerente. */
  function passagem(depois) {
    var calmo = !!s().calmo, fim = false, jogo = document.getElementById("jogo"), n = el("b", { txt: "Dia 1" }), cx = el("section", { class: "passagem", role: "dialog", "aria-modal": "true", "aria-label": "A passagem dos sete dias" }, [el("div", { class: "dias" }, [n, el("p", { txt: voto() ? L().geral.durante : T().sete_dias }), btn("Continuar", vai, "cl")])]);
    function vai() { if (fim) return; fim = true; jogo.classList.remove("passando"); depois(); }
    H.irPara("mapa"); H.tela(cx); jogo.classList.add("passando"); H.som("melhoria"); var d = 1;
    (function dia() { n.textContent = "Dia " + d; setTimeout(function () { if (fim || !cx.isConnected) return; if (d++ < 7) dia(); else vai(); }, calmo ? 700 : 1300); })();
  }

  /* ---- Sede: o que veio do porto ---- */
  function pNucleoSede() { painel("Núcleo de formação", "nucleo", function (c) { H.trilha(c); sec(c, "Melhorias"); c.appendChild(H.mel0("estudo", true)); c.appendChild(melhoria("nucleo")); c.appendChild(melhoria("reuniao")); }); }
  function pObra() { painel("Obra da sede", "tamanho", function (c) { c.appendChild(H.numero(num(s().militantes) + " de " + num(M.lugares(s())), "militantes que cabem no grupo")); c.appendChild(H.mel0("canto", true)); c.appendChild(melhoria("tamanho")); }); }
  /* No porto, depois da sede: o trabalho do grupo mudou de endereço */
  function portoVazio(id) {
    if ((id === "quadro" || id === "mesa") && X.bloco(s()) >= K.sindicato.bloco) return pSindicato();
    painel(T().mudou[0], null, function (c) { nota(c, T().mudou[1], "grande"); c.appendChild(btn("Ir para a sede", function () { H.irPara("partido"); }, "am", "exclusiva")); });
  }
  function aderbal() {
    if (X.bloco(s()) >= K.sindicato.bloco && s().c1.sind < 100) return pSindicato();
    var p = pelego(); H.fala(ator(p), p.nome + ", " + p.papel, s().c1 && s().c1.sind >= 100 ? T().aderbal_fim : T().aderbal_cedo, [["Até já", H.fechar]]);
  }

  /* ---- Toques dentro dos lugares ---- */
  function tocar(id) {
    var l = H.lugar();
    if (l === "partido") return ({ quadro: H.quadro, mesa: pMesaSede, contas: pContas, nucleo: pNucleoSede, acolher: pAcolher, obra: pObra, mural: H.mural, cozinha: H.cozinha, geral: pGeral, bandeira: H.bandeira })[id]();
    if (id === "urna") return pUrna(l);
    if (X.COOP.indexOf(l) >= 0) return ({ plantio: function () { pMelhoria("Plantio", "plantio"); }, serraria: function () { pMelhoria("Serraria", "serraria"); }, oficina: function () { pMelhoria("Oficina", "oficina"); }, galpao: function () { pEstoque(l); }, estoque: function () { pEstoque(l); }, tarefas: function () { pGenteCoop(l); }, assembleia: function () { pAssembleiaCoop(l); } })[id]();
    ({ padaria: { cafe: pCafe }, mercado: { banca: pBanca, compra: pCompra }, farmacia: { campanha: function () { pFarmacia("campanha"); }, posto: function () { pFarmacia("posto"); } },
      escola: { turmas: function () { pMelhoria("Turmas", "turmas"); }, formacao: pFormacao, gremio: function () { pMovimento("secundarista"); }, social: function () { pTarefa("social", "escola"); }, estudo: function () { pTarefa("vestibular", "escola"); } },
      universidade: { formacao: function () { pTarefa("avancada", "universidade"); }, movimento: function () { pMovimento("universitario"); }, social: function () { pTarefa("social", "universidade"); } },
      prefeitura: { eleicao: pEleicao, protocolo: pProtocolo, tribuna: pTribuna }, escritorios: { negociar: pNegociar, greve: pGreve, cofre: pCofre } }[l][id])();
  }
  function podeMel(k) { return !X.melhoria(s(), k).falta && !H.noite(); }
  /* sinal "!" nos objetos (lugar aberto) e nos prédios (mapa) */
  function alerta(id, l) {
    var x = s().c1; l = l || H.lugar(); if (!x) return false; if (H.noite()) return l === "partido" && id === "nucleo" && H.base("mesa");
    if (l === "mapa") { var c = cenaDe(id); if (id === "casa-do-campo" || K.ordem.indexOf(c) < 0) return false; if (!X.aberto(s(), c)) return X.condicoes(s(), c).pronto; return (X.ORG.indexOf(c) >= 0 && X.pct(s(), c) < 100 && t() >= s().conversa_em) || (c !== "partido" && ((H.peca(c) || {}).lugares || []).some(function (o) { return alerta(o.id, c); })) || (c === "partido" && ["nucleo", "obra", "acolher", "mesa", "mural", "cozinha", "geral"].some(function (k) { return alerta(k, c); })); }
    if (l === "partido") return id === "nucleo" ? podeMel("nucleo") || podeMel("reuniao") || H.base("mesa") : id === "mural" || id === "cozinha" ? H.base(id) : id === "geral" ? X.geral(s()).pronta : id === "obra" ? podeMel("tamanho") || H.base("vestiario") : id === "acolher" ? s().felicidade < N.satisfacao.insatisfeito && X.podeAcolher(s(), t()) : id === "mesa" ? !!x.racha || !!x.pref.vagaLei || H.base("armazem") || !X.podeT(s(), "defesa", "partido") : id === "contas" ? x.divida > 0 : false;
    if (id === "urna") return X.naUrna(s(), l) > 0;
    if (id === "tarefas") return X.trabalhando(s(), l) < X.vagas(s(), l) && M.disponiveis(s()) >= 5 && M.satisfacao(s()) !== "insatisfeito";
    var mel = { cafe: "cafe", banca: "banca", plantio: "plantio", serraria: "serraria", oficina: "oficina", turmas: "turmas", movimento: "movuni" }[id]; if (mel && podeMel(mel)) return true;
    if (id === "cafe") return !x.cafe && s().felicidade < 60 && s().fundos > X.custoCafe(s()) * 3;
    if (id === "formacao" && l === "escola") return X.vagasForm(s()) > x.form && M.disponiveis(s()) >= 6;
    if (id === "gremio") return x.mov.secundarista < 100 && !X.podeT(s(), "gremio", "escola");
    if (id === "movimento") return x.mov.universitario < 100 && X.up(s(), "movuni") > 0 && !X.podeT(s(), "movimento", "universidade");
    if (id === "protocolo") return X.recolhidas(s()).length > 0 && x.prot.length < 3;
    return false;
  }
  function alertaPorto() { return ligado() && X.bloco(s()) >= K.sindicato.bloco && s().c1.sind < 100 && !H.noite() && t() >= s().conversa_em; }

  /* ---- Lugar fechado: o que falta para abrir ---- */
  /* a cidade já funcionava antes do grupo: só as cooperativas "abrem"; os outros lugares se "desbloqueiam" */
  function coop(l) { return X.COOP.indexOf(l) >= 0; }
  function fechado(id) {
    var l = cenaDe(id), prox = X.proximo(s());
    if (K.ordem.indexOf(l) < 0) return;
    if (l !== prox) { var ant = K.ordem[K.ordem.indexOf(l) - 1]; return H.aviso(nome(l) + ": " + (coop(l) ? "abre" : "desbloqueia") + " depois de " + nome(ant) + ".", "cadeado"); }
    painel(l === "partido" ? "Um prédio vazio" : nome(l), null, function (c) {
      var x = X.condicoes(s(), l), R = { bloco: "Estudo: chegar ao bloco", militantes: "Militantes", fundos: C_(l), divida: "Quitar a dívida do aluguel" }; nota(c, troca(T().chamada[l]), "grande");
      c.appendChild(el("ul", { class: "linhas" }, x.itens.map(function (i) { var ok = i.tem >= i.pede, v = i.k === "fundos" || i.k === "divida" ? reais : num; return li(i.k === "melhoria" ? (N.melhorias[i.q] || K.melhorias[i.q]).nome + " no máximo" : R[i.k], ok ? "✓" + (i.k === "divida" ? "" : " " + v(i.pede)) : v(i.tem) + " de " + v(i.pede), ok ? "ok" : ""); })));
      var f = H.noite(); c.appendChild(desliga(btn(!x.pronto ? "Ainda falta" : f ? "Só de dia" : x.custo ? (l === "partido" ? "Alugar por " : coop(l) ? "Abrir por " : "Desbloquear por ") + reais(x.custo) : "Desbloquear", GRUPO(function () { abrir(l); }), "am", x.pronto && !f ? "certo" : "cadeado"), !x.pronto || f));
      var m = X.condicoes(s(), l).itens.filter(function (i) { return i.k === "melhoria"; })[0]; if (m.tem < m.pede) c.appendChild(btn("Ir até a melhoria", function () { irMelhoria(m.q); }, "cl", "sobe"));
    });
  }
  function C_(l) { return l === "partido" ? "Primeiro aluguel" : "Preço"; }
  var ONDE = { tamanho: "partido", nucleo: "partido", reuniao: "partido", cafe: "padaria", banca: "mercado", plantio: "fazenda", turmas: "escola", serraria: "madeireira", oficina: "metalurgica", movuni: "universidade" };
  function irMelhoria(k) { if (N.melhorias[k]) return H.melhorias(k); if (k === "reuniao" || k === "nucleo") return ir("partido", pNucleoSede)(); if (k === "tamanho") return ir("partido", pObra)(); if (H.lugar() !== ONDE[k]) H.irPara(ONDE[k]); if (k === "movuni") pMovimento("universitario"); else if (k === "cafe") pCafe(); else if (k === "banca") pBanca(); else pMelhoria(K.melhorias[k].nome, k); }
  function abrir(l) {
    if (!X.abrir(s(), l, t())) return; H.mudou(); H.momento(); H.fechar();
    H.destaque({ ic: ICONE[l], titulo: l === "partido" ? "O grupo tem uma sede!" : nome(l) + (coop(l) ? " aberta!" : l === "mercado" ? " desbloqueado!" : l === "escritorios" ? " desbloqueados!" : " desbloqueada!"), txt: "Entre para conhecer.", som: "melhoria", tipo: "festa" });
    H.irPara(l);
  }

  /* ---- Começo do capítulo, próximo passo, avisos ---- */
  function comecar() { if (!X.comecar(s(), t())) return; H.mudou(); H.irPara("mapa"); H.salomao("capitulo1", function () { H.passeio([['[data-lug="partido"]', T().aponta_sede]], H.fechar); }, "Me mostra"); }
  function convencer(l) {
    var o = X.org(s(), l), i = T().gente[l].findIndex(function (_, k) { return !o.gente[k]; });
    if (X.podeDono(s(), l) && t() >= s().conversa_em) return { t: "Converse com " + T().donos[l][0], sub: nome(l) + ": quem é dono", ic: "gente", f: function () { H.irPara(l); conversa(l, "dono"); } };
    if (i >= 0) return { t: t() >= s().conversa_em ? "Converse com " + T().gente[l][i][0] : "Organize: " + nome(l), sub: nome(l) + ": " + X.pct(s(), l) + "% organizado", ic: "gente", f: function () { if (H.lugar() !== l) H.irPara(l); else if (t() >= s().conversa_em) conversa(l, i); else pNucleo(l); } };
    return { t: "Faça uma reunião do núcleo", sub: nome(l) + ": " + X.pct(s(), l) + "% organizado", ic: "gente", f: function () { if (H.lugar() !== l) H.irPara(l); pNucleo(l); } };
  }
  function faltaGente() { var l = X.proximo(s()); return !!l && X.condicoes(s(), l).itens.some(function (i) { return i.k === "militantes" && i.tem < i.pede; }); }
  function objetivo(estudar) {
    var x = s().c1, l = X.proximo(s()), cd = l && X.condicoes(s(), l), f = function (k) { return cd && cd.itens.filter(function (i) { return i.k === k && i.tem < i.pede; })[0]; }, m = f("melhoria");
    if (x.fim) return { t: "Capítulo 1 concluído!", sub: s().nome, ic: "exclusiva", f: final };
    if (x.greve) return { t: nomeG(x.greve.l) + ": " + diaG(x.greve), sub: "A greve continua", ic: "pauta", f: pGreve };
    if (s().felicidade < N.satisfacao.insatisfeito && X.podeAcolher(s(), t())) return { t: "Desabafe com alguém na sede", sub: "O grupo está no limite", ic: "mao", f: function () { if (H.lugar() !== "partido") H.irPara("partido"); pAcolher(); } };
    if (cd && cd.pronto) return { t: l === "partido" ? "Alugue o prédio vazio" : (coop(l) ? "Abra: " : "Desbloqueie: ") + nome(l), sub: "Está tudo pronto", ic: ICONE[l], f: function () { H.irPara("mapa"); fechado(l); } };
    var org = X.ORG.filter(function (k) { return X.aberto(s(), k) && X.pct(s(), k) < 100; })[0]; if (org && t() >= s().conversa_em) return convencer(org);
    var coop = X.COOP.filter(function (k) { return X.aberto(s(), k) && !X.trabalhando(s(), k); })[0]; if (coop) return { t: "Ponha gente para trabalhar", sub: nome(coop), ic: "gente", f: function () { if (H.lugar() !== coop) H.irPara(coop); pGenteCoop(coop); } };
    if (m) { var y = N.melhorias[m.q] ? M.melhoria(s(), m.q) : X.melhoria(s(), m.q); if (!y.falta) return { t: "Melhore: " + y.nome, sub: "Nível " + m.tem + " de " + m.pede + ", para chegar a: " + (l === "partido" ? "sede" : nome(l)), ic: IC(m.q), f: function () { irMelhoria(m.q); } }; }
    /* o livro é o próximo passo quando falta bloco para abrir o lugar ou quando ainda não se estudou hoje */
    var hoje = M.dia(s(), t()), leu = Object.keys(s().trechos).some(function (k) { var p = s().trechos[k].pronto; return p > 1 && M.dia(s(), p) === hoje; });
    if (estudar && (f("bloco") || !leu)) return estudar;
    if (org) return convencer(org);
    if (X.bloco(s()) >= K.sindicato.bloco && x.sind < 100) return { t: S_().meta + " do porto", sub: Math.round(x.sind) + "% dos portuários", ic: "gente", f: pSindicato };
    var sl = X.ORG.filter(function (k) { return X.aberto(s(), k) && !X.podeT(s(), "sindloc", k); })[0]; if (sl) return { t: S_().meta + " " + DO[sl], sub: "Passo " + (X.sindLocal(s(), sl) + 1) + " de " + K.sindicato.passos, ic: "gente", f: function () { pSindicatoDe(sl); } };
    if (m) return { t: "Junte para: " + (N.melhorias[m.q] || K.melhorias[m.q]).nome, sub: "Nível " + m.tem + " de " + m.pede, ic: m.q, f: function () { irMelhoria(m.q); } };
    if (f("militantes")) return { t: "Chegue a " + f("militantes").pede + " militantes", sub: "Para chegar a: " + (l === "partido" ? "sede" : nome(l)), ic: "gente", f: function () { fechado(l); } };
    if (cd) return { t: "Veja o que falta: " + (l === "partido" ? "sede" : nome(l)), sub: "Próximo lugar", ic: "mapa", f: function () { fechado(l); } };
    if (X.aberto(s(), "universidade") && x.mov.universitario < 100) return { t: "Funde o movimento universitário", sub: Math.round(x.mov.universitario) + "%", ic: "gente", f: function () { if (H.lugar() !== "universidade") H.irPara("universidade"); pMovimento("universitario"); } };
    if (X.aberto(s(), "prefeitura") && !X.prefeituraOk(s())) return { t: X.disputa(s()) ? "Vença a eleição" : "Acumule força fora dela", sub: "Prefeitura", ic: "pauta", f: function () { if (H.lugar() !== "prefeitura") H.irPara("prefeitura"); pEleicao(); } };
    if (!X.podeT(s(), "defesa", "partido")) return { t: "Reforce a defesa do grupo", sub: "Nível " + X.defesa(s()) + " de " + K.defesa.niveis.length, ic: "gente", f: function () { if (H.lugar() !== "partido") H.irPara("partido"); pDefesa(); } };
    if (estudar && !X.geral(s()).pronta) return estudar;
    return { t: voto() ? (X.geral(s()).pronta ? "Comece a campanha da maioria!" : "Prepare a campanha da maioria") : X.geral(s()).pronta ? "Convoque a greve geral!" : "Prepare a greve geral", sub: "Na sede", ic: "pauta", f: ir("partido", pGeral) };
  }
  /* o que o amanhecer trouxe, para o cartaz e para o resumo da volta */
  function linhas(r) {
    var l = []; if (!ligado()) return l; if (r.banca) l.push(["Banca", "+" + reais(r.banca)]); if (r.coop) l.push(["Cooperativas", "+" + reais(r.coop)]); Object.keys(r.prod || {}).forEach(function (k) { if (r.prod[k]) l.push([REC[k][0], "+" + num(r.prod[k])]); });
    if (r.salarios) l.push(["Salários", "−" + reais(r.salarios)]); if (r.insumos) l.push(["Insumos", "−" + reais(r.insumos)]); if (r.cafe) l.push(["Café da manhã", "−" + reais(r.cafe)]); if (r.aluguel) l.push(["Aluguel da sede", "−" + reais(r.aluguel)]); if (r.quitado) l.push(["Dívida paga", "−" + reais(r.quitado)]); if (r.passiva) l.push(["Consciência, na formação", "+" + num(r.passiva)]); return l;
  }
  function eventos(r) {
    if (!ligado()) return;
    (r.tarefas || []).forEach(function (x) {
      var e = x.ef, l = [], tx = textoT(x.k, e.sindloc ? e.sindloc - 1 : e.antes, x.l); if (e.sindloc) l.push([S_().nome + " " + DO[x.l], e.sindloc + " de " + K.sindicato.passos]); if (e.defesa) l.push(["Força de defesa", "nível " + e.defesa]); if (e.org) l.push([nome(x.l) + " organizado", "+" + e.org + "%"]); if (e.mov) l.push([MOV[e.qual], "+" + e.mov + "%"]); if (e.sind) l.push(["Sindicato", "+" + e.sind + "%"]); if (e.campanha) l.push(["Campanha", "+" + e.campanha]); if (e.forca) l.push(["Força do movimento", "+" + e.forca + "%"]); if (e.aprov) l.push(["Aprovação", "+" + e.aprov]); if (e.gente) l.push(["Chegaram", gente(e.gente)]); if (e.consc) l.push(["Consciência", "+" + e.consc]); if (e.formados) l.push(["Formados", "+" + e.formados]); if (e.remedios) l.push(["Remédios", "+" + e.remedios]); if (e.alegria) l.push(["Felicidade", "+" + e.alegria]);
      H.destaque({ ic: tx[2] || "gente", titulo: tx[0] + ": pronto!", linhas: l, som: "moeda", tipo: "festa" });
    });
    (r.c1 || []).slice(-4).forEach(function (e) {
      var E = { divida: ["moeda", "O aluguel não foi pago", "Faltaram " + reais(e.v) + ". Virou dívida, e 30% do que entrar vai para ela. A sede não fecha.", "alerta"], divida_paga: ["certo", "Dívida quitada!", "Já dá para abrir lugares de novo.", "festa"], cafe_parou: ["cafe", "O café parou", "Faltou dinheiro no caixa.", "alerta"], resolvida: ["certo", "Reclamação resolvida", "Veio de " + (nome(e.l) || "um bairro").toLowerCase() + ". A aprovação subiu.", "festa"], arquivada: ["pauta", "Reclamação arquivada", "A prefeitura engavetou o pedido. A aprovação baixou.", "alerta"],
        venceu: ["pauta", "Vitória na eleição!", L().venceu, "festa"], perdeu: ["pauta", "Não foi desta vez", "Força: " + e.v + " de " + K.pref.vence + ". Perder não tira nada do grupo.", "alerta"], sem_campanha: ["pauta", "A eleição passou", "O grupo não fez campanha. A próxima é daqui a " + K.pref.dias + " dias.", ""], eleicao_fora: ["pauta", "Dia de eleição", L().eleicao || "", ""], saida: ["gente", gente(e.v) + (e.v === 1 ? " saiu" : " saíram") + " do grupo", "A felicidade está muito baixa. Passe na sede e desabafe com alguém.", "alerta"], racha: ["gente", "O grupo rachou", gente(e.v) + " montaram outro grupo. Dá para reconquistar: veja a mesa de reunião, na sede.", "alerta"],
        greve_dia: ["pauta", nomeG(e.l) + ": dia " + e.v + " de " + e.de, "A greve continua.", ""], greve_volta: ["pauta", "O fundo acabou", nomeG(e.l) + ": todos voltaram juntos ao trabalho, sem perder o que já tinham. Dá para tentar de novo.", "alerta"], greve_vence: ["certo", nomeG(e.l) + ": a greve venceu!", T().conquista[e.l] || "", "festa"] }[e.t];
      if (E && !(e.t === "sem_campanha" && visto("ev_sem"))) H.destaque({ ic: E[0], titulo: E[1], txt: E[2], tipo: E[3], som: E[3] === "festa" ? "melhoria" : E[3] ? "cheio" : null });
    });
    if ((r.tarefas || []).length || (r.c1 || []).length) { conferir(); H.mudou(); if (H.aberto() && H.aberto().titulo) H.refaz(); }
  }
  /* a cada segundo: fim do capítulo, novidades do Salomão e queixas de quem está cansado */
  function batida() {
    if (!ligado()) return; sinais(); if (H.aberto()) return; var x = s().c1;
    if (x.vencer && !x.fim) return vencer();
    if (H.temCartaz()) return;
    if (x.aluguel.comprada && !s().album.sede) return H.carta("sede", H.fechar);
    if (X.bloco(s()) > K.blocos && !s().album["manifesto-comunista"]) return H.carta("manifesto-comunista", H.fechar);
    if (X.bloco(s()) >= K.sindicato.bloco && !s().vistas.f_sindicato) return H.salomao("sindicato", H.fechar, "Entendi");
    if (s().felicidade < N.satisfacao.insatisfeito && X.aberto(s(), "partido") && !s().vistas.f_desgaste) return H.salomao("desgaste", H.fechar, "Entendi");
    if (s().felicidade < N.satisfacao.incomodado && X.aberto(s(), "partido") && !H.noite() && t() - ultimaQueixa > 5 * 60000) {
      ultimaQueixa = t(); var d = M.desgaste(s(), t()).slice().sort(function (a, b) { return b[1] - a[1]; }).filter(function (q) { return T().queixas[q[0]]; }), p = pessoa("partido", Math.floor(Math.random() * T().gente.partido.length));
      H.fala(ator(p), p.nome + ", " + p.papel, um(T().queixas[(um(d) || ["dia"])[0]]), [["Vou cuidar disso", H.fechar], ["Ver o que cansa o grupo", H.quadro, "cl"]], { nota: "Felicidade do grupo: " + Math.round(s().felicidade) + "%.", ruim: true });
    }
  }
  function nivel() { return Object.keys(K.melhorias).filter(function (k) { var x = X.melhoria(s(), k); return X.aberto(s(), ONDE[k]) && x.pede === M.nivel(s()); }).map(function (k) { return K.melhorias[k].nome; }); }

  /* ---- Final, um para cada linha ---- */
  function final() {
    var f = L().final, i = 0;
    (function passo() {
      if (i === f.cenas.length) return balanco(); var c = f.cenas[i++], a = c[0].split(":"), p = a.length > 1 ? pessoa(a[0], a[1] === "dono" ? "dono" : +a[1]) : null;
      H.fala(p ? ator(p) : c[0], p ? p.nome + ", " + p.papel : c[1], troca(c[2]), [[i === f.cenas.length ? "Ver o balanço" : "Continuar", passo]]);
    })();
  }
  function balanco() {
    var x = s().c1, f = L().final; H.fimCena({ titulo: "Fim do Capítulo 1", sub: f.titulo, conto: troca(f.texto), linhas: [["Dias do jogo no capítulo", num(M.dia(s(), x.fim) - M.dia(s(), x.ini) + 1)], ["Militantes", num(s().militantes)], ["Perguntas certas", num(s().total.acertos)], ["Conversas", num(s().conversas)], ["Dinheiro arrecadado", reais(s().total.arrecadado)], ["Greves vencidas", num(Object.keys(x.vitorias).length + (voto() ? 0 : 1))], ["Pessoas formadas", num(x.formados)]].concat(voto() ? [] : [["Força de defesa", "nível " + X.defesa(s())]]).concat([[ "Linha política", H.C().modelos[s().modelo].nome]]),
      vem: ["Capítulo 2: em breve", T().convite2] });
  }

  /* ---- Atalhos do painel de teste ---- */
  function teste(c) {
    var b = function (rot, f, i) { c.appendChild(btn(rot, function () { s().vistas.testou = 1; f(); H.mudou(); H.pinta(); }, "cl", i)); };
    if (!ligado()) return b("Pular o Prólogo e começar o Capítulo 1", function () { H.prontoParaCap1(); comecar(); }, "exclusiva");
    b("Pular um bloco do livro (5 trechos)", function () { var n = X.bloco(s()); if (n > K.blocos) return; H.pular(function (i) { return Math.ceil(i / 5) - 1 === n; }); H.fechar(); H.aviso("Bloco " + n + " pulado", "livro"); }, "livro");
    b("Abrir o próximo lugar", function () { var l = X.proximo(s()); if (!l) return; var cd = X.condicoes(s(), l), m = cd.itens[2], a = K.abre[l]; while (X.bloco(s()) < a.bloco) { var n = X.bloco(s()); H.pular(function (i) { return Math.ceil(i / 5) - 1 === n; }); } if (N.melhorias[m.q]) s().up[m.q] = m.pede; else s().c1.up[m.q] = m.pede; s().up.canto = 5; while (M.lugares(s()) < a.militantes && X.up(s(), "tamanho") < 5) s().c1.up.tamanho = X.up(s(), "tamanho") + 1; s().militantes = Math.max(s().militantes, a.militantes); s().c1.divida = 0; s().fundos = Math.max(s().fundos, cd.custo + 5000); abrir(l); }, "mapa");
    b("Ganhar R$ 100.000", function () { s().fundos += 100000; }, "moeda"); b("Ganhar 100 militantes", function () { s().militantes = Math.max(s().militantes, Math.min(M.lugares(s()), s().militantes + 100)); }, "gente");
    b("Terminar as tarefas da cidade", function () { s().c1.tar.forEach(function (x) { x.fim = Math.min(x.fim, t()); }); s().obras.forEach(function (x) { x.fim = Math.min(x.fim, t()); }); H.fechar(); }, "relogio");
    b("Liberar os minijogos de hoje de novo", function () { s().c1.mini = {}; }, "mapa"); b("Organizar este lugar por inteiro", function () { var l = H.lugar(); if (X.ORG.indexOf(l) >= 0) { X.org(s(), l).pct = 100; s().c1.sinds[l] = K.sindicato.passos; conferir(); } else H.aviso("Entre em um lugar com núcleo antes.", "mapa"); }, "gente");
    b(voto() ? "Deixar tudo pronto para a campanha final" : "Deixar tudo pronto para a greve geral", function () { pronto(); H.fechar(); H.aviso("Tudo pronto. Vá à sede.", "certo"); }, "certo");
  }
  function pronto() {
    var x = s().c1, g = K.greve.geral; H.pular(function () { return true; }); K.ordem.forEach(function (l) { if (!X.aberto(s(), l)) { x.abertos[l] = t(); if (K.coop[l]) x.coop[l] = { gente: [0, 0, 0], salario: 1, destino: "estoque" }; } });
    s().consciencia = Math.max(s().consciencia, N.consciencia.niveis[N.consciencia.niveis.length - 1]); X.ORG.forEach(function (l) { X.org(s(), l).pct = 100; x.sinds[l] = K.sindicato.passos; }); x.up.tamanho = 5; s().up.canto = 5; s().militantes = Math.max(s().militantes, g.militantes + 40); x.sind = x.mov.secundarista = x.mov.universitario = 100; x.pref.venceu = x.pref.venceu || 1; x.pref.forca = 100; if (!x.pref.dia) x.pref.dia = M.dia(s(), t()) + K.pref.dias; if (!x.aluguel.dia) x.aluguel.dia = M.dia(s(), t());
    X.COOP.forEach(function (l) { x.up[K.coop[l].melhoria] = 5; var n = Math.ceil(K.coop[l].gente / 3); x.coop[l].gente = [n, n, n]; }); x.est.cestas = Math.max(x.est.cestas, g.cestas); x.est.remedios = Math.max(x.est.remedios, g.remedios); x.fundo = Math.max(x.fundo, g.custo * g.dias); s().felicidade = 90; x.divida = 0; x.defesa = K.defesa.niveis.length;
    if (voto()) { X.ORG.slice(0, K.maioria.acordos).forEach(function (l) { x.vitorias[l] = x.vitorias[l] || 1; }); ["alimentos", "madeira", "metal"].forEach(function (k) { x.est[k] = Math.max(x.est[k], K.maioria.estoque); }); X.COOP.forEach(function (l) { x.coop[l].destino = "estoque"; }); }
  }
  return { nomeSede: nomeNoMapa, nome: nome, aberto: aberto, eLugar: eLugar, cena: cenaDe, mapa: MAPA, fechado: fechado, tocar: tocar, alerta: alerta, povo: povo, quadro: quadro, portoVazio: portoVazio, aderbal: aderbal, mural: mural, melhoria: melhoria, obras: ir("partido", pObra), tarefas: tarefas, alertaPorto: alertaPorto, objetivo: objetivo, faltaGente: faltaGente, irMelhoria: irMelhoria, eventos: eventos, linhas: linhas, batida: batida, comecar: comecar, nivel: nivel, teste: teste, nucleo: pNucleo, final: final, balanco: balanco,
    motivos: { cooperativas: "Trabalho nas cooperativas", greve: "Tensão da greve", creche: "Creche municipal" }, obra: function (k) { return X.melhoria(s(), k); }, quanto: function () { return X.pct(s(), H.lugar()); }, organiza: function () { return X.ORG.indexOf(H.lugar()) >= 0; } };
};

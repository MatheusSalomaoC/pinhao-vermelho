/* Luta de Classes: recompensa diária. Quem faz a revisão do dia pega o degrau da sequência de 7 dias.
   O dia, a sequência e a Monetka vêm do banco (uma por dia por conta). Dinheiro e Consciência entram na partida aberta,
   e conta.recompensa guarda o último dia entregue: vai salvo junto com eles, então não perde nem repete. */
var Recompensa = function (H) {
  "use strict";
  var el = H.el, btn = H.btn, dados = null, pedindo = false, falhou = false, proxima = 0;
  var NOME = { fundos: "Dinheiro", consciencia: "Consciência", monetka: "Monetka" }, ICONE = { fundos: "moeda", consciencia: "livro", monetka: "monetka" };

  function hoje() { return H.M().hoje(H.s(), H.tempo()); }
  function revisou() {                                             /* a revisão de hoje, em qualquer partida */
    var d = hoje(), T = H.N().meta_diaria.perguntas;
    return H.conta().partidas.some(function (p) { return p && p.revisao && p.revisao.dia === d && p.revisao.feitas >= T; });
  }
  function falta() { return H.conta().recompensa !== hoje() && revisou(); }
  function escrito(p) { return p.tipo === "fundos" ? H.reais(p.valor) : p.tipo === "consciencia" ? "+" + p.valor : p.valor + " Monetka"; }
  function redesenha() { if (document.querySelector("#camada .painel .diaria")) H.refaz(); }

  function recebe(r) {
    dados = r; falhou = false;
    if (!r.pegou || r.hoje !== hoje() || H.conta().recompensa === r.hoje || H.ocupado()) return;
    H.conta().recompensa = r.hoje;
    var p = H.M().premiar(H.s(), r.passo);
    H.mudou(); H.salvar(); H.pinta();
    H.destaque({ ic: ICONE[p.tipo], titulo: "Recompensa do dia " + r.passo + " de 7", txt: p.tipo === "fundos" ? H.reais(p.valor) + " no caixa do grupo." : p.tipo === "consciencia" ? "+" + p.valor + " de Consciência." : p.valor + " Monetka para usar na loja.", som: "melhoria", tipo: "festa" });
    if (p.subiu) H.subiu();
    if (p.tipo === "monetka" && H.loja()) H.loja().busca().catch(function () {});
  }
  function pede(chamada) {
    if (pedindo) return;
    pedindo = true; falhou = false;
    chamada().then(recebe, function () { falhou = true; }).then(function () { pedindo = false; proxima = performance.now() + 15000; redesenha(); });
  }
  function pegar() { var d = hoje(); pede(function () { return Nuvem.recompensaPegar(d); }); }
  function atualiza() { if (falta()) pegar(); else pede(Nuvem.recompensa); }
  /* chamado a cada segundo: se a revisão está feita e a recompensa não entrou (internet, página fechada), tenta de novo */
  function tenta() { if (!pedindo && performance.now() >= proxima && !H.ocupado() && falta()) pegar(); }

  function monta(c) {
    var caixa = el("div", { class: "diaria" }); c.appendChild(caixa);
    caixa.appendChild(el("p", { class: "nota", txt: "Faça a revisão diária, em casa, na biblioteca ou na sede, e receba. São 7 dias seguidos, e depois recomeça." }));
    caixa.appendChild(el("p", { class: "lembrete ruim", txt: "Faltou um dia, a sequência zera e volta ao dia 1." }));
    var r = dados && dados.hoje === hoje() ? dados : null;
    if (!r) {
      if (falhou) { caixa.appendChild(el("p", { class: "nota", role: "status", txt: "Sem conexão agora." + (falta() ? " Sua revisão está feita: a recompensa entra quando a internet voltar, até a meia-noite de Brasília." : "") })); caixa.appendChild(btn("Tentar de novo", function () { atualiza(); redesenha(); }, "am")); }
      else caixa.appendChild(el("p", { class: "nota", role: "status", txt: "Carregando…" }));
      return;
    }
    var feitos = r.passo, vez = r.pegou ? 0 : feitos + 1;
    caixa.appendChild(el("p", { class: "situacao", role: "status", txt: r.pegou ? "Dia " + feitos + " recebido. Volte amanhã." : (r.zerou ? "A sequência zerou. " : "") + "Hoje vale o dia " + vez + "." }));
    caixa.appendChild(el("ol", { class: "premios" }, H.N().recompensa.dias.map(function (x, i) {
      var n = i + 1, ja = n <= feitos, p = H.M().premio(H.s(), n);
      return el("li", { class: (ja ? "ja" : n === vez ? "vez" : "") + (n === 7 ? " setimo" : ""), "aria-current": n === vez ? "step" : null }, [
        el("small", { txt: "Dia " + n + (n === vez ? " · hoje" : "") }), el("span", { class: "i", html: H.ic(ja ? "certo" : ICONE[p.tipo]) }),
        el("b", { txt: p.tipo === "monetka" ? escrito(p) : ja ? "Recebido" : escrito(p) }), el("small", { txt: p.tipo === "monetka" ? (ja ? "Recebido" : "Para a loja") : NOME[p.tipo] })]);
    })));
    caixa.appendChild(el("p", { class: "nota", txt: "Uma por dia na sua conta. Dinheiro e Consciência vão para a partida aberta, e o dinheiro cresce junto com o grupo." }));
    if (r.pegou) return;
    if (falta()) {
      if (falhou) caixa.appendChild(el("p", { class: "nota", txt: "Sem conexão agora. A recompensa entra quando a internet voltar, até a meia-noite de Brasília." }));
      var b = btn(pedindo ? "Recebendo…" : "Receber agora", function () { pegar(); redesenha(); }, "am"); b.disabled = pedindo; caixa.appendChild(b);
    } else if (H.temRevisao()) caixa.appendChild(btn("Fazer a revisão de hoje", H.revisar, "am", "livro"));
    else caixa.appendChild(el("p", { class: "lembrete", txt: "Conclua um trecho com o grupo para ter o que revisar." }));
  }
  function abre() { atualiza(); H.abrirPainel("Recompensa diária", monta); }
  return { abre: abre, tenta: tenta };
};

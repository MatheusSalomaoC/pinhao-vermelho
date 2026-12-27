/* Luta de Classes: regras e contas do jogo, sem tela nenhuma.
   O navegador e a simulação (node) usam este mesmo arquivo. Os números ficam em numeros.json.
   Tempo sempre em milissegundos do relógio do servidor. */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.Motor = fabrica();
})(this, function () {
  "use strict";
  var MIN = 60000;

  return function Motor(N) {
    var DIA = (N.dia.minutos_dia + N.dia.minutos_noite) * MIN;
    var X = null;                                                    /* regras do Capítulo 1 (motor1.js), quando ligadas */
    function mais(f, s, a) { return X ? X[f](s, a) : 0; }
    function vezes(s, campo) { return X ? X.bonus(s, campo) : 1; }

    function novo(agora, semente) {
      return {
        v: 3, inicio: agora, ultimo: agora, semente: semente,
        militantes: N.inicio.militantes, fundos: N.inicio.fundos, felicidade: N.felicidade.inicio, consciencia: 0,
        resto: 0, up: { mural: 0, caixinha: 0, estudo: 0, canto: 0, exclusiva: 0 },
        modelo: null, nome: "", bandeira: null, panfletagem: false, rifas: [], conversa_em: 0, conversas: 0, duvida: {}, diario: [], salto: 0,
        boneco: null, album: {}, trechos: {}, hist: {}, revisao: { dia: "", feitas: 0, acertos: 0, vistas: [] }, dobro: 0,
        obras: [], casa: null, c1: null, vistas: {}, comissao: 0, total: { recrutados: 0, arrecadado: 0, acertos: 0, erros: 0 }
      };
    }

    /* Partidas da primeira versão ganham os campos novos, sem perder nada. */
    function migrar(s) {
      if (!s.album) s.album = {};
      if (s.boneco === undefined) s.boneco = null;
      if (!s.rifas) s.rifas = s.rifa ? [s.rifa] : [];                 /* antes só cabia uma rifa por vez */
      delete s.rifa;
      if (!s.obras) s.obras = [];
      if (s.casa === undefined) s.casa = null;
      if (s.c1 === undefined) s.c1 = null;
      if (s.v >= 2) { s.v = 3; return s; }
      s.v = 3; s.duvida = {}; s.diario = []; s.salto = s.salto || 0;
      s.bandeira = s.simbolo ? { m: "lisa", c: [s.simbolo.cor], o: [{ i: s.simbolo.forma, c: s.simbolo.cor === "amarelo" ? "preto" : "creme", x: 50, y: 50, t: 3 }] } : null;
      delete s.simbolo;
      return s;
    }

    function modelo(s) { return s.modelo ? N.modelos[s.modelo] : null; }
    function mult(s, campo) { var m = modelo(s); return m && m[campo] != null ? m[campo] : 1; }
    function exclusiva(s, campo) { var m = modelo(s); return m && m.melhoria[campo] ? m.melhoria[campo] * s.up.exclusiva : 0; }

    /* ---- Consciência: é um nível, nunca se gasta ---- */
    function nivel(s) { return N.consciencia.niveis.filter(function (x) { return s.consciencia >= x; }).length; }
    function progressoNivel(s) {
      var n = nivel(s), a = N.consciencia.niveis[n - 1], b = N.consciencia.niveis[n];
      return b == null ? 1 : (s.consciencia - a) / (b - a);
    }
    function ganhoAcerto(s) { return Math.round(N.consciencia.acerto * mult(s, "consciencia") * (1 + s.up.estudo * N.melhorias.estudo.consciencia) * vezes(s, "consciencia")); }

    /* ---- Dias do jogo ---- */
    function dia(s, t) { return Math.floor((t - s.inicio) / DIA); }
    function fase(s, t) { return ((t - s.inicio) % DIA) / DIA; }      /* 0 = amanhecer; 0,5 = anoitecer */
    /* ---- Horários: o porto só abre de dia. "salto" é o tempo que o jogador pulou dormindo. ---- */
    function noite(s, t) { return fase(s, t) >= 0.5; }
    /* Relógio de 24 horas: o dia vai das 8h às 18h e a noite das 18h às 8h (os números ficam em N.dia). */
    function minutoDoDia(s, t) {
      var f = fase(s, t), a = N.dia.abre * 60, b = N.dia.fecha * 60;
      return Math.floor((f < 0.5 ? a + f * 2 * (b - a) : b + (f - 0.5) * 2 * (1440 - b + a)) + 1e-6) % 1440;
    }
    function hora(s, t) { var m = minutoDoDia(s, t); return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + m % 60).slice(-2); }
    /* Em quantas viradas de meia-noite o momento "alvo" chega: 0 = ainda hoje, 1 = amanhã... */
    function noites(s, t, alvo) {
      var ja = function (x) { var f = fase(s, x); return dia(s, x) + (f >= 0.5 && minutoDoDia(s, x) < N.dia.abre * 60 ? 1 : 0); };
      return Math.max(0, ja(alvo) - ja(t));
    }
    /* O grupo só se encontra de dia: no porto ou, quando aberta, na biblioteca. */
    function grupoPresente(s, lugar, t) { return !noite(s, t) && (lugar === "porto" || lugar === "partido" || lugar === "mapa" || (lugar === "biblioteca" && bibliotecaAberta(s))); }
    function funciona(s, lugar, t) { return N.horarios[lugar] !== "dia" || !noite(s, t); }
    function dormir(s, t) {                                          /* pula para o amanhecer; quem chama roda avancar() depois */
      if (!noite(s, t)) return 0;
      var falta = Math.ceil((1 - fase(s, t)) * DIA) + 1000;
      s.salto = (s.salto || 0) + falta;
      return falta;
    }
    function sorteio(a, b) {                                         /* número fixo de 0 a 1 para cada dia de cada partida */
      var x = (a ^ Math.imul(b + 1, 0x9E3779B1)) >>> 0;
      x = Math.imul(x ^ (x >>> 16), 0x45D9F3B); x = Math.imul(x ^ (x >>> 16), 0x45D9F3B);
      return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
    }
    function inspirado(s, d) {
      var m = modelo(s);
      return d > 0 && sorteio(s.semente, d) < (m ? m.chance_inspiracao : N.inspiracao.chance_por_dia);
    }

    /* ---- Quanto o grupo rende ---- */
    function lugares(s) { return (s.up.canto ? N.melhorias.canto.lugares[s.up.canto - 1] : N.inicio.lugares) + mais("lugares", s); }
    function horasFora(s) { return (s.up.canto ? N.melhorias.canto.horas_fora[s.up.canto - 1] : N.inicio.horas_fora) + exclusiva(s, "horas_fora"); }
    function cotizacao(s) {                                          /* por dia do jogo, sem inspiração nem bônus */
      return s.militantes * N.cotizacao_por_dia * (0.5 + s.felicidade / 100) *
        (1 + s.up.caixinha * N.melhorias.caixinha.cotizacao) * mult(s, "cotizacao") * vezes(s, "cotizacao");
    }
    function panfletagem(s) {
      return (N.panfletagem_pessoas_por_dia + s.up.mural * N.melhorias.mural.panfletagem_pessoas_por_dia) *
        (mult(s, "recrutamento") + exclusiva(s, "recrutamento")) * vezes(s, "recrutamento");
    }
    function alegrar(s, n) { s.felicidade = Math.max(0, Math.min(100, s.felicidade + n)); }
    /* Festa e conversa animam cada vez menos no mesmo dia: a segunda vale a metade, a terceira, um terço... */
    function vezesHoje(s, tipo, t) { return s.hoje && s.hoje.d === dia(s, t) ? s.hoje[tipo] || 0 : 0; }
    function quantoAnima(s, tipo, n, t) { return n / (1 + vezesHoje(s, tipo, t)); }
    function alegrarDia(s, tipo, n, t) { var v = quantoAnima(s, tipo, n, t); if (!s.hoje || s.hoje.d !== dia(s, t)) s.hoje = { d: dia(s, t) }; s.hoje[tipo] = (s.hoje[tipo] || 0) + 1; alegrar(s, v); return v; }
    /* ---- Militantes em tarefa e satisfação ---- */
    function satisfacao(s) { return s.felicidade < N.satisfacao.insatisfeito ? "insatisfeito" : s.felicidade < N.satisfacao.incomodado ? "incomodado" : "satisfeito"; }
    function ocupados(s) { return s.rifas.reduce(function (n, x) { return n + (x.n || N.rifas[x.i].ocupa); }, 0) + (s.panfletagem ? N.tarefas.panfletagem : 0) + mais("ocupados", s); }
    function disponiveis(s) { return Math.max(0, Math.floor(s.militantes) - ocupados(s)); }
    /* ---- O que sobe e o que baixa a satisfação a cada amanhecer ---- */
    function tarefasEm(s, t) { return s.rifas.filter(function (x) { return x.fim > t; }).length + (s.panfletagem ? 1 : 0) + mais("tarefas", s, t); }
    function desgaste(s, t) {                                        /* lista de [motivo, quanto baixa] */
      var c = N.cansaco, n = tarefasEm(s, t), k = mult(s, "cansaco"), l = [["dia", N.felicidade.queda_por_dia * mult(s, "queda_felicidade") * (1 - exclusiva(s, "queda"))]];
      if (s.panfletagem) l.push(["panfletagem", c.panfletagem * k]);
      if (n > 1) l.push(["tarefas", Math.min(c.maximo, (n - 1) * c.por_tarefa_a_mais) * k]);
      if (X) l = l.concat(X.desgaste(s, k));
      return l;
    }
    function custoPanfletagem(s) { return N.tarefas.panfletagem_custo * Math.max(1, s.up.mural); }
    function podePanfletar(s) {
      if (s.panfletagem) return "";                                   /* parar sempre pode */
      if (satisfacao(s) === "insatisfeito") return "satisfacao";
      if (disponiveis(s) < N.tarefas.panfletagem) return "ocupados";
      return s.fundos < custoPanfletagem(s) ? "fundos" : "";
    }
    function recrutar(s, n) {
      var antes = s.militantes;
      s.militantes = Math.max(antes, Math.min(lugares(s), antes + n));
      s.total.recrutados += s.militantes - antes;
      return s.militantes - antes;
    }

    /* Até onde a satisfação pode descer. Com o jogo fechado, ela para em 35% e as tarefas também param. */
    function chaoFelicidade(s, fechado) { var c = fechado ? N.satisfacao.insatisfeito : X ? X.chao(s) : N.felicidade.minimo; return Math.min(s.felicidade, c == null ? N.felicidade.minimo : c); }

    /* ---- Passagem do tempo. "fechado": o jogo estava fechado. Devolve o que aconteceu. ---- */
    function avancar(s, agora, fechado) {
      var r = { dias: 0, fundos: 0, militantes: 0, rifas: [], inspirados: 0, cheio: false, barrados: 0, panfletos: 0, fora: Math.max(0, agora - s.ultimo), contado: 0 };
      if (X && s.c1) X.migrar(s);
      if (agora <= s.ultimo) return r;
      r.contado = Math.min(r.fora, horasFora(s) * 60 * MIN);
      var fim = s.ultimo + r.contado, k;
      for (k = dia(s, s.ultimo) + 1; k <= dia(s, fim); k++) {
        var insp = inspirado(s, k - 1) ? N.inspiracao.multiplicador : 1;
        var bonus = s.dobro > 0 ? N.meta_diaria.bonus_cotizacao : 1;
        var ganho = Math.round(cotizacao(s) * insp * bonus);
        if (s.dobro > 0) s.dobro--;
        s.fundos += ganho; s.total.arrecadado += ganho; r.fundos += ganho; r.dias++;
        if (insp > 1) r.inspirados++;
        var queda = desgaste(s, s.inicio + k * DIA).reduce(function (n, x) { return n + x[1]; }, 0);
        var parou = fechado && s.felicidade <= N.satisfacao.insatisfeito;
        if (s.panfletagem && (parou || satisfacao(s) === "insatisfeito")) r.recusou = true;
        else if (s.panfletagem && s.fundos < custoPanfletagem(s)) { s.panfletagem = false; r.semDinheiro = true; }   /* nunca fica devendo: para */
        else if (s.panfletagem) {
          s.fundos -= custoPanfletagem(s); r.panfletos += custoPanfletagem(s);
          s.resto += panfletagem(s) * insp;
          var gente = Math.floor(s.resto + 1e-9); s.resto -= gente;
          var entrou = recrutar(s, gente); r.militantes += entrou;
          if (entrou < gente) { r.cheio = true; r.barrados += gente - entrou; }
        }
        r.ganhoDia = ganho; if (X) X.amanhecer(s, k, r, fechado, parou);
        s.felicidade = Math.max(chaoFelicidade(s, fechado), s.felicidade - queda);
      }
      if (X) X.passar(s, fim, agora, r, fechado);
      s.rifas = s.rifas.filter(function (x) {
        var d = N.rifas[x.i]; if (agora < x.fim) return true;
        var v = valorRifa(s, x.i, x.f), a = x.f ? alegrarDia(s, "festa", d.alegria, agora) : -d.cansa; if (!x.f) alegrar(s, a);
        s.fundos += v; s.total.arrecadado += v; r.rifas.push({ nome: d.nome, valor: v, festa: !!x.f, alegria: a }); return false;
      });
      r.obras = s.obras.filter(function (x) { return agora >= x.fim; });          /* o que a assembleia aprovou */
      if (r.obras.length) { s.obras = s.obras.filter(function (x) { return agora < x.fim; }); r.obras.forEach(function (x) { if (s.up[x.k] != null) s.up[x.k]++; else if (X) X.obraPronta(s, x.k); }); }
      s.ultimo = agora;
      return r;
    }

    /* ---- Ações ---- */
    /* Cada resposta vale 0, 1 ou 2. Quem ficou em dúvida na última conversa já começa com 1 ponto. */
    function conversar(s, quem, pontos, maximo, agora, exige) {
      if (agora < s.conversa_em) return null;
      var c = N.conversa, total = Math.min(maximo, pontos + (s.duvida[quem] || 0)), parte = total / maximo + 1e-9;
      var r = { resultado: parte >= (exige || c.convence) - (mult(s, "ouvir") - 1) ? "sim" : parte >= c.duvida - (mult(s, "ouvir") - 1) ? "quase" : "nao", entrou: 0, veio: 0 };
      s.conversas++; delete s.duvida[quem];
      s.conversa_em = agora + (r.resultado === "nao" ? c.espera_ruim_segundos : c.espera_segundos) * 1000 * (1 - exclusiva(s, "conversa_espera"));
      if (r.resultado === "sim") { alegrarDia(s, "conversa", N.felicidade.conversa, agora); r.veio = pontos >= maximo ? c.traz_perfeita : c.traz; r.entrou = recrutar(s, r.veio); }
      else if (r.resultado === "quase") { alegrarDia(s, "conversa", N.felicidade.conversa / 2, agora); s.duvida[quem] = 1; }
      return r;
    }
    /* f: a rifa é para festejar (anima) em vez de arrecadar (cansa) */
    function valorRifa(s, i, f) { return Math.round(f ? N.rifas[i].festa_arrecada : N.rifas[i].arrecada * mult(s, "rifas")); }
    function ocupaRifa(s, i, f) { return Math.max(N.rifas[i].ocupa, f ? Math.ceil(s.militantes * N.rifas[i].parte) : 0); }
    function rifasIguais(s, i) { return s.rifas.filter(function (x) { return x.i === i; }).length; }
    function podeRifa(s, i, f) {
      var x = N.rifas[i], ocupa = ocupaRifa(s, i, f);
      if (!s.up.mural) return "mural";
      if (rifasIguais(s, i) >= N.rifas_iguais) return "limite";
      if (s.militantes < ocupa) return "militantes";                /* o grupo inteiro ainda não dá conta */
      if (!f && satisfacao(s) === "insatisfeito") return "satisfacao";     /* festa ajuda a sair do fundo do poço */
      if (disponiveis(s) < ocupa) return "ocupados";
      return s.fundos < x.custo ? "fundos" : "";
    }
    function minutosRifa(s, i, agora) { return N.rifas[i].minutos * (inspirado(s, dia(s, agora)) ? N.inspiracao.tarefa_mais_rapida : 1); }
    function rifar(s, i, agora, f) {
      if (podeRifa(s, i, f)) return false; var n = ocupaRifa(s, i, f);
      s.fundos -= N.rifas[i].custo;
      s.rifas.push({ i: i, f: f ? 1 : 0, n: n, comeco: agora, fim: agora + minutosRifa(s, i, agora) * MIN });
      return true;
    }
    function melhoria(s, k) {
      var d = k === "exclusiva" ? (modelo(s) || {}).melhoria : N.melhorias[k], n = s.up[k];
      if (!d) return null;
      var max = n >= d.custo.length;
      var x = { nome: d.nome, nivel: n, maximo: d.custo.length, custo: max ? null : d.custo[n], pede: max ? null : d.nivel[n] };
      x.obra = s.obras.filter(function (o) { return o.k === k; })[0] || null;
      x.falta = max ? "max" : x.obra ? "consulta" : nivel(s) < x.pede ? "nivel" : s.fundos < x.custo ? "fundos" : "";
      return x;
    }
    /* Na linha zapatista, a assembleia é consultada antes: a melhoria fica pronta alguns minutos depois. */
    function espera(s) { return mult(s, "consulta_minutos") > 1 ? mult(s, "consulta_minutos") * MIN : 0; }
    function comprar(s, k, agora) {
      var x = melhoria(s, k);
      if (!x || x.falta) return false;
      s.fundos -= x.custo;
      if (espera(s) && agora) { s.obras.push({ k: k, comeco: agora, fim: agora + espera(s) }); return "consulta"; }
      s.up[k]++;
      return true;
    }

    /* ---- Estudo ---- */
    function trecho(s, id) { return s.trechos[id] || (s.trechos[id] = { certas: [], trava: 0, lido: 0, pronto: 0 }); }
    function historico(s, qid, certo, agora) {
      var h = s.hist[qid] || (s.hist[qid] = { e: 0, u: 0 });
      if (certo) { h.e = Math.max(0, h.e - 1); s.total.acertos++; } else { h.e += 2; s.total.erros++; }
      h.u = agora;
    }
    function responder(s, id, qid, certo, totalPerguntas, agora) {
      var t = trecho(s, id), antes = nivel(s), r = { ganho: 0, subiu: false, pronto: false };
      if (agora < t.trava || t.certas.indexOf(qid) >= 0) return null;
      historico(s, qid, certo, agora);
      if (certo) {
        r.ganho = ganhoAcerto(s); s.consciencia += r.ganho; t.certas.push(qid); alegrar(s, N.felicidade.acerto + exclusiva(s, "acerto_alegra"));
        if (t.certas.length >= totalPerguntas) { t.pronto = agora; r.pronto = true; }
      } else {
        var chao = N.consciencia.niveis[antes - 1], c = s.consciencia;
        s.consciencia = Math.max(chao, c - N.consciencia.erro); r.ganho = s.consciencia - c;
        t.trava = agora + N.consciencia.espera_erro_minutos * MIN;
      }
      r.subiu = nivel(s) > antes;
      return r;
    }
    /* Revisão diária: não trava e não tira pontos. Vira à meia-noite do Brasil (UTC-3). */
    function hoje(s, agora) { return new Date(agora - (s.salto || 0) - 3 * 60 * MIN).toISOString().slice(0, 10); }
    function revisao(s, agora) {
      if (s.revisao.dia !== hoje(s, agora)) s.revisao = { dia: hoje(s, agora), feitas: 0, acertos: 0, vistas: [] };
      return s.revisao;
    }
    function filaRevisao(s) {                                        /* o que já caiu hoje vai para o fim; antes, o que errou e o mais antigo */
      var ja = s.revisao.vistas || [], fim = function (q) { return ja.indexOf(q) >= 0 ? 1 : 0; };
      return Object.keys(s.hist).filter(function (q) { return s.trechos["t" + q.split(".")[0]] && s.trechos["t" + q.split(".")[0]].pronto; })
        .sort(function (a, b) { return fim(a) - fim(b) || s.hist[b].e - s.hist[a].e || s.hist[a].u - s.hist[b].u; });
    }
    function revisar(s, qid, certo, agora) {
      var v = revisao(s, agora), antes = nivel(s);
      if (v.feitas >= N.meta_diaria.perguntas) return null;
      historico(s, qid, certo, agora); v.feitas++; v.vistas.push(qid);
      if (certo) { v.acertos++; s.consciencia += N.meta_diaria.acerto; alegrar(s, N.felicidade.acerto + exclusiva(s, "acerto_alegra")); }
      var fim = v.feitas === N.meta_diaria.perguntas;
      if (fim) s.dobro = N.meta_diaria.bonus_cotizacoes;
      return { ganho: certo ? N.meta_diaria.acerto : 0, fim: fim, subiu: nivel(s) > antes };
    }

    /* ---- Recompensa diária: o dia da sequência quem diz é o banco; aqui só se calcula e se entrega à partida ---- */
    function premio(s, passo) {
      var d = N.recompensa.dias[passo - 1];
      return { tipo: d.tipo, valor: d.tipo === "fundos" ? Math.max(d.minimo, Math.round(d.cotizacoes * cotizacao(s) / 10) * 10) : d.valor };
    }
    function premiar(s, passo) {
      var p = premio(s, passo), antes = nivel(s);
      if (p.tipo === "fundos") { s.fundos += p.valor; s.total.arrecadado += p.valor; } else if (p.tipo === "consciencia") s.consciencia += p.valor;
      p.subiu = nivel(s) > antes;
      return p;
    }

    /* ---- Trocar nome ou bandeira custa caro, em dinheiro do jogo. A linha não muda nunca. ---- */
    function trocarIdentidade(s) {
      if (!s.nome || s.fundos < N.troca_identidade) return false;
      s.fundos -= N.troca_identidade; return true;
    }
    function darCarta(s, id, agora) { if (s.album[id]) return false; s.album[id] = agora; return true; }

    /* ---- Marcos da história ---- */
    function podeAssembleia(s) { return !s.modelo && nivel(s) >= N.escolha_do_modelo.nivel && s.militantes >= N.escolha_do_modelo.militantes; }
    function bibliotecaAberta(s) { return nivel(s) >= N.abre.biblioteca_nivel; }
    function comissao(s) {
      var a = N.comissao[N.fase], prontos = Object.keys(s.trechos).filter(function (k) { return s.trechos[k].pronto; }).length;
      var custo = Math.round(a.fundos * (1 - exclusiva(s, "comissao_desconto")));
      var itens = [
        { nome: "Trechos estudados", tem: prontos, pede: a.trechos },
        { nome: "Nível de Consciência", tem: nivel(s), pede: a.nivel },
        { nome: "Militantes", tem: Math.floor(s.militantes), pede: a.militantes },
        { nome: "Fundo de greve", tem: Math.floor(s.fundos), pede: custo, dinheiro: true }
      ];
      return { itens: itens, custo: custo, pronta: !!s.modelo && itens.every(function (i) { return i.tem >= i.pede; }) };
    }
    function formarComissao(s, agora) {
      var c = comissao(s);
      if (s.comissao || !c.pronta) return false;
      s.fundos -= c.custo; s.comissao = agora;
      return true;
    }

    /* ---- Três partidas em um lugar só. Partida antiga vira a primeira. ---- */
    function conta(e) {
      if (e && e.partidas) { e.partidas = e.partidas.map(function (s) { return s ? migrar(s) : null; }); return e; }
      return { v: 3, atual: 0, partidas: [e && e.v ? migrar(e) : null, null, null], convite: 0 };
    }

    return {
      ligar: function (x) { X = x; }, mult: mult, exclusiva: exclusiva, alegrar: alegrar, recrutar: recrutar, espera: espera, valorRifa: valorRifa, ocupaRifa: ocupaRifa, quantoAnima: quantoAnima, vezesHoje: vezesHoje, sorteio: sorteio, historico: historico,
      N: N, conta: conta, DIA: DIA, novo: novo, migrar: migrar, noite: noite, hora: hora, noites: noites, minutoDoDia: minutoDoDia, grupoPresente: grupoPresente, desgaste: desgaste, tarefasEm: tarefasEm, custoPanfletagem: custoPanfletagem, rifasIguais: rifasIguais, funciona: funciona, dormir: dormir, modelo: modelo, nivel: nivel, progressoNivel: progressoNivel, ganhoAcerto: ganhoAcerto, dia: dia, fase: fase, inspirado: inspirado,
      lugares: lugares, horasFora: horasFora, cotizacao: cotizacao, panfletagem: panfletagem, avancar: avancar, conversar: conversar,
      podeRifa: podeRifa, minutosRifa: minutosRifa, rifar: rifar, melhoria: melhoria, comprar: comprar, trecho: trecho, responder: responder,
      hoje: hoje, premio: premio, premiar: premiar, revisao: revisao, filaRevisao: filaRevisao, revisar: revisar, podeAssembleia: podeAssembleia, bibliotecaAberta: bibliotecaAberta,
      comissao: comissao, formarComissao: formarComissao,
      satisfacao: satisfacao, ocupados: ocupados, disponiveis: disponiveis, podePanfletar: podePanfletar, trocarIdentidade: trocarIdentidade, darCarta: darCarta
    };
  };
});

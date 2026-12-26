/* Luta de Classes: regras do Capítulo 1, sem tela nenhuma. Completa o motor.js (M). Os números ficam em numeros.json, em "cap1".
   Tudo o que é do capítulo fica em s.c1; enquanto ele não começa, nada aqui mexe na partida. */
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.Motor1 = fabrica();
})(this, function () {
  "use strict";
  var MIN = 60000;
  return function Motor1(M) {
    var N = M.N, C = N.cap1, COOP = ["fazenda", "madeireira", "metalurgica"], ORG = ["padaria", "mercado", "farmacia", "escola", "universidade", "escritorios"], DONO = ["padaria", "mercado", "farmacia"];
    var RECURSO = { fazenda: "alimentos", madeireira: "madeira", metalurgica: "metal" };

    function novo() {
      return { ini: 0, abertos: {}, up: {}, org: {}, tar: [], est: { alimentos: 0, madeira: 0, metal: 0, insumos: 0, cestas: 0, remedios: 0 }, coop: {}, aluguel: { dia: 0, comprada: 0 }, divida: 0, cafe: 0, form: 0, passiva: 0,
        sind: 0, mov: { secundarista: 0, universitario: 0 }, formados: 0, recl: [], prot: [], pref: { aprov: 20, campanha: 0, dia: 0, venceu: 0, leis: [], eleicoes: 0, forca: 0 }, fundo: 0, greve: null, vitorias: {}, neg: {}, racha: null, acolheu: -9, saiu: 0, auto: 1, defesa: 0, sinds: {}, mini: {}, bon: {}, v: 2, fim: 0 };
    }
    function comecar(s, agora) { if (s.c1) return false; s.c1 = novo(); s.c1.ini = agora; return true; }
    /* partidas começadas antes desta versão */
    function migrar(s) {
      var x = s.c1; x.sinds = x.sinds || {}; x.mini = x.mini || {}; x.bon = x.bon || {}; if (x.v >= 2) return; x.v = 2;
      COOP.forEach(function (l) { if (x.coop[l]) x.coop[l].gente = x.coop[l].gente.map(function (n) { return Math.max(0, n); }); });
      DONO.forEach(function (l) { if (x.org[l] && x.org[l].dono >= 3) x.org[l].dono = C.org.dono.length; });          /* quem já tinha convencido não perde */
      ORG.forEach(function (l) { if (x.vitorias[l]) x.sinds[l] = C.sindicato.passos; });
      if (x.greve && x.greve.l === "geral") { x.greve = null; x.vencer = 1; }
    }
    function aliado(s, l) { return !!s.c1 && org(s, l).dono >= C.org.dono.length; }                                   /* quem é dono ficou do lado do grupo */
    function aberto(s, l) { return !!(s.c1 && s.c1.abertos[l]); }
    function up(s, k) { return (s.c1 && s.c1.up[k]) || 0; }
    function limite(v, a, b) { return Math.max(a, Math.min(b, v)); }

    /* ---- Livro: 5 trechos do Prólogo e 18 blocos de 5 ---- */
    function pronto(s, n) { var t = s.trechos["t" + n]; return !!(t && t.pronto); }
    function bloco(s) {                                              /* bloco em que o grupo está: 1 a 18; 19 = livro terminado */
      for (var b = 1; b <= C.blocos; b++) for (var i = 1; i <= 5; i++) if (!pronto(s, b * 5 + i)) return b;
      return C.blocos + 1;
    }

    /* ---- Lugares ---- */
    function org(s, l) { return s.c1.org[l] || (s.c1.org[l] = { pct: 0, gente: {}, dono: 0 }); }
    function maisOrg(s, l, n) { var o = org(s, l); o.pct = limite(o.pct + n, 0, 100); return o.pct; }
    function pct(s, l) {                                             /* quanto do lugar está organizado, de 0 a 100 */
      if (!aberto(s, l)) return 0;
      if (l === "partido") return 100;
      if (COOP.indexOf(l) >= 0) { var k = s.c1.coop[l]; return k ? Math.min(100, 40 + (trabalhando(s, l) >= C.coop[l].gente ? 30 : 0) + up(s, C.coop[l].melhoria) * 6) : 0; }
      if (l === "prefeitura") return prefeituraOk(s) ? 100 : disputa(s) ? Math.round(Math.min(95, chance(s) * 0.95)) : Math.min(100, s.c1.pref.forca);
      return Math.round(org(s, l).pct);
    }
    /* ---- Um sindicato por local de trabalho: três passos, do jeito de cada linha ---- */
    function sindLocal(s, l) { return (s.c1 && s.c1.sinds[l]) || 0; }
    function temSind(s, l) { return l === "porto" ? s.c1.sind >= 100 : sindLocal(s, l) >= C.sindicato.passos; }
    function sindicatos(s) { return ORG.filter(function (l) { return temSind(s, l); }).length; }
    function completo(s, l) { return !!s.c1 && (l === "sindicato" ? s.c1.sind >= 100 : pct(s, l) >= 100); }
    function proximo(s) { return C.ordem.filter(function (l) { return !aberto(s, l); })[0] || null; }
    function maximo(k) { return N.melhorias[k] ? N.melhorias[k].custo.length : C.melhorias[k].custo.length; }
    function nivelDe(s, k) { return N.melhorias[k] ? s.up[k] : up(s, k); }
    /* o que falta para abrir um lugar */
    function condicoes(s, l) {
      var a = C.abre[l], b = bloco(s);
      var itens = [{ k: "bloco", tem: Math.min(b, a.bloco), pede: a.bloco }, { k: "militantes", tem: Math.floor(s.militantes), pede: a.militantes }, { k: "melhoria", q: a.melhoria, tem: nivelDe(s, a.melhoria), pede: maximo(a.melhoria) }], custo = precoLugar(s, l);
      if (custo) itens.push({ k: "fundos", tem: Math.floor(s.fundos), pede: custo });
      if (s.c1.divida > 0) itens.push({ k: "divida", tem: 0, pede: Math.ceil(s.c1.divida) });
      return { itens: itens, custo: custo, vez: proximo(s) === l, pronto: proximo(s) === l && itens.every(function (i) { return i.tem >= i.pede; }) };
    }
    function obras(s) { return (completo(s, "madeireira") ? 1 - C.vantagem.madeireira : 1); }          /* obras mais baratas */
    function precoLugar(s, l) { return l === "partido" ? C.sede.aluguel : C.coop[l] ? Math.round(C.coop[l].preco * obras(s)) : 0; }
    function abrir(s, l, agora) {
      var x = condicoes(s, l); if (!x.pronto) return false;
      s.fundos -= x.custo; s.c1.abertos[l] = agora;
      if (l === "partido") s.c1.aluguel.dia = M.dia(s, agora);
      if (C.coop[l]) s.c1.coop[l] = { gente: [0, 0, 0], salario: 1, destino: "estoque" };
      if (l === "prefeitura") s.c1.pref.dia = M.dia(s, agora) + C.pref.dias;
      return true;
    }

    /* ---- Melhorias do capítulo ---- */
    function melhoria(s, k) {
      var d = C.melhorias[k], n = up(s, k), max = n >= d.custo.length, x = { nome: d.nome, nivel: n, maximo: d.custo.length, custo: max ? null : Math.round(d.custo[n] * obras(s)), pede: max ? null : d.nivel[n] };
      x.madeira = max || !d.madeira ? 0 : d.madeira[n]; x.metal = max || !d.metal ? 0 : d.metal[n];
      x.obra = s.obras.filter(function (o) { return o.k === k; })[0] || null;
      x.falta = max ? "max" : x.obra ? "consulta" : M.nivel(s) < x.pede ? "nivel" : s.fundos < x.custo ? "fundos" : s.c1.est.madeira < x.madeira ? "madeira" : s.c1.est.metal < x.metal ? "metal" : "";
      return x;
    }
    function comprar(s, k, agora) {
      var x = melhoria(s, k); if (x.falta) return false;
      s.fundos -= x.custo; s.c1.est.madeira -= x.madeira; s.c1.est.metal -= x.metal;
      if (M.espera(s) && agora) { s.obras.push({ k: k, comeco: agora, fim: agora + M.espera(s) }); return "consulta"; }
      s.c1.up[k] = x.nivel + 1; return true;
    }
    function obraPronta(s, k) { if (s.c1 && C.melhorias[k]) s.c1.up[k] = Math.min(maximo(k), up(s, k) + 1); }

    /* ---- O que o capítulo muda nas contas do motor.js ---- */
    function lugares(s) { return aberto(s, "partido") ? C.sede.lugares[up(s, "tamanho")] : 0; }
    function lei(s, k) { return s.c1.pref.leis.indexOf(k) >= 0; }
    function bonus(s, campo) {
      if (!s.c1) return 1; var v = C.vantagem;
      if (campo === "consciencia") return 1 + up(s, "nucleo") * C.melhorias.nucleo.consciencia + (completo(s, "universidade") ? v.universidade : 0) + up(s, "movuni") * C.melhorias.movuni.consciencia;
      if (campo === "recrutamento") return 1 + (completo(s, "escola") ? v.escola : 0) + (s.c1.mov.secundarista >= 100 ? v.secundarista : 0) + (lei(s, "passe") ? 0.1 : 0) + extra(s, "recrutamento");
      if (campo === "cotizacao") return 1 + Object.keys(s.c1.vitorias).length * C.greve.conquista + (lei(s, "tarifa") ? 0.1 : 0) + sindicatos(s) * C.sindicato.cotizacao + extra(s, "cotizacao");
      return 1;
    }
    function tarefas(s, t) { return s.c1 ? s.c1.tar.filter(function (x) { return x.fim > t; }).length : 0; }
    function ocupados(s) { return !s.c1 ? 0 : s.c1.tar.reduce(function (n, x) { return n + x.n; }, 0) + COOP.reduce(function (n, l) { return n + trabalhando(s, l); }, 0) + s.c1.form; }
    function desgaste(s, k) {
      if (!s.c1) return []; var l = [], n = COOP.filter(function (x) { return trabalhando(s, x) > 0; }).length;
      if (n) l.push(["cooperativas", n * C.coop.cansa * k]);
      if (s.c1.greve) l.push(["greve", C.greve.cansa * k]);
      if (aberto(s, "partido")) l.push(["grande", s.militantes / C.grupo_grande]);
      if (lei(s, "creche")) l.push(["creche", -0.5]);
      return l;
    }
    function chao(s) { return s.c1 ? (aberto(s, "partido") ? 0 : N.satisfacao.insatisfeito) : null; }

    /* ---- Tarefas com hora para acabar ---- */
    function defT(k, s) { if (k === "reuniao") { var d = C.tarefas.reuniao; return { minutos: d.minutos, ocupa: d.ocupa, custo: d.custo, alegria: d.alegria, org: C.melhorias.reuniao.org[s ? up(s, "reuniao") : 0] }; } return k === "defesa" ? C.defesa.niveis[Math.min(C.defesa.niveis.length - 1, s ? defesa(s) : 0)] : C.tarefas[k]; }
    /* ---- Grupo de defesa: acúmulo de força para a greve geral. Quem vence pelo voto não tem ---- */
    function peloVoto(s) { return C.pref.governa.indexOf(s.modelo) >= 0; }
    function defesa(s) { return (s.c1 && s.c1.defesa) || 0; }
    function temDefesa(s) { return !!s.c1 && !peloVoto(s) && aberto(s, "partido") && completo(s, "sindicato"); }
    function custoT(s, k, l) {
      var d = defT(k, s), v = d.custo || 0;
      if (l === "farmacia" && (k === "campanha" || k === "posto") && aliado(s, "farmacia")) v = 0;     /* o dono convencido ajuda */
      return Math.round(v);
    }
    function minutosT(s, k, agora) { return defT(k, s).minutos * (M.inspirado(s, M.dia(s, agora)) ? N.inspiracao.tarefa_mais_rapida : 1) * (1 - Math.min(C.formados.maximo, Math.floor(s.c1.formados / C.formados.cada) * C.formados.mais_rapido)); }
    function podeT(s, k, l) {
      var d = defT(k, s);
      if (k === "defesa" && !temDefesa(s)) return "sindicato"; if (k === "defesa" && defesa(s) >= C.defesa.niveis.length) return "max";
      if (k === "sindloc") { if (bloco(s) < C.sindicato.bloco) return "bloco"; if (sindLocal(s, l) >= C.sindicato.passos) return "max"; if (pct(s, l) < C.sindicato.organizado) return "organizar"; }
      if (s.c1.tar.some(function (x) { return x.k === k && x.l === l; })) return "andamento";
      if (M.satisfacao(s) === "insatisfeito") return "satisfacao";
      if (M.disponiveis(s) < d.ocupa) return "ocupados";
      return s.fundos < custoT(s, k, l) ? "fundos" : "";
    }
    function tarefa(s, k, l, agora) {
      if (podeT(s, k, l)) return false; var x = { k: k, l: l, n: defT(k, s).ocupa, ini: agora, fim: agora + Math.round(minutosT(s, k, agora) * MIN) };
      s.fundos -= custoT(s, k, l); s.c1.tar.push(x); return x;
    }
    function cumprir(s, x, agora) {                                  /* o que cada tarefa deixa quando termina */
      var d = defT(x.k, s), p = s.c1.pref, ef = {};
      if (x.k === "defesa") { ef.antes = defesa(s); s.c1.defesa = Math.min(C.defesa.niveis.length, ef.antes + 1); ef.defesa = s.c1.defesa; }
      if (x.k === "sindloc") { ef.sindloc = s.c1.sinds[x.l] = Math.min(C.sindicato.passos, sindLocal(s, x.l) + 1); }
      if (d.org && x.l && ORG.indexOf(x.l) >= 0) { ef.org = d.org; maisOrg(s, x.l, d.org); }
      if (d.alegria) { ef.alegria = d.alegria; M.alegrar(s, d.alegria); }
      if (d.aprov) { ef.aprov = d.aprov; p.aprov = limite(p.aprov + d.aprov, 0, 100); }
      if (d.gente) ef.gente = M.recrutar(s, d.gente);
      if (d.consc) { ef.consc = d.consc; s.consciencia += d.consc; }
      if (d.remedios) { ef.remedios = d.remedios; s.c1.est.remedios += d.remedios; }
      if (d.formados) { ef.formados = d.formados; s.c1.formados += d.formados; }
      if (d.sind) { ef.sind = d.sind; s.c1.sind = limite(s.c1.sind + d.sind, 0, 100); }
      if (d.mov) { ef.mov = Math.round(d.passo * (d.mov === "universitario" ? 1 + 0.2 * up(s, "movuni") : 1)); ef.qual = d.mov; s.c1.mov[d.mov] = limite(s.c1.mov[d.mov] + ef.mov, 0, 100); }
      if (d.campanha) { ef.campanha = d.campanha; p.campanha = Math.min(40, p.campanha + d.campanha); if (M.modelo(s) && C.pref.tribuna.indexOf(s.modelo) >= 0) { ef.consc = 15; s.consciencia += 15; } }
      if (d.forca) { ef.forca = d.forca; p.forca = limite(p.forca + d.forca, 0, 100); }
      if (x.k === "mutirao") { s.c1.resolvidas = (s.c1.resolvidas || 0) + 1; if (C.pref.disputa.indexOf(s.modelo) < 0 && aberto(s, "prefeitura")) p.forca = limite(p.forca + 5, 0, 100); }
      return ef;
    }

    /* ---- Conversas nos lugares: quem é convencido entra no núcleo ---- */
    function conversar(s, l, i, pontos, max, agora, dono) {
      var quem = l + ":" + i, r = M.conversar(s, quem, pontos, max, agora, dono ? C.org.dono_convence : 0); if (!r) return null;
      if (r.resultado !== "sim") return r; var o;
      if (l === "sindicato") { s.c1.sind = limite(s.c1.sind + C.sindicato.conversa, 0, 100); r.mais = C.sindicato.conversa; }
      else if (dono) { o = org(s, l); o.dono = Math.min(C.org.dono.length, o.dono + 1); r.dono = o.dono; }
      else if (ORG.indexOf(l) >= 0) { o = org(s, l); r.mais = o.gente[i] ? C.org.de_novo : C.org.conversa; o.gente[i] = 1; maisOrg(s, l, r.mais); }
      return r;
    }
    function podeDono(s, l) { var o = org(s, l); return o.dono < C.org.dono.length && o.pct >= C.org.dono[o.dono]; }
    function nucleo(s, l) { return Object.keys(org(s, l).gente).length; }

    /* ---- Minijogos: tarefas de militância, uma vez por dia do jogo em cada lugar. A nota vai de 0 a 3 estrelas ---- */
    function extra(s, k) { var b = s.c1 && s.c1.bon[k]; return b ? b.v : 0; }                    /* bônus que dura alguns dias */
    function podeMini(s, id, l, t) { return !!s.c1 && s.c1.mini[id + ":" + l] !== M.dia(s, t); }
    function mini(s, id, l, nota, t) {
      if (!podeMini(s, id, l, t)) return null; var d = C.mini[id], n = limite(Math.round(nota), 0, 3), ef = {}, p = s.c1.pref; s.c1.mini[id + ":" + l] = M.dia(s, t); if (!n) return ef;
      function dura(k, v) { s.c1.bon[k] = { v: v * n, d: C.mini.dias }; ef.dias = C.mini.dias; return v * n; }
      if (d.org && ORG.indexOf(l) >= 0) { if (pct(s, l) < 100) { ef.org = d.org * n; maisOrg(s, l, ef.org); } else if (!d.consc) { ef.consc = 3 * n; s.consciencia += ef.consc; } }
      if (d.consc) { ef.consc = d.consc * n; s.consciencia += ef.consc; }
      if (d.gente) ef.gente = M.recrutar(s, d.gente * n);
      if (d.alegria) { ef.alegria = d.alegria * n; M.alegrar(s, ef.alegria); }
      if (d.secundarista && s.c1.mov.secundarista < 100) { ef.mov = d.secundarista * n; ef.qual = "secundarista"; s.c1.mov.secundarista = limite(s.c1.mov.secundarista + ef.mov, 0, 100); }
      if (d.aprov) { ef.aprov = d.aprov * n; p.aprov = limite(p.aprov + ef.aprov, 0, 100); }
      if (d.forca && !disputa(s) && p.forca < 100) { ef.forca = d.forca * n; p.forca = limite(p.forca + ef.forca, 0, 100); }
      if (d.producao) ef.producao = dura("producao_" + l, d.producao); if (d.recrutamento) ef.recrutamento = dura("recrutamento", d.recrutamento); if (d.cotizacao) ef.cotizacao = dura("cotizacao", d.cotizacao);
      return ef;
    }

    /* ---- Reclamações: aparecem nos lugares, o grupo recolhe e resolve ---- */
    function recolher(s, l) { var n = 0; s.c1.recl.forEach(function (x) { if (x.l === l && !x.pego) { x.pego = 1; n++; } }); return n; }
    function naUrna(s, l) { return s.c1.recl.filter(function (x) { return x.l === l && !x.pego; }).length; }
    function recolhidas(s) { return s.c1.recl.filter(function (x) { return x.pego; }); }
    function mutirao(s, agora) { var r = recolhidas(s)[0]; if (!r || podeT(s, "mutirao", r.l)) return false; tarefa(s, "mutirao", r.l, agora); s.c1.recl.splice(s.c1.recl.indexOf(r), 1); return r; }
    function protocolar(s, agora) { var r = recolhidas(s)[0]; if (!r || !aberto(s, "prefeitura") || s.c1.prot.length >= 3) return false; s.c1.recl.splice(s.c1.recl.indexOf(r), 1); s.c1.prot.push({ l: r.l, i: r.i, dia: M.dia(s, agora) + C.pref.resposta }); return r; }

    /* ---- Cooperativas: um sistema só ---- */
    function trabalhando(s, l) { var k = s.c1 && s.c1.coop[l]; return k ? k.gente[0] + k.gente[1] + k.gente[2] : 0; }
    function vagas(s, l) { return C.coop[l].gente * (1 + up(s, C.coop[l].melhoria)); }
    function equilibrio(g) { var t = g[0] + g[1] + g[2]; return t ? 0.4 + 0.6 * Math.min(g[0], g[1], g[2]) / (t / 3) : 0; }
    function producao(s, l) {
      var k = s.c1.coop[l]; if (!k) return 0;
      return Math.floor(trabalhando(s, l) * C.coop[l].rende * equilibrio(k.gente) * (1 + 0.15 * up(s, C.coop[l].melhoria)) * C.coop.salarios[k.salario].rende * (completo(s, "metalurgica") ? 1 + C.vantagem.metalurgica : 1) * (1 + extra(s, "producao_" + l)) + 1e-9);
    }
    function precisaInsumos(s, l) { return Math.ceil(trabalhando(s, l) / C.coop.pessoas_por_insumo); }
    function folhaDePagamento(s, l) { var k = s.c1.coop[l]; return s.modelo === "zapatista" ? 0 : Math.round(trabalhando(s, l) * C.coop.salarios[k.salario].paga); }
    function parte(s) { return s.modelo === "zapatista" ? C.coop.parte_zapatista : 0; }      /* no lugar do salário, uma parte da produção */
    function distribuir(s, l, i, n) {
      var k = s.c1.coop[l]; n = n < 0 ? Math.max(n, -Math.max(0, k.gente[i])) : Math.max(0, Math.min(n, vagas(s, l) - trabalhando(s, l), M.disponiveis(s)));
      if (n > 0 && M.satisfacao(s) === "insatisfeito") return 0;
      k.gente[i] += n; return n;
    }
    function destinos(l) { return l === "fazenda" ? ["vender", "cafe", "cestas", "estoque"] : ["vender", "estoque"]; }

    /* ---- Mercado ---- */
    function venda(s, rec) { return C.precos[rec] * (1 + up(s, "banca") * C.melhorias.banca.vende) * (completo(s, "mercado") ? 1 + C.vantagem.mercado : 1); }
    /* comprar custa sempre mais do que vender: quem só revende não ganha nada */
    function compra(s, rec) { var v = precoCompra(s, rec); return rec === "insumos" ? v : Math.max(v, venda(s, rec) * 1.1); }
    function precoCompra(s, rec) { return C.precos[rec] * (completo(s, "mercado") ? 1 - C.vantagem.mercado : 1) * (aliado(s, "mercado") ? 0.9 : 1) * (s.modelo === "social-democrata" ? 1 - up(s, "banca") * C.melhorias.banca.consumo : 1); }
    function vender(s, rec, n) { n = Math.min(n, Math.floor(s.c1.est[rec])); if (n <= 0) return 0; var v = Math.round(n * venda(s, rec)); s.c1.est[rec] -= n; s.fundos += v; s.total.arrecadado += v; return v; }
    function comprarItem(s, rec, n) { var v = Math.ceil(n * compra(s, rec)); if (s.fundos < v) return false; s.fundos -= v; s.c1.est[rec] += n; return v; }
    function banca(s) { return up(s, "banca") * C.banca_por_dia; }           /* doces e artesanato, a cada amanhecer */
    function cesta(s, n) { n = Math.min(n, Math.floor(s.c1.est.alimentos / C.alimentos_por_cesta)); if (n <= 0) return 0; s.c1.est.alimentos -= n * C.alimentos_por_cesta; s.c1.est.cestas += n; return n; }

    /* ---- Café da manhã, acolhimento e formações ---- */
    function custoCafe(s) { return Math.round(s.militantes * C.cafe.por_pessoa * (completo(s, "padaria") ? 1 - C.vantagem.padaria : 1) * (aliado(s, "padaria") ? 0.85 : 1) * (lei(s, "restaurante") ? 0.8 : 1)); }
    function alegriaCafe(s) { return C.cafe.alegria + up(s, "cafe") * C.melhorias.cafe.alegria; }
    function podeAcolher(s, t) { return aberto(s, "partido") && s.felicidade < N.satisfacao.incomodado && M.dia(s, t) > s.c1.acolheu; }
    function acolher(s, t) { if (!podeAcolher(s, t)) return 0; var a = s.felicidade; s.c1.acolheu = M.dia(s, t); s.felicidade = Math.max(a + 5, C.sede.acolhe); return Math.round(s.felicidade - a); }
    function vagasForm(s) { return up(s, "turmas") * C.formacao.vagas; }
    function enviar(s, n) { n = limite(n, 0, vagasForm(s)); if (n > s.c1.form) n = Math.min(n, s.c1.form + M.disponiveis(s)); s.c1.form = n; return n; }
    function porHora(s) {                                            /* Consciência passiva: no máximo 1 ponto por hora de verdade */
      if (!s.c1) return 0; var v = vagasForm(s);
      return Math.min(1, v ? up(s, "turmas") * C.formacao.por_hora * s.c1.form / v : 0);
    }

    /* ---- Aluguel ---- */
    function faltaAluguel(s, t) { return s.c1.aluguel.comprada ? null : Math.max(0, s.c1.aluguel.dia + C.sede.dias - M.dia(s, t)); }
    function comprarSede(s) { var v = Math.round(C.sede.compra * obras(s)); if (s.c1.aluguel.comprada || s.fundos < v || s.c1.divida > 0) return false; s.fundos -= v; s.c1.aluguel.comprada = 1; return true; }
    function precoSede(s) { return Math.round(C.sede.compra * obras(s)); }
    function quitar(s) { var v = Math.min(Math.floor(s.fundos), Math.ceil(s.c1.divida)); s.fundos -= v; s.c1.divida = Math.max(0, s.c1.divida - v); return v; }

    /* ---- Prefeitura ---- */
    function disputa(s) { return C.pref.disputa.indexOf(s.modelo) >= 0; }
    function feitos(s) { return C.ordem.filter(function (l) { return l !== "prefeitura" && l !== "partido" && aberto(s, l) && pct(s, l) >= 100; }).length; }
    function chance(s) { return Math.round(Math.min(100, s.c1.pref.aprov * 0.45 + s.c1.pref.campanha + feitos(s) * 3 + M.nivel(s) * 0.5 + Math.min(10, s.militantes / 100))); }   /* 60 ou mais: vence */
    function prefeituraOk(s) { return disputa(s) ? s.c1.pref.venceu > 0 : s.c1.pref.forca >= 100; }
    function criarLei(s, k) { var p = s.c1.pref; if (!p.vagaLei || p.leis.indexOf(k) >= 0) return false; p.vagaLei--; p.leis.push(k); return true; }

    /* ---- Negociação e greve ---- */
    function forca(s, l) { return Math.round(Math.min(100, (l === "porto" ? s.c1.sind : pct(s, l)) * 0.5 + s.c1.sind * 0.15 + Object.keys(s.c1.vitorias).length * 5 + M.exclusiva(s, "acordo") * 100 + Math.min(15, s.c1.fundo / 4000))); }
    function negociar(s, l, t) {                                      /* sem greve, a empresa adia, oferece pouco ou recusa */
      var d = M.dia(s, t), n = s.c1.neg[l]; if (n && d < n.dia) return null;
      var f = forca(s, l), r = f >= 65 ? "pouco" : f >= 40 ? "adia" : "recusa"; s.c1.neg[l] = { dia: d + 2, r: r, vezes: (n ? n.vezes : 0) + 1 };
      if (r === "pouco") { var v = Math.round(s.militantes * 3 * (1 + M.exclusiva(s, "acordo"))); s.fundos += v; s.total.arrecadado += v; s.c1.neg[l].ganho = v; }
      return s.c1.neg[l];
    }
    function custoGreve(s, l) {                                      /* por dia parado */
      var g = C.greve, v = l === "geral" ? g.geral.custo : g.custo;
      return Math.round(v * (completo(s, "sindicato") ? 1 - C.vantagem.sindicato : 1) * (1 - M.exclusiva(s, "greve")) * (s.c1.pref.aprov >= 70 ? 1 - C.vantagem.prefeitura : 1) * (aliado(s, "padaria") ? 0.95 : 1));
    }
    function diasGreve(l) { return l === "geral" ? C.greve.geral.dias : C.greve.dias; }
    function podeGreve(s, l) {
      if (!aberto(s, "escritorios")) return "escritorios"; if (s.c1.greve) return "andamento"; if (s.c1.vitorias[l]) return "feita";
      if (l !== "porto" && pct(s, l) < 100) return "organizar"; if (!temSind(s, l)) return "sindicato";
      if (M.satisfacao(s) === "insatisfeito") return "satisfacao";
      return s.c1.fundo < custoGreve(s, l) * diasGreve(l) * 0.5 ? "fundo" : "";
    }
    function guardar(s, n) { n = Math.min(n, Math.floor(s.fundos)); if (n <= 0) return 0; s.fundos -= n; s.c1.fundo += n; return n; }
    /* A etapa final não faz esperar: juntou tudo, a cidade para (ou vota) e o capítulo termina */
    function etapaFinal(s) {
      if (!geral(s).pronta) return false; var e = s.c1.est, ge = C.greve.geral;
      if (!peloVoto(s)) { s.c1.fundo = Math.max(0, s.c1.fundo - custoGreve(s, "geral") * ge.dias); e.cestas = Math.max(0, e.cestas - ge.cestas); e.remedios = Math.max(0, e.remedios - ge.remedios); }
      s.c1.vencer = 1; M.alegrar(s, 40); return true;
    }
    function parar(s, l, t) { if (l === "geral") return etapaFinal(s); if (podeGreve(s, l)) return false; s.c1.greve = { l: l, dia: 0, total: diasGreve(l), ini: t, cestas: 0 }; return true; }
    function equipes(s) { return COOP.filter(function (l) { return aberto(s, l) && trabalhando(s, l) >= C.coop[l].gente; }).length; }
    function geral(s) {                                              /* tudo o que a etapa final pede: greve geral ou, para quem vence pelo voto, a eleição da maioria */
      var g = C.greve.geral, voto = peloVoto(s), falta = C.ordem.filter(function (l) { return pct(s, l) < 100; });
      var itens = [["livro", Math.min(C.blocos, bloco(s) - 1), C.blocos], ["consciencia", M.nivel(s), N.consciencia.niveis.length], ["lugares", C.ordem.length - falta.length, C.ordem.length], ["sindicato", Math.round(s.c1.sind), 100], ["sindicatos", sindicatos(s), ORG.length],
        ["secundarista", Math.round(s.c1.mov.secundarista), 100], ["universitario", Math.round(s.c1.mov.universitario), 100], ["sede", up(s, "tamanho"), maximo("tamanho")], ["militantes", Math.floor(s.militantes), g.militantes],
        ["fundo", Math.floor(s.c1.fundo), custoGreve(s, "geral") * g.dias]].concat(voto ? [["acordos", Object.keys(s.c1.vitorias).length, C.maioria.acordos], ["equipes", equipes(s), COOP.length]].concat(COOP.map(function (l) { return [RECURSO[l], Math.floor(s.c1.est[RECURSO[l]]), C.maioria.estoque]; }))
        : [["cestas", Math.floor(s.c1.est.cestas), g.cestas], ["remedios", Math.floor(s.c1.est.remedios), g.remedios], ["defesa", defesa(s), C.defesa.niveis.length]]).map(function (x) { return { k: x[0], tem: x[1], pede: x[2] }; });
      return { itens: itens, falta: falta, pronta: aberto(s, "escritorios") && !s.c1.greve && !s.c1.fim && !s.c1.vencer && itens.every(function (i) { return i.tem >= i.pede; }) };
    }

    /* ---- Passagem do tempo ---- */
    /* chamada a cada amanhecer, por motor.js. "fechado": o jogo estava fechado; "parou": satisfação no chão, tarefas paradas */
    function amanhecer(s, k, r, fechado, parou) {
      if (!s.c1) return; var x = s.c1, ev = r.c1 = r.c1 || [], antes = s.fundos, insp = M.inspirado(s, k - 1) ? N.inspiracao.multiplicador : 1;
      function ganha(v) { v = Math.round(v); s.fundos += v; s.total.arrecadado += v; return v; }
      r.coop = r.coop || 0; r.salarios = r.salarios || 0;
      if (aberto(s, "mercado") && banca(s)) r.banca = (r.banca || 0) + ganha(banca(s) * insp);
      var anda = !parou && M.satisfacao(s) !== "insatisfeito";
      if (x.greve) greveAmanhece(s, k, ev);
      COOP.forEach(function (l) {
        var q = x.coop[l], n = trabalhando(s, l); if (!q || !n || !anda) return;
        var p = producao(s, l), ins = precisaInsumos(s, l), folha = folhaDePagamento(s, l), rec = RECURSO[l];
        if (x.auto && aberto(s, "mercado") && x.est.insumos < ins) { var pg = comprarItem(s, "insumos", ins); if (pg) r.insumos = (r.insumos || 0) + pg; }
        if (x.est.insumos >= ins) x.est.insumos -= ins; else { p = Math.floor(p * (0.5 + 0.5 * x.est.insumos / ins)); x.est.insumos = 0; r.semInsumo = true; }
        if (s.fundos < folha) { folha = Math.floor(s.fundos); s.felicidade = Math.max(0, s.felicidade - 3); r.semSalario = true; }
        s.fundos -= folha; r.salarios += folha; s.felicidade = limite(s.felicidade + C.coop.salarios[q.salario].alegria, 0, 100);
        p = Math.round(p * (1 - parte(s))); r.prod = r.prod || {}; r.prod[rec] = (r.prod[rec] || 0) + p;
        if (q.destino === "vender") r.coop += ganha(p * venda(s, rec));
        else if (q.destino === "cestas") { x.est.alimentos += p; r.cestas = (r.cestas || 0) + cesta(s, 1e9); }
        else x.est[rec] += p;
      });
      Object.keys(x.bon).forEach(function (b) { if (--x.bon[b].d <= 0) delete x.bon[b]; });
      if (x.cafe && aberto(s, "padaria")) {
        var custo = custoCafe(s), f = x.coop.fazenda, come = f && f.destino === "cafe" ? Math.min(x.est.alimentos, Math.ceil(custo / C.precos.alimentos)) : 0;
        custo = Math.max(0, Math.round(custo - come * C.precos.alimentos));
        if (s.fundos >= custo) { x.est.alimentos -= come; s.fundos -= custo; r.cafe = (r.cafe || 0) + custo; M.alegrar(s, alegriaCafe(s)); } else { x.cafe = 0; ev.push({ t: "cafe_parou" }); }
      }
      if (aberto(s, "partido") && !x.aluguel.comprada && k - x.aluguel.dia >= C.sede.dias) {
        x.aluguel.dia = k; var v = C.sede.aluguel, pago = Math.min(v, Math.max(0, Math.floor(s.fundos))); s.fundos -= pago;
        if (pago < v) { x.divida += v - pago; ev.push({ t: "divida", v: v - pago }); } else r.aluguel = (r.aluguel || 0) + v;
      }
      if (x.divida > 0) { var entrou = Math.max(0, s.fundos - antes) + (r.ganhoDia || 0), q = Math.min(x.divida, Math.floor(entrou * C.sede.desconto), Math.floor(s.fundos)); if (q > 0) { s.fundos -= q; x.divida -= q; r.quitado = (r.quitado || 0) + q; if (x.divida <= 0) ev.push({ t: "divida_paga" }); } }
      ["padaria", "mercado", "farmacia", "escola", "universidade"].forEach(function (l, i) {
        if (!aberto(s, l) || naUrna(s, l) >= 2 || x.recl.length >= 12 || M.sorteio(s.semente + 77 * (i + 1), k) > C.reclamacao) return;
        x.recl.push({ l: l, i: Math.floor(M.sorteio(s.semente + 131 * (i + 1), k) * 1000) });
      });
      x.prot = x.prot.filter(function (q) {                           /* resposta da prefeitura */
        if (k < q.dia) return true; var ok = M.sorteio(s.semente + 9 + q.i, k) * 100 < 35 + chance(s) * 0.5 + (x.pref.venceu ? 20 : 0);
        x.pref.aprov = limite(x.pref.aprov + (ok ? 4 : -2), 0, 100); if (ok) maisOrg(s, q.l, 5); ev.push({ t: ok ? "resolvida" : "arquivada", l: q.l, i: q.i }); return false;
      });
      if (aberto(s, "prefeitura")) {
        x.pref.aprov = limite(x.pref.aprov + (feitos(s) * 5 + 20 - x.pref.aprov) * 0.03, 0, 100);
        if (k >= x.pref.dia) { x.pref.dia = k + C.pref.dias; x.pref.eleicoes++; if (disputa(s)) { var ch = chance(s), ven = x.pref.campanha > 0 && ch >= C.pref.vence; if (ven) { x.pref.venceu++; if (C.pref.governa.indexOf(s.modelo) >= 0) x.pref.vagaLei = (x.pref.vagaLei || 0) + 1; else s.consciencia += C.pref.mandato; } ev.push({ t: x.pref.campanha > 0 ? ven ? "venceu" : "perdeu" : "sem_campanha", v: ch }); x.pref.campanha = 0; } else ev.push({ t: "eleicao_fora" }); }
      }
      if (!fechado && !x.vencer && aberto(s, "partido")) {                          /* com o jogo fechado, ninguém sai nem racha */
        if (s.felicidade < C.crise.racha && !x.racha && s.militantes >= 20 && M.sorteio(s.semente + 5, k) < 0.5) { var g = Math.floor(s.militantes * C.crise.racha_leva); s.militantes -= g; x.racha = { gente: g, conversas: 0 }; ajusta(s); ev.push({ t: "racha", v: g }); }
        else if (s.felicidade < C.crise.saida && s.militantes > 10) { var q2 = Math.max(1, Math.round(s.militantes * C.crise.sai_por_dia)); s.militantes -= q2; x.saiu += q2; ajusta(s); ev.push({ t: "saida", v: q2 }); }
      }
    }
    /* se saiu gente, solta quem estava nas cooperativas e na formação até a conta fechar */
    function ajusta(s) {
      var sobra = M.ocupados(s) - Math.floor(s.militantes), i = 0; if (sobra <= 0) return;
      var n = Math.min(sobra, s.c1.form); s.c1.form -= n; sobra -= n;
      while (sobra > 0 && i++ < 5000) { var l = COOP.filter(function (x) { return trabalhando(s, x) > 0; })[0]; if (!l) break; var g = s.c1.coop[l].gente; g[g.indexOf(Math.max.apply(null, g))]--; sobra--; }
      if (sobra > 0) s.panfletagem = false;
    }
    function greveAmanhece(s, k, ev) {
      var g = s.c1.greve, v = custoGreve(s, g.l), e = s.c1.est, ces = Math.min(Math.floor(e.cestas), C.greve.cestas);
      v = Math.round(v * (1 - ces / C.greve.cestas * 0.3)); e.cestas -= ces; if (e.remedios >= 1) { e.remedios--; v = Math.round(v * (completo(s, "farmacia") ? 1 - C.vantagem.farmacia : 0.95)); }
      if (s.c1.fundo < v) { s.c1.greve = null; ev.push({ t: "greve_volta", l: g.l, v: g.dia }); return; }      /* o fundo acabou: volta sem perder nada */
      s.c1.fundo -= v; g.dia++; ev.push({ t: "greve_dia", l: g.l, v: g.dia, de: g.total });
      if (g.dia < g.total) return;
      s.c1.greve = null;
      s.c1.vitorias[g.l] = k; M.alegrar(s, 15); if (g.l === "escritorios") maisOrg(s, "escritorios", 20); s.c1.pref.aprov = limite(s.c1.pref.aprov + 6, 0, 100); if (!disputa(s)) s.c1.pref.forca = limite(s.c1.pref.forca + 10, 0, 100); ev.push({ t: "greve_vence", l: g.l });
    }
    /* chamada uma vez por passagem de tempo: Consciência passiva e tarefas que terminaram */
    function passar(s, fim, agora, r, fechado) {
      if (!s.c1) return; var x = s.c1, dt = Math.max(0, fim - s.ultimo), anda = !(fechado && s.felicidade <= N.satisfacao.insatisfeito);
      x.passiva += porHora(s) * dt / (60 * MIN); var n = Math.floor(x.passiva + 1e-9);
      if (n > 0) { x.passiva -= n; s.consciencia += n; r.passiva = (r.passiva || 0) + n; }
      r.tarefas = [];
      if (anda) x.tar = x.tar.filter(function (t) { if (t.fim > agora) return true; r.tarefas.push({ k: t.k, l: t.l, ef: cumprir(s, t, agora) }); return false; });
    }

    /* ---- Racha: reconquista-se com conversa e com o grupo satisfeito ---- */
    function reconquistar(s, sim) {
      var q = s.c1.racha; if (!q) return null; if (sim) q.conversas++;
      if (q.conversas >= C.crise.conversas && s.felicidade > N.satisfacao.incomodado) { var n = M.recrutar(s, q.gente); s.c1.racha = null; return { voltou: n }; }
      return { voltou: 0, conversas: q.conversas };
    }
    function terminar(s, agora) { if (!s.c1 || !s.c1.vencer || s.c1.fim) return false; s.c1.fim = agora; return true; }

    var X = { mini: mini, podeMini: podeMini, extra: extra, migrar: migrar, aliado: aliado, sindLocal: sindLocal, temSind: temSind, sindicatos: sindicatos, C: C, COOP: COOP, ORG: ORG, DONO: DONO, RECURSO: RECURSO, comecar: comecar, aberto: aberto, up: up, bloco: bloco, org: org, pct: pct, completo: completo, proximo: proximo, condicoes: condicoes, abrir: abrir, melhoria: melhoria, comprar: comprar, obraPronta: obraPronta, precoLugar: precoLugar,
      lugares: lugares, bonus: bonus, tarefas: tarefas, ocupados: ocupados, desgaste: desgaste, chao: chao, custoT: custoT, minutosT: minutosT, podeT: podeT, tarefa: tarefa, conversar: conversar, podeDono: podeDono, nucleo: nucleo, recolher: recolher, naUrna: naUrna, recolhidas: recolhidas, mutirao: mutirao, protocolar: protocolar,
      defT: defT, peloVoto: peloVoto, defesa: defesa, temDefesa: temDefesa, trabalhando: trabalhando, vagas: vagas, equilibrio: equilibrio, producao: producao, precisaInsumos: precisaInsumos, folhaDePagamento: folhaDePagamento, parte: parte, distribuir: distribuir, destinos: destinos, venda: venda, compra: compra, vender: vender, comprarItem: comprarItem, banca: banca, cesta: cesta,
      custoCafe: custoCafe, alegriaCafe: alegriaCafe, podeAcolher: podeAcolher, acolher: acolher, vagasForm: vagasForm, enviar: enviar, porHora: porHora, faltaAluguel: faltaAluguel, comprarSede: comprarSede, precoSede: precoSede, quitar: quitar, disputa: disputa, chance: chance, prefeituraOk: prefeituraOk, criarLei: criarLei, feitos: feitos,
      forca: forca, negociar: negociar, custoGreve: custoGreve, diasGreve: diasGreve, podeGreve: podeGreve, guardar: guardar, parar: parar, geral: geral, amanhecer: amanhecer, passar: passar, reconquistar: reconquistar, terminar: terminar, maximo: maximo, nivelDe: nivelDe };
    M.ligar(X); return X;
  };
});

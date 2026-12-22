/* Boneco do jogo "Luta de Classes": corpo inteiro, de frente, em SVG. JavaScript puro, sem dependências.
 *   Boneco.svg(conf, {busto, sombra})   -> texto "<svg ...>"
 *   Boneco.sortear()                    -> conf aleatória
 *   Boneco.CATEGORIAS / Boneco.PADRAO
 * Centro x=200, chão y=580, queixo y=149. A cabeça é desenhada com topo em y=46 e ampliada 1,14x.
 *
 * COMO AMPLIAR (roupa nova): acrescente {id, nome} em CATEGORIAS e o desenho com o mesmo id na
 * tabela da peça (CABELO, BARBA, BLUSA, PALETO, SOBRETUDO, CALCA, TENIS, ACESSORIO...).
 * Roupas são geradas a partir das medidas do corpo (objeto g), então servem nos 4 corpos. */
(function (raiz) {
'use strict';

/* ================================================================ catálogo */
var CORES_CABELO = ['#1c1214', '#3b2219', '#6b3f25', '#9c6b3c', '#d9ab5f', '#b5491f', '#8e8690', '#ece7ee', '#9b1228', '#5a1f82', '#1f5f9e', '#e0568c'];
var CORES_ROUPA = ['#9b1228', '#5a1f82', '#f5c400', '#2d6cae', '#1a8d4f', '#fff3bd', '#f4f0f5', '#2a2430', '#6e4a55', '#e96a2c', '#e0568c', '#1d3557'];
var CORES_SOCIAL = ['#2a2430', '#1d3557', '#4a3a52', '#8f1024', '#5b4636', '#8c8490', '#c8ad7f', '#3f5c46', '#5a1f82', '#f1e9d8'];
var CORES_CALCA = ['#2f4f7f', '#27334d', '#2a2430', '#5b4636', '#b89968', '#5c6b45', '#8c8490', '#9b1228', '#5a1f82', '#e8e0d0'];
var CORES_CALCADO = ['#f4f0f5', '#2a2430', '#9b1228', '#f5c400', '#5a1f82', '#2d6cae', '#7a4a28', '#1a8d4f'];
var CORES_MAQ = ['#c2123a', '#9b1228', '#e0568c', '#7a2a5a', '#5a1f82', '#2d6cae', '#1a8d4f', '#f5c400', '#1c1214'];
var CORES_OLHO = ['#3a1a10', '#6b3a1c', '#8a6a2a', '#3f7a4a', '#3f6f9e', '#6d6a78'];
var PELES = {p1: '#ffe0c8', p2: '#f6c6a4', p3: '#e8ab82', p4: '#d2956a', p5: '#bb7a4e', p6: '#9c5f3c', p7: '#7a4630', p8: '#5d3526', p9: '#42241b'};

function itens(s) { return s.split('|').map(function (t) { var p = t.split(':'); return {id: p[0], nome: p[1]}; }); }

var CATEGORIAS = [
  {id: 'corpo', nome: 'Corpo', itens: itens('magro:Magro|medio:Médio|forte:Forte|gordo:Gordo')},
  {id: 'pele', nome: 'Tom de pele', itens: itens('p1:Tom 1|p2:Tom 2|p3:Tom 3|p4:Tom 4|p5:Tom 5|p6:Tom 6|p7:Tom 7|p8:Tom 8|p9:Tom 9')},
  {id: 'rosto', nome: 'Rosto', itens: itens('oval:Oval|redondo:Redondo|quadrado:Quadrado|coracao:Coração|comprido:Comprido'), cores: CORES_OLHO},
  {id: 'cabelo', nome: 'Cabelo', itens: itens('careca:Careca|raspado:Raspado|curto:Curto|social:Repartido de lado|topete:Topete|franja:Franja|moicano:Moicano|cacheado:Cacheado curto|crespo:Crespo curto|black:Black power|puffs:Dois coques crespos|trancas:Tranças longas|nago:Tranças nagô|dreads:Dreads|coque:Coque|rabo:Rabo de cavalo|chanel:Chanel|longo:Longo liso|ondulado:Longo ondulado|cacheadoLongo:Cacheado longo'), cores: CORES_CABELO},
  {id: 'barba', nome: 'Barba e bigode', itens: itens('nenhum:Nenhum|porfazer:Por fazer|bigode:Bigode|guidao:Bigode guidão|cavanhaque:Cavanhaque|costeletas:Costeletas|curta:Barba curta|cheia:Barba cheia|longa:Barba longa'), cores: CORES_CABELO},
  {id: 'maquiagem', nome: 'Maquiagem', itens: itens('nenhum:Nenhuma|blush:Blush|batom:Batom|delineado:Delineado|sombra:Sombra|completa:Completa|glitter:Brilho|luta:Pintura de luta'), cores: CORES_MAQ},
  {id: 'acessorios', nome: 'Acessórios', multi: true, itens: itens('nenhum:Nenhum|oculosRedondo:Óculos redondo|oculosQuadrado:Óculos quadrado|oculosEscuro:Óculos escuro|bone:Boné|boina:Boina|gorro:Gorro|chapeu:Chapéu|capacete:Capacete|faixa:Faixa na cabeça|lenco:Lenço no pescoço|argolas:Brinco de argola|brinco:Brinco de ponto|piercing:Piercing|broche:Broche do pinhão|fones:Fones|megafone:Megafone'), cores: CORES_ROUPA},
  {id: 'blusa', nome: 'Blusa', itens: itens('camiseta:Camiseta|listrada:Camiseta listrada|pinhao:Camiseta do pinhão|regata:Regata|camisa:Camisa social|gravata:Camisa com gravata|polo:Polo|gola:Gola alta|moletom:Moletom com capuz'), cores: CORES_ROUPA},
  {id: 'paleto', nome: 'Paletó', itens: itens('nenhum:Nenhum|social:Paletó social|trespassado:Trespassado|aberto:Blazer aberto|xadrez:Paletó xadrez|colete:Colete|refletivo:Colete refletivo'), cores: CORES_SOCIAL},
  {id: 'sobretudo', nome: 'Sobretudo', itens: itens('nenhum:Nenhum|longo:Sobretudo longo|trench:Capa com cinto|chuva:Capa de chuva|cardiga:Cardigã longo'), cores: CORES_SOCIAL},
  {id: 'calca', nome: 'Calça e saia', itens: itens('jeans:Jeans|social:Calça social|cargo:Cargo|moletom:Moletom|jardineira:Jardineira|bermuda:Bermuda|saia:Saia curta|saiaLonga:Saia longa'), cores: CORES_CALCA},
  {id: 'tenis', nome: 'Calçado', itens: itens('tenis:Tênis|canoAlto:Tênis cano alto|bota:Bota de trabalho|social:Sapato social|sapatilha:Sapatilha|chinelo:Chinelo'), cores: CORES_CALCADO}
];

var PADRAO = {corpo: 'medio', pele: 'p4', rosto: 'oval', rostoCor: '#3a1a10', cabelo: 'curto', cabeloCor: '#1c1214',
  barba: 'nenhum', maquiagem: 'nenhum', maquiagemCor: '#c2123a', acessorios: [], acessoriosCor: '#9b1228',
  blusa: 'camiseta', blusaCor: '#9b1228', paleto: 'nenhum', paletoCor: '#2a2430', sobretudo: 'nenhum', sobretudoCor: '#5b4636',
  calca: 'jeans', calcaCor: '#2f4f7f', tenis: 'tenis', tenisCor: '#f4f0f5'};
/* barbaCor não está no padrão de propósito: sem escolha, a barba usa a cor do cabelo. */

/* ================================================================ base de desenho */
function hex2(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function mix(a, b, t) { var x = hex2(a), y = hex2(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); }
function esc(c, t) { return mix(c, '#1b0a25', t == null ? .25 : t); }
function cla(c, t) { return mix(c, '#fff6e6', t == null ? .25 : t); }
function n(v) { return Math.round(v * 10) / 10; }

var cont = 0;
function Tela() {
  var t = this;
  t.p = 'bn' + (++cont) + Math.floor(Math.random() * 1e6).toString(36) + '-';
  t.k = 0;
  t.defs = '';
  t.memo = {};
  [2, 4, 8].forEach(function (s) {
    t.defs += '<filter id="' + t.p + 'f' + s + '" filterUnits="userSpaceOnUse" x="-20" y="-40" width="440" height="660"><feGaussianBlur stdDeviation="' + s + '"/></filter>';
  });
}
Tela.prototype.id = function () { return this.p + (++this.k); };
Tela.prototype.lin = function (x0, y0, x1, y1, stops) {
  var i = this.id();
  this.defs += '<linearGradient id="' + i + '" gradientUnits="userSpaceOnUse" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '">' +
    stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>';
  return 'url(#' + i + ')';
};
Tela.prototype.pano = function (c) {
  return this.memo[c] || (this.memo[c] = this.lin(130, 150, 290, 520, [[0, cla(c, .14)], [.45, c], [1, esc(c, .28)]]));
};
Tela.prototype.clip = function (d) {
  var i = this.id();
  this.defs += '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>';
  return 'clip-path="url(#' + i + ')"';
};
Tela.prototype.blur = function (k, s, op) { return '<g filter="url(#' + this.p + 'f' + k + ')" opacity="' + (op == null ? 1 : op) + '">' + s + '</g>'; };

function P(d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x ? ' ' + x : '') + '/>'; }
function S(d, w, c, op, x) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (op != null && op !== 1 ? ' opacity="' + op + '"' : '') + (x ? ' ' + x : '') + '/>'; }
function E(x, y, rx, ry, f, ex) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '" fill="' + f + '"' + (ex ? ' ' + ex : '') + '/>'; }
function G(nome, s, t) { return '<g data-peca="' + nome + '"' + (t ? ' transform="' + t + '"' : '') + '>' + s + '</g>'; }
function espelho(s) { return s + '<g transform="matrix(-1 0 0 1 400 0)">' + s + '</g>'; }

/* peça com volume: cor em degradê, sombra macia por dentro (lado direito/baixo) e contorno */
function peca(T, d, cor, o) {
  o = o || {};
  var s = P(d, o.fundo || T.pano(cor));
  var m = o.dentro || '';
  m += T.blur(4, S(d, o.sw || 11, esc(cor, .6), .55, 'transform="translate(-3.5 -2)"'));
  s += '<g ' + T.clip(d) + '>' + m + '</g>';
  return s + (o.semLinha ? '' : S(d, o.w || 1.8, o.linha || esc(cor, .68)));
}

/* curva macia (Catmull-Rom) */
function curva(p, fechada) {
  var N = p.length, s = 'M' + n(p[0][0]) + ' ' + n(p[0][1]), fim = fechada ? N : N - 1;
  function q(i) { return fechada ? p[(i + N) % N] : p[Math.max(0, Math.min(N - 1, i))]; }
  for (var i = 0; i < fim; i++) {
    var a = q(i - 1), b = q(i), c = q(i + 1), d = q(i + 2);
    s += 'C' + n(b[0] + (c[0] - a[0]) / 6) + ' ' + n(b[1] + (c[1] - a[1]) / 6) + ' ' + n(c[0] - (d[0] - b[0]) / 6) + ' ' + n(c[1] - (d[1] - b[1]) / 6) + ' ' + n(c[0]) + ' ' + n(c[1]);
  }
  return s + (fechada ? 'Z' : '');
}
/* forma simétrica a partir da metade direita [(dx do centro, y)], do alto até embaixo */
function meia(h) {
  var d = h.map(function (q) { return [200 + q[0], q[1]]; });
  var e = h.slice(1, -1).reverse().map(function (q) { return [200 - q[0], q[1]]; });
  return curva(d.concat(e), true);
}

/* sorteio fixo (mesma textura sempre) */
function semente(s) { return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

/* ================================================================ corpos */
var CORPOS = {
  magro: {sw: 51, cin: 32, qd: 39, a1: 12.5, a2: 9.5, a3: 7.5, coxa: 17.5, joe: 12, tor: 9, pesc: 14},
  medio: {sw: 61, cin: 43, qd: 48, a1: 16, a2: 12, a3: 9, coxa: 22, joe: 15, tor: 11, pesc: 16},
  forte: {sw: 74, cin: 47, qd: 52, a1: 21.5, a2: 15.5, a3: 11, coxa: 25, joe: 17, tor: 12.5, pesc: 21},
  gordo: {sw: 74, cin: 66, qd: 68, a1: 21, a2: 16, a3: 11, coxa: 33, joe: 20, tor: 13, pesc: 21}
};
function medidas(id) {
  var g = {}, b = CORPOS[id];
  for (var k in b) g[k] = b[k];
  g.id = id;
  g.sx = g.sw - g.a1;                                            /* ombro */
  g.ex = Math.max(g.sw - g.a1 * .5 + 7, g.cin + g.a2 * .4 + 4);    /* cotovelo */
  g.wx = Math.max(g.qd + g.a3 + 5, g.cin + g.a3 + 5, g.ex);                     /* pulso */
  g.ax = Math.max(g.tor + 7, g.qd * .52);                        /* tornozelo */
  g.kx = (g.ax + g.qd * .5) / 2;                                 /* joelho */
  g.wb = (g.cin + g.qd) / 2;                                     /* cós */
  return g;
}

/* tronco: folga = quanto a peça sobra do corpo; fim = barra; nk = meia gola; fundo = descida do decote */
function tronco(g, f, fim, nk, fundo, abre) {
  var sw = g.sw + f, ci = g.cin + f, qd = g.qd + f, a = g.a1, aba = abre || 0;
  function lado(l) { return function (x) { return n(200 + l * x); }; }
  var R = lado(1), L = lado(-1);
  var y1 = Math.min(fim, 318);
  var d = 'M' + R(nk) + ' 159C' + R(nk + 8) + ' 169 ' + R(sw - a * 1.3) + ' 167 ' + R(sw - a * .55) + ' 180C' + R(sw - 2) + ' 189 ' + R(sw - 6) + ' 201 ' + R(sw - 8) + ' 216C' +
    R(sw - 9) + ' 244 ' + R(ci) + ' 258 ' + R(ci) + ' 284C' + R(ci) + ' 298 ' + R(qd) + ' 306 ' + R(qd) + ' ' + y1;
  d += 'L' + R(qd + aba) + ' ' + fim + 'Q200 ' + (fim + 6) + ' ' + L(qd + aba) + ' ' + fim + 'L' + L(qd) + ' ' + y1;
  d += 'C' + L(qd) + ' 306 ' + L(ci) + ' 298 ' + L(ci) + ' 284C' + L(ci) + ' 258 ' + L(sw - 9) + ' 244 ' + L(sw - 8) + ' 216C' + L(sw - 6) + ' 201 ' + L(sw - 2) + ' 189 ' + L(sw - a * .55) + ' 180C' +
    L(sw - a * 1.3) + ' 167 ' + L(nk + 8) + ' 169 ' + L(nk) + ' 159';
  d += 'C' + L(nk) + ' ' + (159 + fundo * 1.33) + ' ' + R(nk) + ' ' + (159 + fundo * 1.33) + ' ' + R(nk) + ' 159Z';
  return d;
}

/* ---------------- braços: lado = -1 (esquerda da tela) ou 1 */
function bracoPts(g, l, f, corte) {
  function p(x, y) { return [200 + l * x, y]; }
  var a1 = g.a1 + f, a2 = g.a2 + f, a3 = g.a3 + f;
  var fora = [p(g.sx - a1 * .7, 181), p(g.sx + a1 * .4, 179.5), p(g.sx + a1 + .5, 198)];
  var dentro = [p(g.sx - g.a1 * .8 - f * .3, 224)];
  if (corte === 'curta') {
    var t = .5, x = g.sx + (g.ex - g.sx) * t, y = 232, r = (a1 + a2) / 2 + 1.5;
    fora.push(p(x + r, y));
    dentro.unshift(p(x - r + 1, y + 3));
  } else {
    fora.push(p(g.ex + a2, 261), p(g.wx + a3, 327));
    dentro.unshift(p(g.wx - a3, 328), p(g.ex - a2 + 1, 265));
  }
  return {fora: fora, dentro: dentro};
}
function bracoD(g, l, f, corte) {
  var q = bracoPts(g, l, f, corte), a = curva(q.fora), b = curva(q.dentro);
  return {d: a + 'L' + b.slice(1) + 'Z', linha: a + 'L' + b.slice(1)};
}
function braco(T, g, l, cor, f, corte, fundo) {
  var b = bracoD(g, l, f, corte);
  var s = P(b.d, fundo || T.pano(cor));
  s += '<g ' + T.clip(b.d) + '>' + T.blur(4, S(b.linha, 9, esc(cor, .6), .55, 'transform="translate(-3 -1)"')) + '</g>';
  return s + S(b.linha, 1.8, esc(cor, .68));
}
/* dobra do cotovelo e barra do punho */
function detalheManga(g, l, cor, f, punho) {
  function x(v) { return n(200 + l * v); }
  var a3 = g.a3 + f, a2 = g.a2 + f;
  var s = S('M' + x(g.ex - a2 + 2) + ' 262q' + (l * 8) + ' -1 ' + (l * 12) + ' -6M' + x(g.ex - a2 + 3) + ' 269q' + (l * 7) + ' 2 ' + (l * 10) + ' 6', 1.5, esc(cor, .55), .65);
  if (punho) s += P('M' + x(g.wx + a3 + .5) + ' 318L' + x(g.wx + a3 + 1) + ' 329Q' + x(g.wx) + ' 333 ' + x(g.wx - a3 - 1) + ' 330L' + x(g.wx - a3 - .5) + ' 319Q' + x(g.wx) + ' 322 ' + x(g.wx + a3 + .5) + ' 318Z', punho, 'stroke="' + esc(punho, .6) + '" stroke-width="1.5" stroke-linejoin="round"');
  return s;
}

/* mão: um só contorno, com o polegar saindo da palma (lado de dentro). Desenho com pulso em (0,0). */
function mao(T, g, l, pele, li) {
  var d = 'M-8.5 -5C-9.5 3-12.5 10-12 19C-12 26-11.5 34-7 34.5Q-4.8 34.8-4.2 32.5Q-3.5 38 .2 37.6Q3 37.4 3.4 34.6Q5 37 7.6 35.4C10.4 33 9.6 27 9 21' +
    'C11 23.5 12.2 27.5 15.4 27C19 26.4 18.6 21.5 17.2 17C15.4 11 12 6 8.5 -5Z';
  var s = P(d, pele);
  s += '<g ' + T.clip(d) + '>' + T.blur(2, S(d, 6, mix(pele, '#4a0f28', .4), .5, 'transform="translate(-2 -1)"')) + '</g>';
  s += S('M-8.5 -4C-9.5 3-12.5 10-12 19C-12 26-11.5 34-7 34.5Q-4.8 34.8-4.2 32.5Q-3.5 38 .2 37.6Q3 37.4 3.4 34.6Q5 37 7.6 35.4C10.4 33 9.6 27 9 21C11 23.5 12.2 27.5 15.4 27C19 26.4 18.6 21.5 17.2 17C15.4 11 12 6 8.5 -4', 1.6, li);
  s += S('M-4.2 32.5L-4.6 22M3.4 34.6L2.6 22.5M9 21Q8 15 4.5 9', 1.2, li, .7);
  var e = n(Math.min(1.2, .55 + g.a3 * .05));
  /* o desenho tem o polegar em +x: na mão da direita da tela (l=1) precisa espelhar para apontar ao corpo */
  return G('mao', s, 'translate(' + n(200 + l * g.wx) + ' 328) rotate(' + (-l * 3) + ') scale(' + (-l * e) + ' ' + e + ')');
}

/* ---------------- pernas */
function pernaD(g, f, fim, boca) {
  /* calça inteira (duas pernas num contorno só) */
  function R(x) { return n(200 + x); }
  function L(x) { return n(200 - x); }
  var wb = g.wb + f, qd = g.qd + f, k = g.joe + f, t = boca == null ? g.tor + f : boca, kx = g.kx, ax = g.ax;
  function fora(S_) {
    if (fim <= 455) return [[qd, 318], [qd - 1, 350], [kx + k + (455 - fim) * .09, fim]];
    return [[qd, 318], [qd - 1, 350], [kx + k + 1, 455], [ax + t, fim]];
  }
  var F = fora(), ult = F[F.length - 1];
  var dentro = fim <= 455 ? [[Math.max(1.5, kx - k - 1), fim]] : [[ax - t, fim], [kx - k, 455]];
  var d = 'M' + L(wb) + ' 296L' + R(wb) + ' 296';
  var dir = [[200 + wb, 296]].concat(F.map(function (q) { return [200 + q[0], q[1]]; }));
  d += curva(dir).replace(/^M[^C]*/, '');
  d += 'L' + R(dentro[0][0]) + ' ' + dentro[0][1];
  var sobe = dentro.map(function (q) { return [200 + q[0], q[1]]; }).concat([[200, 354]]);
  d += curva(sobe).replace(/^M[^C]*/, '');
  var desce = sobe.slice().reverse().map(function (q) { return [400 - q[0], q[1]]; });
  d += curva(desce).replace(/^M[^C]*/, '');
  d += 'L' + L(ult[0]) + ' ' + ult[1];
  d += curva(dir.slice().reverse().map(function (q) { return [400 - q[0], q[1]]; })).replace(/^M[^C]*/, '');
  return d + 'Z';
}

/* ================================================================ calças e saias */
function cos(g, cor) {
  var w = g.wb;
  return P('M' + n(200 - w) + ' 296H' + n(200 + w) + 'L' + n(200 + w + 1) + ' 308H' + n(200 - w - 1) + 'Z', esc(cor, .18), 'stroke="' + esc(cor, .65) + '" stroke-width="1.5"') +
    E(200, 302, 2.6, 2.6, '#e8c35a');
}
function joelhos(g, cor) {
  var x = g.kx;
  return espelho(S('M' + (200 + x - 9) + ' 452q8 5 17 0M' + (200 + x - 7) + ' 461q6 3 12 1M' + (200 + 3) + ' 356Q' + (200 + g.qd * .4) + ' 372 ' + (200 + g.qd * .7) + ' 366', 1.4, esc(cor, .55), .6));
}
function calcaBase(T, g, cor, f, boca, extra) {
  return peca(T, pernaD(g, f, 549, boca), cor) + joelhos(g, cor) + (extra || '') + S('M200 308V354', 1.6, esc(cor, .6)) + cos(g, cor);
}
var CALCA = {
  jeans: function (T, g, c) {
    var x = g.ax, t = g.tor + 1.5, cost = cla(c, .45);
    var e = espelho(S('M' + (200 + g.wb - 3) + ' 310Q' + (200 + g.wb - 8) + ' 332 ' + (200 + g.wb * .35) + ' 330', 1.2, cost, .9) +
      S('M' + n(200 + x - t) + ' 540h' + n(2 * t), 1.2, cost, .9));
    return calcaBase(T, g, c, 1.5, null, e + T.blur(8, espelho(S('M' + (200 + g.kx + 3) + ' 370V430', g.joe * .7, cla(c, .3))), .35));
  },
  social: function (T, g, c) {
    return calcaBase(T, g, c, 2, g.tor + 3, espelho(S('M' + (200 + g.qd * .48) + ' 336L' + (200 + g.kx + 1) + ' 455L' + (200 + g.ax + 1) + ' 545', 1.3, cla(c, .35), .75)));
  },
  cargo: function (T, g, c) {
    var x = 200 + g.kx + g.joe + 3, w = g.joe * 1.05;
    var b = 'M' + (x - w) + ' 392H' + x + 'L' + (x - 2) + ' 432Q' + (x - w / 2) + ' 436 ' + (x - w) + ' 432Z';
    return calcaBase(T, g, c, 4, g.tor + 4, espelho(P(b, esc(c, .08), 'stroke="' + esc(c, .65) + '" stroke-width="1.5"') + S('M' + (x - w) + ' 402H' + x, 1.4, esc(c, .65))));
  },
  moletom: function (T, g, c) {
    var x = g.ax, t = g.tor + 1;
    var p = espelho(P('M' + (200 + x - t - 1) + ' 534H' + (200 + x + t + 1) + 'L' + (200 + x + t) + ' 549H' + (200 + x - t) + 'Z', esc(c, .2), 'stroke="' + esc(c, .65) + '" stroke-width="1.5"'));
    var s = peca(T, pernaD(g, 3, 545, g.tor + 1), c) + joelhos(g, c) + p + S('M200 308V354', 1.6, esc(c, .6));
    s += P('M' + (200 - g.wb - 2) + ' 296H' + (200 + g.wb + 2) + 'V309H' + (200 - g.wb - 2) + 'Z', esc(c, .2), 'stroke="' + esc(c, .65) + '" stroke-width="1.5"');
    return s + S('M196 308q-3 10-6 18M204 308q2 10 3 20', 1.8, '#f4f0f5');
  },
  jardineira: function (T, g, c) { return calcaBase(T, g, c, 3, g.tor + 3.5); },
  bermuda: function (T, g, c) {
    return peca(T, pernaD(g, 3, 438), c) + S('M200 308V354', 1.6, esc(c, .6)) +
      espelho(S('M' + (200 + Math.max(2, g.kx - g.joe - 2)) + ' 429H' + (200 + g.kx + g.joe + 3), 1.3, esc(c, .6)) + S('M203 356Q' + (200 + g.qd * .4) + ' 372 ' + (200 + g.qd * .7) + ' 366', 1.4, esc(c, .55), .6)) + cos(g, c);
  },
  saia: function (T, g, c) { return saia(T, g, c, 414, 10); },
  saiaLonga: function (T, g, c) { return saia(T, g, c, 512, 17); }
};
function saia(T, g, c, fim, aba) {
  var w = g.wb + 1, q = g.qd + 4, b = Math.max(q, g.kx + g.joe + 4) + aba;
  var d = 'M' + (200 - w) + ' 296H' + (200 + w) + 'C' + (200 + q) + ' 316 ' + (200 + q) + ' 340 ' + (200 + q + 1) + ' 350L' + (200 + b) + ' ' + fim +
    'Q200 ' + (fim + 10) + ' ' + (200 - b) + ' ' + fim + 'L' + (200 - q - 1) + ' 350C' + (200 - q) + ' 340 ' + (200 - q) + ' 316 ' + (200 - w) + ' 296Z';
  var dobras = '';
  [-.62, -.22, .22, .62].forEach(function (k) { dobras += 'M' + n(200 + k * w) + ' 318L' + n(200 + k * b) + ' ' + (fim + 2); });
  return peca(T, d, c) + S(dobras, 1.5, esc(c, .5), .55) + cos(g, c);
}
function peitilho(T, g, c) {
  var w = g.cin * .72, li = esc(c, .65);
  var s = espelho(P('M' + n(200 + w - 10) + ' 232L' + (200 + g.pesc + 7) + ' 170L' + (200 + g.pesc + 16) + ' 172L' + n(200 + w) + ' 234Z', T.pano(c), 'stroke="' + li + '" stroke-width="1.5" stroke-linejoin="round"'));
  s += peca(T, 'M' + (200 - w) + ' 228H' + (200 + w) + 'L' + (200 + g.wb) + ' 298L' + (200 + g.qd + 4) + ' 322Q200 330 ' + (200 - g.qd - 4) + ' 322L' + (200 - g.wb) + ' 298Z', c) + S('M' + (200 - g.wb) + ' 300H' + (200 + g.wb), 1.4, li);
  s += S('M' + (200 - w * .5) + ' 248H' + (200 + w * .5) + 'V268Q200 278 ' + (200 - w * .5) + ' 268Z', 1.4, li);
  return s + espelho(E(200 + w - 4, 235, 3.6, 3.6, '#e8c35a', 'stroke="#7a5600" stroke-width="1"'));
}

/* ================================================================ calçados (metade direita; espelhados) */
function calcado(id, T, g, c, pele, li) {
  var x = 200 + g.ax + 2, w = g.tor + 7, l = esc(c, .68), s = '';
  if (l === c) l = '#000000';
  function forma(topo, sola) {
    return 'M' + (x - w + 3) + ' ' + topo + 'H' + (x + w - 4) + 'C' + (x + w - 3) + ' ' + (topo + 12) + ' ' + (x + w + 5) + ' 560 ' + (x + w + 4) + ' ' + sola +
      'Q' + (x + w + 3) + ' 578 ' + (x + w - 5) + ' 578H' + (x - w + 4) + 'Q' + (x - w - 1) + ' 578 ' + (x - w) + ' ' + sola + 'C' + (x - w) + ' 560 ' + (x - w + 3) + ' 558 ' + (x - w + 3) + ' ' + topo + 'Z';
  }
  function solado(cor, alto) {
    return P('M' + (x - w) + ' ' + (578 - alto) + 'Q' + x + ' ' + (578 - alto + 4) + ' ' + (x + w + 4) + ' ' + (578 - alto) + 'Q' + (x + w + 5) + ' 579 ' + (x + w - 5) + ' 579H' + (x - w + 4) + 'Q' + (x - w - 1) + ' 579 ' + (x - w) + ' ' + (578 - alto) + 'Z', cor, 'stroke="' + l + '" stroke-width="1.5"');
  }
  function cadarco(y, k, cor) { var d = ''; for (var i = 0; i < k; i++) d += 'M' + (x - 5) + ' ' + (y + i * 5) + 'l10 2.5'; return S(d, 1.8, cor); }
  var claro = hex2(c)[0] + hex2(c)[1] + hex2(c)[2] > 520;
  var cad = claro ? '#6e4a55' : '#f4f0f5';
  if (id === 'tenis') s = peca(T, forma(540, 565), c, {sw: 5}) + E(x + 1, 568, w - 3, 6, cla(c, .25), 'stroke="' + l + '" stroke-width="1.2"') + cadarco(551, 3, cad) + solado('#f1ebe2', 8);
  else if (id === 'canoAlto') s = peca(T, forma(522, 565), c, {sw: 6}) + E(x + 1, 568, w - 3, 6, '#f1ebe2', 'stroke="' + l + '" stroke-width="1.2"') + cadarco(530, 6, cad) + solado('#f1ebe2', 8) + S('M' + (x - w + 3) + ' 530H' + (x + w - 4), 3, '#f1ebe2');
  else if (id === 'bota') s = peca(T, forma(518, 563), c, {sw: 7}) + S('M' + (x - w + 4) + ' 562Q' + x + ' 552 ' + (x + w + 1) + ' 562', 1.5, l) + cadarco(526, 5, '#f5c400') + P('M' + (x - w + 3) + ' 518H' + (x + w - 4) + 'V525H' + (x - w + 3) + 'Z', esc(c, .3)) + solado('#2a1c18', 10);
  else if (id === 'social') s = peca(T, forma(545, 566), c, {sw: 6}) + S('M' + (x - 7) + ' 564Q' + x + ' 556 ' + (x + 8) + ' 564', 1.4, cla(c, .35)) + E(x + 4, 569, 4.5, 2, '#ffffff', 'opacity=".45"') + solado(esc(c, .5), 5);
  else if (id === 'sapatilha') {
    s = peca(T, pePele(x, w), pele, {linha: li, sw: 6});
    s += peca(T, 'M' + (x - w + 1) + ' 562Q' + x + ' 574 ' + (x + w + 1) + ' 562Q' + (x + w + 5) + ' 578 ' + (x + w - 5) + ' 578H' + (x - w + 4) + 'Q' + (x - w - 2) + ' 578 ' + (x - w + 1) + ' 562Z', c, {sw: 5}) + S('M' + (x - 4) + ' 569l8 4M' + (x + 4) + ' 569l-8 4', 1.8, cla(c, .4));
  } else {
    s = peca(T, pePele(x, w), pele, {linha: li, sw: 6}) + S('M' + (x - 3) + ' 573v3M' + (x + 3) + ' 573v3M' + (x + 8) + ' 571v4', 1.1, li);
    s += S('M' + (x - w + 2) + ' 570Q' + (x - 2) + ' 555 ' + (x - 3) + ' 574M' + (x + w) + ' 570Q' + x + ' 555 ' + (x - 3) + ' 574', 3.4, c);
    s += P('M' + (x - w) + ' 574H' + (x + w + 3) + 'Q' + (x + w + 6) + ' 581 ' + (x + w - 3) + ' 581H' + (x - w + 3) + 'Q' + (x - w - 3) + ' 581 ' + (x - w) + ' 574Z', c, 'stroke="' + l + '" stroke-width="1.5"');
  }
  return espelho(s);
}
function pePele(x, w) {
  return 'M' + (x - w + 6) + ' 536H' + (x + w - 7) + 'C' + (x + w - 7) + ' 556 ' + (x + w + 3) + ' 562 ' + (x + w + 2) + ' 572Q' + (x + w) + ' 577 ' + (x + w - 6) + ' 577H' + (x - w + 4) + 'Q' + (x - w) + ' 575 ' + (x - w + 1) + ' 568C' + (x - w + 4) + ' 558 ' + (x - w + 6) + ' 556 ' + (x - w + 6) + ' 536Z';
}

/* ================================================================ blusas */
function botoes(y0, y1, cor, x) { var s = ''; for (var y = y0; y <= y1; y += 24) s += E(x || 200, y, 2.3, 2.3, cor, 'stroke="#2b0a14" stroke-opacity=".4" stroke-width=".8"'); return s; }
function ribana(g, c, nk, fundo, w) {
  return S('M' + (200 - nk) + ' 159C' + (200 - nk) + ' ' + (159 + fundo * 1.33) + ' ' + (200 + nk) + ' ' + (159 + fundo * 1.33) + ' ' + (200 + nk) + ' 159', w || 4, esc(c, .25));
}
function golaCamisa(g, c) {
  var nk = g.pesc + 1;
  return espelho(P('M' + (200 + nk - 1) + ' 156L' + (200 + nk + 11) + ' 172L' + (200 + 10) + ' 188L200 170Q' + (200 + nk - 4) + ' 168 ' + (200 + nk - 1) + ' 156Z', cla(c, .22), 'stroke="' + esc(c, .6) + '" stroke-width="1.6" stroke-linejoin="round"'));
}
/* cada blusa: {manga:'curta'|'longa'|null, barra, nk, fundo, det(T,g,c) recortado no tronco, cima(T,g,c) por cima} */
var BLUSA = {
  camiseta: {manga: 'curta', barra: 318, fundo: 14, cima: function (T, g, c) { return ribana(g, c, g.pesc + 3, 14); }},
  listrada: {manga: 'curta', barra: 318, fundo: 14, listras: true, cima: function (T, g, c) { return ribana(g, c, g.pesc + 3, 14); }},
  pinhao: {manga: 'curta', barra: 318, fundo: 14, cima: function (T, g, c) {
    var fundo = hex2(c)[0] > 225 && hex2(c)[1] > 170 ? '#5a1f82' : '#f5c400';
    return ribana(g, c, g.pesc + 3, 14) + E(200, 230, 23, 23, fundo, 'stroke="#fff6e6" stroke-width="2.5"') + adaga(178, 208, .92);
  }},
  regata: {manga: null, barra: 318, regata: true, fundo: 30},
  camisa: {manga: 'longa', barra: 302, fundo: 10, punho: 1, cima: function (T, g, c) { return S('M200 172V298', 1.3, esc(c, .55)) + botoes(196, 292, cla(c, .6)) + S('M' + (200 + 14) + ' 214h' + (g.cin * .4) + 'v14l-' + n(g.cin * .2) + ' 6l-' + n(g.cin * .2) + '-6Z', 1.3, esc(c, .55)) + golaCamisa(g, c); }},
  gravata: {manga: 'longa', barra: 302, fundo: 10, punho: 1, cima: function (T, g, c) {
    var gc = hex2(c)[0] > 120 && hex2(c)[1] < 80 ? '#2a2430' : '#9b1228';
    return S('M200 172V298', 1.3, esc(c, .55)) + peca(T, 'M194 171H206L203 182L209 272L200 286L191 272L197 182Z', gc, {sw: 5}) + golaCamisa(g, c);
  }},
  polo: {manga: 'curta', barra: 314, fundo: 8, cima: function (T, g, c) { return S('M196 170V216H204V170', 1.3, esc(c, .6)) + botoes(184, 208, cla(c, .6)) + golaCamisa(g, c); }},
  gola: {manga: 'longa', barra: 314, fundo: 6, punho: 2, cima: function (T, g, c) {
    var w = g.pesc + 2;
    return peca(T, 'M' + (200 - w) + ' 147Q200 154 ' + (200 + w) + ' 147L' + (200 + w + 3) + ' 167Q200 179 ' + (200 - w - 3) + ' 167Z', c, {sw: 6}) + S('M' + (200 - w) + ' 156Q200 165 ' + (200 + w) + ' 156', 1.2, esc(c, .5)) + barraRibana(g, c, 314);
  }},
  moletom: {manga: 'longa', barra: 322, fundo: 16, folga: 5, punho: 2, cima: function (T, g, c) {
    var nk = g.pesc + 6, w = g.cin * .7;
    var s = S('M' + (200 - nk) + ' 159C' + (200 - nk) + ' 186 ' + (200 + nk) + ' 186 ' + (200 + nk) + ' 159', 8, esc(c, .12)) + ribana(g, c, nk + 4, 22, 1.6);
    s += S('M' + (200 - w) + ' 308L' + (200 - w * .72) + ' 264H' + (200 + w * .72) + 'L' + (200 + w) + ' 308', 1.6, esc(c, .6));
    return s + S('M192 179q-3 18-2 34M208 179q3 18 2 34', 2.4, '#f4f0f5') + barraRibana(g, c, 322, 5);
  }}
};
function barraRibana(g, c, y, f) {
  var w = g.qd + (f || 2);
  return S('M' + (200 - w + 2) + ' ' + (y - 10) + 'Q200 ' + (y - 4) + ' ' + (200 + w - 2) + ' ' + (y - 10), 1.5, esc(c, .55));
}
function blusaTronco(T, g, c, b) {
  var f = b.folga || 2.5, d;
  if (b.regata) {
    var sw = g.sw, qd = g.qd + 2.5, ci = g.cin + 2.5, a = g.pesc + 3;
    function lado(l) { return function (x) { return n(200 + l * x); }; }
    var R = lado(1), L = lado(-1), om = Math.min(sw - g.a1 - 3, a + 20);
    d = 'M' + R(a) + ' 163L' + R(om) + ' 170C' + R(om - 4) + ' 200 ' + R(sw - g.a1 - 2) + ' 216 ' + R(sw - 8) + ' 222C' + R(sw - 9) + ' 244 ' + R(ci) + ' 258 ' + R(ci) + ' 284C' + R(ci) + ' 298 ' + R(qd) + ' 306 ' + R(qd) + ' 318Q200 324 ' +
      L(qd) + ' 318C' + L(qd) + ' 306 ' + L(ci) + ' 298 ' + L(ci) + ' 284C' + L(ci) + ' 258 ' + L(sw - 9) + ' 244 ' + L(sw - 8) + ' 222C' + L(sw - g.a1 - 2) + ' 216 ' + L(om - 4) + ' 200 ' + L(om) + ' 170L' + L(a) + ' 163C' + L(a - 2) + ' 202 ' + R(a - 2) + ' 202 ' + R(a) + ' 163Z';
  } else d = tronco(g, f, b.barra, g.pesc + 3, b.fundo);
  var dentro = '';
  if (b.listras) for (var y = 182; y < 320; y += 22) dentro += S('M110 ' + y + 'Q200 ' + (y + 8) + ' 290 ' + y, 9, cla(c, .75), .92);
  return peca(T, d, c, {dentro: dentro});
}
function dobrasTronco(g, c) {
  return espelho(S('M' + (200 + g.cin - 2) + ' 280q-12 2-20 10M' + (200 + g.cin - 1) + ' 292q-9 1-15 6', 1.4, esc(c, .55), .6));
}

/* ================================================================ paletós e sobretudos */
/* casaco aberto: corpo com decote em V até "v", abertura embaixo, lapelas */
function casaco(T, g, c, o) {
  var f = o.f, fim = o.fim, nk = g.pesc + 4, v = o.v, li = esc(c, .68);
  var base = tronco(g, f, fim, nk, 4, o.aba || 0);
  var ab = o.abre || 0;
  var corte = 'M' + (200 + nk) + ' 150' + (ab ? 'L' + (200 + ab * .9) + ' 215L' + (200 + ab) + ' ' + (fim + 20) : 'Q' + (200 + nk - 4) + ' 196 200 ' + v + 'L' + (200 + (o.fenda || 0)) + ' ' + (fim + 20)) + 'H320V150Z';
  /* abertura: recorte com as duas metades (a esquerda é o espelho da direita) */
  var id = T.id();
  T.defs += '<clipPath id="' + id + '"><path d="' + corte + '"/><path d="' + corte + '" transform="matrix(-1 0 0 1 400 0)"/></clipPath>';
  var s = '<g clip-path="url(#' + id + ')">' + peca(T, base, c, {dentro: o.dentro}) + '</g>';
  var borda = ab ? 'M' + (200 + nk) + ' 160L' + (200 + ab * .9) + ' 215L' + (200 + ab) + ' ' + (fim + 2) : 'M' + (200 + nk) + ' 160Q' + (200 + nk - 4) + ' 196 200 ' + v + 'L' + (200 + (o.fenda || 0)) + ' ' + (fim + 3);
  s += espelho(S(borda, 1.8, li));
  if (o.lapela) {
    var lw = Math.min(26, g.sw * .36), y = ab ? 250 : v;
    var x0 = ab ? ab : 0;
    s += espelho(P('M' + (200 + nk - 1) + ' 159L' + (200 + nk + lw * .75) + ' 186L' + (200 + nk + lw * .45) + ' 192L' + (200 + nk + lw * .8) + ' 201Q' + (200 + x0 + lw * .7) + ' ' + (y - 26) + ' ' + (200 + x0) + ' ' + y +
      'Q' + (200 + (ab ? ab * .8 : nk - 4)) + ' 200 ' + (200 + nk - 1) + ' 159Z', cla(c, .15), 'stroke="' + li + '" stroke-width="1.6" stroke-linejoin="round"'));
  }
  return s;
}
function bolsos(g, c, y) {
  var x = g.cin * .42;
  return espelho(S('M' + (200 + x) + ' ' + y + 'h' + n(g.cin * .4), 2.2, esc(c, .6)));
}
function xadrez(T, c) {
  var i = T.id();
  T.defs += '<pattern id="' + i + '" patternUnits="userSpaceOnUse" width="16" height="16"><path d="M0 4H16M4 0V16" stroke="' + cla(c, .5) + '" stroke-width="2.2" opacity=".55"/><path d="M0 12H16M12 0V16" stroke="' + esc(c, .5) + '" stroke-width="3" opacity=".6"/></pattern>';
  return 'url(#' + i + ')';
}
var PALETO = {
  social: {manga: true, corpo: function (T, g, c) { return casaco(T, g, c, {f: 5, fim: 342, v: 262, lapela: 1, fenda: 9}) + botoes(268, 292, cla(c, .45)) + bolsos(g, c, 310) + S('M' + (200 - g.sw * .62) + ' 222h18', 2, esc(c, .6)); }},
  trespassado: {manga: true, corpo: function (T, g, c) { var x = Math.min(17, g.cin * .4); return casaco(T, g, c, {f: 5.5, fim: 342, v: 246, lapela: 1}) + S('M200 246L' + (200 - x - 8) + ' 262V343', 1.8, esc(c, .68)) + botoes(266, 314, '#e8c35a', 200 - x) + botoes(266, 314, '#e8c35a', 200 + x) + bolsos(g, c, 320); }},
  aberto: {manga: true, corpo: function (T, g, c) { return casaco(T, g, c, {f: 5, fim: 340, abre: Math.min(g.cin * .5, 24), lapela: 1}) + bolsos(g, c, 308); }},
  xadrez: {manga: true, xadrez: true, corpo: function (T, g, c) { var pad = '<rect x="80" y="150" width="240" height="220" fill="' + xadrez(T, c) + '"/>'; return casaco(T, g, c, {f: 5, fim: 342, v: 262, lapela: 1, fenda: 9, dentro: pad}) + botoes(268, 292, '#6b3f25') + bolsos(g, c, 310); }},
  colete: {manga: false, corpo: function (T, g, c) {
    var nk = g.pesc + 3, q = g.cin + 4.5, om = g.sx - 1;
    var d = 'M' + (200 - nk) + ' 160L200 232L' + (200 + nk) + ' 160L' + (200 + om) + ' 172C' + (200 + om - 6) + ' 205 ' + (200 + g.sw - g.a1 - 3) + ' 218 ' + (200 + g.sw - 8) + ' 226C' + (200 + g.sw - 8) + ' 250 ' + (200 + q) + ' 262 ' + (200 + q) + ' 312L212 326L200 314L188 326L' + (200 - q) + ' 312C' + (200 - q) + ' 262 ' + (200 - g.sw + 8) + ' 250 ' + (200 - g.sw + 8) + ' 226C' + (200 - g.sw + g.a1 + 3) + ' 218 ' + (200 - om + 6) + ' 205 ' + (200 - om) + ' 172Z';
    return peca(T, d, c) + S('M200 232V314', 1.6, esc(c, .68)) + botoes(242, 296, cla(c, .5)) + bolsos(g, c, 286);
  }},
  refletivo: {manga: false, corpo: function (T, g, c) {
    var cor = '#f57c00', d = tronco(g, 5, 326, g.pesc + 6, 40);
    var faixas = '<path d="M90 268H310V284H90Z" fill="#e9eef0"/><path d="M90 273H310V279H90Z" fill="#f5e000"/>' + espelho('<path d="M' + (200 + g.sw * .42) + ' 150h13V268h-13Z" fill="#e9eef0"/>');
    return peca(T, d, cor, {dentro: faixas}) + S('M200 212V328', 2, '#5a3200');
  }}
};
var SOBRETUDO = {
  longo: {manga: true, corpo: function (T, g, c) { return casaco(T, g, c, {f: 8, fim: 472, v: 256, lapela: 1, fenda: 11, aba: 9}) + botoes(262, 334, esc(c, .6), 191) + botoes(262, 334, esc(c, .6), 209) + bolsos(g, c, 346); }},
  trench: {manga: true, cinto: true, corpo: function (T, g, c) {
    var w = g.cin + 9, s = casaco(T, g, c, {f: 8, fim: 448, v: 244, lapela: 1, fenda: 6, aba: 12});
    s += P('M' + (200 - w) + ' 282Q200 290 ' + (200 + w) + ' 282L' + (200 + w) + ' 297Q200 306 ' + (200 - w) + ' 297Z', esc(c, .2), 'stroke="' + esc(c, .7) + '" stroke-width="1.6"');
    s += P('M190 286H210V303H190Z', 'none', 'stroke="#e8c35a" stroke-width="3"') + P('M206 301L214 346L223 343L214 300Z', esc(c, .2), 'stroke="' + esc(c, .7) + '" stroke-width="1.4"');
    return s + botoes(318, 390, esc(c, .6), 214) + espelho(S('M' + (200 + g.sw - 24) + ' 178l18 7', 5, esc(c, .25)));
  }},
  chuva: {manga: true, capuz: true, corpo: function (T, g, c) {
    var s = peca(T, tronco(g, 8, 430, g.pesc + 5, 10, 11), c);
    var w = g.pesc + 8;
    s += peca(T, 'M' + (200 - w) + ' 153Q200 172 ' + (200 + w) + ' 153L' + (200 + w + 4) + ' 176Q200 196 ' + (200 - w - 4) + ' 176Z', c, {sw: 6});
    s += S('M200 188V434', 2.4, esc(c, .65)) + P('M198 190h5v12h-5Z', '#e9eef0') + bolsos(g, c, 342);
    return s + S('M190 190q-2 22-1 38M210 190q2 22 1 38', 2, '#f4f0f5');
  }},
  cardiga: {manga: true, corpo: function (T, g, c) {
    var ab = Math.min(g.cin * .55, 27), s = casaco(T, g, c, {f: 7, fim: 440, abre: ab, aba: 6});
    s += espelho(S('M' + (200 + g.pesc + 5) + ' 162L' + (200 + ab * .9 + 5) + ' 216L' + (200 + ab + 5) + ' 443', 9, cla(c, .18)));
    return s + bolsos(g, c, 372);
  }}
};

/* ================================================================ broche, lenço */
function adaga(x, y, e) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + e + ')">' +
    '<path d="M15.5 32C9.5 21 15 8.5 38.5 3C34.3 6.2 33.6 8 35.6 7.6L33.6 10.2L33.2 13L31.6 15.4L31.3 18.2L29.7 20.6L29.4 23.4L27.8 25.8L27.5 28.6L26 31Z" fill="#b3122b" stroke="#fff" stroke-width="1.6"/>' +
    '<path d="M15.5 32C9.5 21 15 8.5 38.5 3C28 8.5 23.5 19 21.5 32Z" fill="#7d0b1e" opacity=".6"/>' +
    '<path d="M16.5 29C13 21 17 12 31 6.5M20.5 30C18 23 21 15.5 31.5 10.5M24.2 30C22.8 25 25 19 30.2 15.5M15.5 18.2L20 20.4M20 12.4L23.8 15.4M22.2 21.4L26 23.4" fill="none" stroke="#4f0513" stroke-width=".9" stroke-linecap="round"/>' +
    '<path d="M8 30.6C10 35.2 16 36.2 20.5 36.2C25 36.2 30.4 35 33 29.8L32 33.6C29.2 37.2 24.6 38.4 20.5 38.4C15.4 38.4 10.6 36.8 8 30.6Z" fill="#5a1f82"/>' +
    '<rect x="18" y="36" width="5" height="5.6" rx="1" fill="#8f1024"/><circle cx="20.5" cy="42.6" r="3.2" fill="#f1e8cf" stroke="#3a0a16" stroke-width=".7"/>' +
    '<circle cx="19.2" cy="42.2" r=".85" fill="#3a0a16"/><circle cx="21.8" cy="42.2" r=".85" fill="#3a0a16"/></g>';
}
function broche(g) {
  var x = n(200 + g.sw * .5), y = 222;
  return E(x, y, 12, 12, '#f5c400', 'stroke="#fff6e6" stroke-width="2"') + adaga(n(x - 12), y - 12, .52);
}
function lenco(T, g, c) {
  var w = g.pesc + 3;
  var s = peca(T, 'M' + (200 - w) + ' 156Q200 170 ' + (200 + w) + ' 156L' + (200 + w + 6) + ' 170L200 214L' + (200 - w - 6) + ' 170Z', c, {sw: 6});
  return s + peca(T, 'M' + (200 - w - 2) + ' 153Q200 171 ' + (200 + w + 2) + ' 153L' + (200 + w + 4) + ' 166Q200 185 ' + (200 - w - 4) + ' 166Z', c, {sw: 5}) + E(200, 178, 5.5, 4.5, esc(c, .2), 'stroke="' + esc(c, .65) + '" stroke-width="1.2"');
}

/* ================================================================ rostos */
var ROSTOS = {
  oval: {m: [[0, 46], [22, 49], [36, 61], [42, 86], [41, 108], [35, 127], [22, 141], [9, 148], [0, 149]], w: 42, q: 149, olho: [17.5, 9, 5.4], sob: 'arco', nariz: 6.5, boca: 12},
  redondo: {m: [[0, 48], [28, 51], [43, 67], [46.5, 92], [45.5, 112], [38, 131], [24, 143], [10, 148], [0, 148.5]], w: 46, q: 148, olho: [18.5, 8.6, 6.3], sob: 'suave', nariz: 7.5, boca: 11},
  quadrado: {m: [[0, 47], [29, 49.5], [41, 64], [43, 92], [43, 115], [40, 134], [25, 146], [10, 148.5], [0, 148.5]], w: 43, q: 148, olho: [18, 9, 4.6], sob: 'reta', nariz: 8, boca: 13.5},
  coracao: {m: [[0, 46], [28, 49], [43, 64], [44.5, 88], [40, 108], [30, 127], [17, 141], [7, 148], [0, 149]], w: 43.5, q: 149, olho: [18, 9.6, 6], sob: 'fina', nariz: 5.5, boca: 10.5},
  comprido: {m: [[0, 42], [23, 45], [35, 61], [38.5, 90], [38.5, 112], [34.5, 134], [23, 148], [10, 154.5], [0, 155]], w: 38.5, q: 155, olho: [16.5, 8.4, 4.8], sob: 'grossa', nariz: 6.5, boca: 12}
};
var OY = 101;                                                    /* linha dos olhos */

function olhos(T, R, pele, iris, li, sombraCor, delineado) {
  var dx = R.olho[0], w = R.olho[1], h = R.olho[2], s = '';
  [-1, 1].forEach(function (l) {
    var x = 200 + l * dx, y = OY;
    var d = 'M' + (x - w) + ' ' + y + 'C' + (x - w * .55) + ' ' + (y - h * 1.25) + ' ' + (x + w * .55) + ' ' + (y - h * 1.25) + ' ' + (x + w) + ' ' + y + 'C' + (x + w * .55) + ' ' + (y + h) + ' ' + (x - w * .55) + ' ' + (y + h) + ' ' + (x - w) + ' ' + y + 'Z';
    if (sombraCor) s += T.blur(2, E(x + l * 1.5, y - h * 1.05, w * 1.2, h * .9, sombraCor), .8);
    s += P(d, '#fffdf8') + '<g ' + T.clip(d) + '>' + E(x, y - .4, 4.9, 4.9, iris) + E(x, y - .4, 2.5, 2.5, '#12060a') + P('M' + (x - w) + ' ' + (y - h * 1.3) + 'H' + (x + w) + 'V' + (y - h * .55) + 'Q' + x + ' ' + (y - h * .95) + ' ' + (x - w) + ' ' + (y - h * .3) + 'Z', '#5b3a4a', 'opacity=".28"') + '</g>';
    s += E(x + 1.8, y - 2.2, 1.5, 1.5, '#fff');
    s += S('M' + (x - w - (l < 0 ? .8 : 0)) + ' ' + y + 'C' + (x - w * .55) + ' ' + (y - h * 1.3) + ' ' + (x + w * .55) + ' ' + (y - h * 1.3) + ' ' + (x + w + (l > 0 ? .8 : 0)) + ' ' + y, delineado ? 3.2 : 2.3, '#1b0610');
    if (delineado) s += P('M' + (x + l * w) + ' ' + (y + .8) + 'L' + (x + l * (w + 6)) + ' ' + (y - 5) + 'L' + (x + l * w * .55) + ' ' + (y - h * .9) + 'Z', '#1b0610');
    s += S('M' + (x - w * .6) + ' ' + (y + h * .85) + 'Q' + x + ' ' + (y + h * 1.1) + ' ' + (x + w * .6) + ' ' + (y + h * .85), 1, li, .55);
  });
  return s;
}
function sobrancelhas(R, cor) {
  var dx = R.olho[0], y = OY - R.olho[2] - 7, a = 200 + dx - 9.5, b = 200 + dx + 10.5, m = 200 + dx, d;
  if (R.sob === 'reta') d = 'M' + a + ' ' + (y - 1) + 'Q' + m + ' ' + (y - 3) + ' ' + b + ' ' + (y - 2) + 'L' + (b - .5) + ' ' + (y + 2) + 'Q' + m + ' ' + (y + 2) + ' ' + a + ' ' + (y + 3) + 'Z';
  else if (R.sob === 'fina') d = 'M' + a + ' ' + (y + 1) + 'Q' + (m + 1) + ' ' + (y - 6) + ' ' + b + ' ' + (y - .5) + 'Q' + (m + 1) + ' ' + (y - 3) + ' ' + a + ' ' + (y + 2.5) + 'Z';
  else if (R.sob === 'grossa') d = 'M' + a + ' ' + (y - 1) + 'Q' + m + ' ' + (y - 7) + ' ' + b + ' ' + (y - 1) + 'L' + (b - 1) + ' ' + (y + 2) + 'Q' + m + ' ' + (y - 1) + ' ' + a + ' ' + (y + 3.5) + 'Z';
  else if (R.sob === 'suave') d = 'M' + a + ' ' + (y - .5) + 'Q' + m + ' ' + (y - 6) + ' ' + b + ' ' + (y + 1) + 'Q' + m + ' ' + (y - 2) + ' ' + a + ' ' + (y + 2.5) + 'Z';
  else d = 'M' + a + ' ' + (y + .5) + 'Q' + (m - 1) + ' ' + (y - 6) + ' ' + b + ' ' + (y - 1) + 'Q' + m + ' ' + (y - 1.5) + ' ' + a + ' ' + (y + 3) + 'Z';
  return espelho(P(d, cor));
}
function nariz(R, pele, li) {
  var w = R.nariz;
  return S('M197.5 103Q197 113 ' + (200 - w * .75) + ' 118', 1.3, li, .45) +
    S('M' + (200 - w) + ' 117q-1 5 3.5 5.5Q200 125.5 ' + (200 + w - 3.5) + ' 122.5q4.5-.5 3.5-5.5', 1.8, li) + E(199, 116, 2.3, 3.4, '#fff', 'opacity=".25"');
}
function boca(R, lab, li, batom) {
  var w = R.boca, y = 133;
  var inf = 'M' + (200 - w) + ' ' + (y - 1) + 'Q200 ' + (y + 4) + ' ' + (200 + w) + ' ' + (y - 1) + 'Q' + (200 + w * .5) + ' ' + (y + (batom ? 9 : 7.5)) + ' 200 ' + (y + (batom ? 9 : 7.5)) + 'Q' + (200 - w * .5) + ' ' + (y + (batom ? 9 : 7.5)) + ' ' + (200 - w) + ' ' + (y - 1) + 'Z';
  var sup = 'M' + (200 - w) + ' ' + (y - 1) + 'Q' + (200 - w * .4) + ' ' + (y - 6) + ' 200 ' + (y - 2.5) + 'Q' + (200 + w * .4) + ' ' + (y - 6) + ' ' + (200 + w) + ' ' + (y - 1) + 'Q200 ' + (y + 4) + ' ' + (200 - w) + ' ' + (y - 1) + 'Z';
  return P(inf, lab) + P(sup, mix(lab, '#2b0a14', .22)) + S('M' + (200 - w - 1) + ' ' + (y - 1.5) + 'Q200 ' + (y + 4.5) + ' ' + (200 + w + 1) + ' ' + (y - 1.5), 1.5, li) + E(202, y + 5, 3.5, 1.2, '#fff', 'opacity=".35"');
}

/* ================================================================ barbas (desenhadas para w=42 e queixo y=149; escalam com o rosto) */
var BARBA_CHEIA = 'M157 98C158 112 163 122 174 124C182 125 188 121 200 122C212 121 218 125 226 124C237 122 242 112 243 98L244 112C243 132 232 148 218 155C210 159 190 159 182 155C168 148 157 132 156 112Z';
function barba(T, id, R, cor) {
  var li = esc(cor, .45), s = '', sx = R.w / 42, dy = R.q - 149;
  function esq(x) { return '<g transform="translate(200 ' + dy + ') scale(' + n(sx * 100) / 100 + ' 1) translate(-200 0)">' + x + '</g>'; }
  function cheio(d) { return P(d, cor, 'stroke="' + li + '" stroke-width="1.4" stroke-linejoin="round"'); }
  function fios(d, k, y0, y1, a) { var r = semente(11), t = ''; for (var i = 0; i < k; i++) t += 'M' + n(200 - a + r() * 2 * a) + ' ' + n(y0 + r() * (y1 - y0)) + 'q1 2 .5 5'; return '<g ' + T.clip(d) + '>' + S(t, 1.1, cla(cor, .4), .55) + '</g>'; }
  function bigodinho(k) { return 'M200 125C192 121 ' + (188 - k) + ' 123 ' + (184 - k) + ' 132C190 128 195 129 200 128.5C205 129 210 128 ' + (216 + k) + ' 132C' + (212 + k) + ' 123 208 121 200 125Z'; }
  function r_(baixo, bigode) { return {baixo: baixo ? esq(baixo) : '', bigode: bigode ? esq(bigode) : ''}; }
  if (id === 'porfazer') {
    var r = semente(5), t = '';
    for (var i = 0; i < 260; i++) { var x = 160 + r() * 80, y = 118 + r() * 34; if (Math.abs(x - 200) < 14 && y > 128 && y < 142) continue; t += 'M' + n(x) + ' ' + n(y) + 'h.1'; }
    var d = 'M157 108C164 124 180 124 200 123C220 124 236 124 243 108C242 132 224 150 200 150C176 150 158 132 157 108Z';
    return r_(P(d, cor, 'opacity=".2"') + '<g ' + T.clip(d) + '>' + S(t, 1.5, cor, .75) + '</g>');
  }
  if (id === 'bigode') return r_('', cheio('M200 124.5C192 119 184 121 180 133C187 129 194 130 200 128.5C206 130 213 129 220 133C216 121 208 119 200 124.5Z'));
  if (id === 'guidao') return r_('', cheio('M200 124.5C193 120 184 122 179 129C174 133 169 130 168 124C165 134 172 140 181 137C188 134 193 130 200 129C207 130 212 134 219 137C228 140 235 134 232 124C231 130 226 133 221 129C216 122 207 120 200 124.5Z'));
  if (id === 'cavanhaque') { var c = 'M185 140Q200 146 215 140Q217 152 208 157Q200 161 192 157Q183 152 185 140Z'; return r_(cheio(c) + fios(c, 24, 143, 155, 14), cheio(bigodinho(1))); }
  if (id === 'costeletas') return r_(espelho(cheio('M155.5 90L163 90C163 106 165 115 176 124C178 130 174 134 169 132C160 126 155 112 155.5 90Z')));
  if (id === 'curta') return r_(P(BARBA_CHEIA, cor, 'stroke="' + li + '" stroke-width="1.2" opacity=".92"') + fios(BARBA_CHEIA, 120, 112, 154, 44), cheio(bigodinho(2)));
  var g_ = id === 'longa'
    ? 'M156 96C158 112 164 123 176 124C185 125 190 121 200 122C210 121 215 125 224 124C236 123 242 112 244 96C250 118 252 136 243 148C252 160 240 176 230 176C234 190 218 200 210 195C208 208 192 208 190 195C182 200 166 190 170 176C160 176 148 160 157 148C148 136 150 118 156 96Z'
    : 'M156 98C158 112 163 122 175 124C184 125 189 121 200 122C211 121 216 125 225 124C237 122 242 112 244 98C248 116 249 132 241 143C244 154 232 164 222 163C218 172 182 172 178 163C168 164 156 154 159 143C151 132 152 116 156 98Z';
  s = cheio(g_) + fios(g_, id === 'longa' ? 130 : 80, 126, id === 'longa' ? 198 : 164, 46);
  return r_(s, cheio(bigodinho(id === 'longa' ? 9 : 5)));
}

/* ================================================================ cabelos (desenhados para w=42, topo 46) */
var CALOTA = 'M157 104C148 54 168 37 200 37C232 37 252 54 243 104C241 90 238 82 232 76C224 66 212 64 200 64C188 64 176 66 168 76C162 82 159 90 157 104Z';
function nuvem(T, pts, cor, li, cachos) {
  var s = pts.map(function (p) { return E(p[0], p[1], p[2] + 1.6, p[2] + 1.6, li); }).join('') + pts.map(function (p) { return E(p[0], p[1], p[2], p[2], cor); }).join('');
  var r = semente(17), t = '';
  pts.forEach(function (p) {
    for (var i = 0; i < cachos; i++) {
      var x = p[0] + (r() - .5) * p[2] * 1.3, y = p[1] + (r() - .5) * p[2] * 1.3;
      t += 'M' + n(x - 3) + ' ' + n(y) + 'q.6-4.4 4.2-3.4q3.2 1.6 .8 4.2';
    }
  });
  return s + S(t, 1.3, cla(cor, .28), .7);
}
function arco(cx, cy, rx, ry, a0, a1, k, r) {
  var p = [];
  for (var i = 0; i < k; i++) { var a = (a0 + (a1 - a0) * i / (k - 1)) * Math.PI / 180; p.push([n(cx + rx * Math.cos(a)), n(cy + ry * Math.sin(a)), r]); }
  return p;
}
function cabelo(T, id, cor, pele) {
  var li = esc(cor, .55), luz = cla(cor, .3), tras = '', frente = '';
  var F = T.lin(160, 30, 245, 150, [[0, cla(cor, .16)], [.5, cor], [1, esc(cor, .3)]]);
  function M(d) { return P(d, F, 'stroke="' + li + '" stroke-width="1.6" stroke-linejoin="round"'); }
  function fios(d, op) { return S(d, 1.7, luz, op || .65); }
  function tranca(x0, y0, x1, y1, k, r) {
    var s = '';
    for (var i = 0; i < k; i++) { var t = i / (k - 1); var x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; s += E(x, y, r, r * 1.25, cor, 'stroke="' + li + '" stroke-width="1.3"') + S('M' + n(x - r * .6) + ' ' + n(y - 2) + 'q' + n(r * .6) + ' 4 ' + n(r * 1.1) + ' 0', 1.1, luz, .6); }
    return s + E(x1, y1 + r * 1.3, r * .6, r * .5, '#f5c400');
  }
  var liso = fios('M172 56q16-13 36-12M224 52q13 9 16 24');
  switch (id) {
    case 'careca': frente = E(184, 58, 11, 5, '#fff', 'opacity=".3" transform="rotate(-22 184 58)"'); break;
    case 'raspado': {
      var d = 'M157.5 100C154 62 172 44.5 200 44.5C228 44.5 246 62 242.5 100C240 88 237 82 232 76C224 68 212 66 200 66C188 66 176 68 168 76C163 82 160 88 157.5 100Z';
      var r = semente(3), t = '';
      for (var i = 0; i < 260; i++) t += 'M' + n(155 + r() * 90) + ' ' + n(44 + r() * 56) + 'h.1';
      frente = P(d, cor, 'opacity=".55"') + '<g ' + T.clip(d) + '>' + S(t, 1.5, cor, .9) + '</g>'; break;
    }
    case 'curto': frente = M(CALOTA) + liso; break;
    case 'social': frente = M('M156 105C147 66 164 36 200 34C238 32 254 62 243 104C241 88 238 80 232 72C220 70 196 74 182 62C178 70 170 76 164 80C160 86 158 94 156 105Z') + S('M182 62Q178 50 183 38', 2, esc(cor, .6)) + fios('M188 46q24-8 46 10M192 57q20 6 36 2M166 62q4-10 12-16'); break;
    case 'topete': frente = M('M157 104C152 80 154 64 162 52C160 34 172 18 196 16C226 10 246 26 240 40C250 50 248 76 243 104C241 88 237 78 232 70C212 62 186 66 168 74C162 82 159 92 157 104Z') + fios('M170 48q4-22 32-26M184 54q8-22 44-20M200 60q14-12 34-9'); break;
    case 'franja': frente = M('M155 112C146 62 168 34 200 34C232 34 254 62 245 112C242 100 240 92 236 86Q228 82 224 88Q214 82 208 89Q198 82 190 89Q182 82 174 88Q166 82 164 86C160 92 157 100 155 112Z') + fios('M168 60q6 14 6 24M188 52q3 18 1 32M210 50q2 20 1 32M230 62q-2 12-4 22'); break;
    case 'moicano': {
      var rr = semente(9), tt = '';
      for (var j = 0; j < 170; j++) { var x = 156 + rr() * 88, y = 48 + rr() * 50; if (y > 72 && x > 166 && x < 234) continue; tt += 'M' + n(x) + ' ' + n(y) + 'h.1'; }
      frente = '<g ' + T.clip(CALOTA) + '>' + S(tt, 1.5, cor, .65) + '</g>' + M('M183 68C180 54 172 44 180 36L177 26L189 28L190 13L201 23L210 9L213 24L226 20L220 34C230 44 220 56 217 68Q200 62 183 68Z') + fios('M188 58q-2-20 6-30M200 60q0-24 9-38M211 60q3-16 9-26'); break;
    }
    case 'cacheado': frente = nuvem(T, arco(200, 80, 42, 37, 172, 368, 11, 13).concat(arco(200, 70, 26, 22, 190, 350, 6, 13), [[200, 56, 14], [178, 66, 11], [222, 66, 11]]), cor, li, 3); break;
    case 'crespo': frente = M(CALOTA) + nuvem(T, arco(200, 76, 40, 35, 182, 358, 15, 9).concat(arco(200, 68, 27, 20, 190, 350, 8, 10)), cor, li, 3); break;
    case 'black':
      tras = nuvem(T, arco(200, 84, 58, 54, 140, 400, 19, 19).concat(arco(200, 80, 34, 34, 150, 390, 11, 21), [[200, 70, 26]]), cor, li, 5);
      frente = nuvem(T, arco(200, 80, 40, 30, 202, 338, 8, 10), cor, cor, 3); break;
    case 'puffs':
      tras = nuvem(T, [[156, 44, 16], [146, 36, 13], [166, 34, 13], [146, 54, 12], [164, 52, 14]].concat([[244, 44, 16], [254, 36, 13], [234, 34, 13], [254, 54, 12], [236, 52, 14]]), cor, li, 4);
      frente = M(CALOTA) + fios('M200 39v24M176 48q6 8 8 18M224 48q-6 8-8 18') + espelho(S('M163 57q8-2 12-11', 4, '#f5c400')); break;
    case 'trancas': {
      var at = '', fr = '';
      [-52, -40, 40, 52].forEach(function (x) { at += tranca(200 + x * .9, 88, 200 + x * 1.15, 236, 16, 6.5); });
      [-44, 44].forEach(function (x) { fr += tranca(200 + x, 82, 200 + x * 1.12, 212, 15, 6); });
      tras = at; frente = M(CALOTA) + S('M200 39V64M186 40Q174 52 168 74M214 40Q226 52 232 74', 1.5, luz, .7) + fr; break;
    }
    case 'nago': {
      var l = '';
      [-30, -18, -6, 6, 18, 30].forEach(function (x) { l += 'M' + (200 + x * 1.15) + ' 68Q' + (200 + x * 1.2) + ' 48 ' + (200 + x * .55) + ' 40'; });
      var pontas = '';
      [-42, 42].forEach(function (x) { pontas += tranca(200 + x, 96, 200 + x * 1.18, 176, 10, 5); });
      tras = pontas; frente = M(CALOTA) + S(l, 2.6, mix(pele, cor, .35), .9); break;
    }
    case 'dreads': {
      var a = '', b = '';
      [-56, -46, -34, 34, 46, 56].forEach(function (x, i) { var d = 'M' + (200 + x * .6) + ' 60Q' + (200 + x * 1.1) + ' 70 ' + (200 + x * 1.08) + ' ' + (178 + (i % 3) * 14); a += S(d, 12, li) + S(d, 9.5, cor) + S(d, 6, luz, .5, 'stroke-dasharray="1 7"'); });
      [-44, 44].forEach(function (x) { var d = 'M' + (200 + x * .5) + ' 52Q' + (200 + x * 1.15) + ' 58 ' + (200 + x * 1.05) + ' 158'; b += S(d, 11, li) + S(d, 8.6, cor) + S(d, 5, luz, .5, 'stroke-dasharray="1 7"'); });
      tras = a; frente = M(CALOTA) + b + S('M180 62Q184 46 200 42M220 62Q216 46 200 42M200 62V42', 6, li, .6); break;
    }
    case 'coque': tras = ''; frente = E(200, 30, 20, 17, F, 'stroke="' + li + '" stroke-width="1.6"') + fios('M188 28q8-10 22-6M190 38q14 4 22-6') + M(CALOTA) + liso + S('M186 41q14 6 28 0', 4.5, '#9b1228'); break;
    case 'rabo': tras = M('M222 46C262 40 272 82 264 120C258 148 266 178 254 204C236 190 232 160 240 134C248 104 244 82 224 70Z') + fios('M250 70q10 26 0 62t4 58'); frente = M(CALOTA) + liso + S('M226 46q10 6 12 14', 6, '#f5c400'); break;
    case 'chanel':
      tras = M('M153 84C146 110 146 134 146 150Q160 160 176 150H224Q240 160 254 150C254 134 254 110 247 84C240 30 160 30 153 84Z');
      frente = M('M154 138C146 112 148 80 158 58C170 34 232 32 244 60C254 82 254 112 246 138Q238 140 236 132C240 110 238 90 232 78C214 78 190 74 178 60C174 70 170 74 165 80C160 92 161 114 164 132Q162 140 154 138Z') + fios('M186 50q18 18 48 22M160 92q-4 20 0 36M241 92q4 20-1 36'); break;
    case 'longo':
      tras = M('M154 84C142 130 146 200 138 262Q170 274 200 262Q230 274 262 262C254 200 258 130 246 84C240 28 160 28 154 84Z') + fios('M150 140q-2 60-4 112M250 140q2 60 4 112', .45);
      frente = M('M200 40C170 38 154 62 153 96C151 130 154 170 146 214Q158 220 168 212C160 170 164 130 164 106C168 86 190 74 200 54C210 74 232 86 236 106C236 130 240 170 232 212Q242 220 254 214C246 170 249 130 247 96C246 62 230 38 200 40Z') + fios('M186 50q-24 14-28 50M214 50q24 14 28 50M157 128q0 36-5 72M243 128q0 36 5 72'); break;
    case 'ondulado':
      tras = M('M154 84C136 108 156 130 142 152C126 176 150 190 138 214C130 236 152 252 170 244Q200 262 230 244C248 252 270 236 262 214C250 190 274 176 258 152C244 130 264 108 246 84C240 26 160 26 154 84Z') + fios('M150 110q-10 24 4 44t-6 50t10 32M250 110q10 24-4 44t6 50t-10 32', .5);
      frente = M('M196 40C166 38 148 66 154 98C158 114 142 128 150 146C158 164 140 180 152 200C162 204 170 196 166 186C156 172 174 158 166 142C158 128 172 118 164 104C166 84 184 72 196 56C208 74 232 74 236 104C228 118 242 128 234 142C226 158 244 172 234 186C230 196 238 204 248 200C260 180 242 164 250 146C258 128 242 114 246 98C252 66 228 34 196 40Z') + fios('M184 50q-22 12-24 44q-10 24-2 44M212 52q24 8 30 42q8 26 0 44'); break;
    case 'cacheadoLongo':
      tras = nuvem(T, arco(200, 84, 47, 44, 180, 360, 11, 17).concat([[152, 108, 17], [147, 132, 18], [152, 158, 17], [148, 184, 15], [168, 172, 16], [248, 108, 17], [253, 132, 18], [248, 158, 17], [252, 184, 15], [232, 172, 16]]), cor, li, 5);
      frente = nuvem(T, arco(200, 78, 40, 32, 184, 356, 10, 11).concat([[157, 100, 10], [155, 118, 9], [243, 100, 10], [245, 118, 9]]), cor, li, 3); break;
  }
  return {tras: tras, frente: frente};
}

/* ================================================================ acessórios de cabeça */
var CHAPEUS = {
  bone: {aba: 69, d: function (T, c) {
    return peca(T, 'M154 76C150 36 172 26 200 26C228 26 250 36 246 76Q200 64 154 76Z', c) + S('M200 27V66M178 30Q166 46 167 70M222 30Q234 46 233 70', 1.2, esc(c, .5), .8) +
      peca(T, 'M154 70Q200 56 246 70Q252 82 236 86Q200 72 164 86Q148 82 154 70Z', esc(c, .14), {sw: 5}) + E(200, 27, 5, 3, esc(c, .2));
  }},
  boina: {aba: 64, d: function (T, c) {
    return peca(T, 'M156 70C132 60 148 28 196 26C246 22 270 46 254 60C250 68 240 68 242 72Q200 56 156 70Z', c) + S('M156 70Q200 55 242 72', 5, esc(c, .35)) + S('M204 27q2-9 8-10', 4, esc(c, .3)) + E(226, 50, 6, 6, '#f5c400') + S('M226 46l1.4 3h3l-2.4 2 .9 3-2.9-1.8-2.9 1.8 .9-3-2.4-2h3Z', 1, '#9b1228');
  }},
  gorro: {aba: 71, d: function (T, c) {
    var s = peca(T, 'M154 82C146 40 170 18 200 18C230 18 254 40 246 82Q200 68 154 82Z', c);
    s += peca(T, 'M153 66Q200 50 247 66L248 84Q200 70 152 84Z', esc(c, .08), {sw: 5});
    var t = ''; for (var x = 160; x <= 240; x += 9) t += 'M' + x + ' ' + n(63 + Math.pow((x - 200) / 47, 2) * 4) + 'v13';
    return s + S(t, 1.5, esc(c, .45), .8);
  }},
  chapeu: {aba: 66, d: function (T, c) {
    return peca(T, 'M160 68C160 30 170 14 186 20Q200 26 214 20C230 14 240 30 240 68Z', c) + P('M160 52Q200 60 240 52L240 66Q200 74 160 66Z', '#2b0a14') +
      peca(T, 'M132 68Q150 54 200 56Q250 54 268 68Q254 82 200 74Q146 82 132 68Z', c, {sw: 6});
  }},
  capacete: {aba: 68, d: function (T, c) {
    var s = peca(T, 'M152 72C150 34 168 22 200 22C232 22 250 34 248 72Q200 60 152 72Z', c);
    s += peca(T, 'M190 23Q200 18 210 23L212 66H188Z', cla(c, .12), {sw: 5});
    s += peca(T, 'M144 72Q200 52 256 72Q260 82 246 81Q200 64 154 81Q140 82 144 72Z', c, {sw: 5});
    return s + S('M162 56q2-18 18-26', 4, '#fff', .55);
  }}
};
function oculos(id, R, c) {
  var dx = R.olho[0], x0 = 200 - dx, y = OY, ar = esc(c, .35);
  var lente, um;
  if (id === 'oculosRedondo') um = function (x) { return E(x, y, 13.5, 13.5, 'none', 'stroke="' + ar + '" stroke-width="2.6"'); };
  else if (id === 'oculosQuadrado') um = function (x) { return '<rect x="' + (x - 14) + '" y="' + (y - 10) + '" width="28" height="21" rx="5" fill="none" stroke="' + ar + '" stroke-width="3"/>'; };
  else um = function (x) { return P('M' + (x - 14) + ' ' + (y - 9) + 'H' + (x + 14) + 'Q' + (x + 15) + ' ' + (y + 12) + ' ' + x + ' ' + (y + 12) + 'Q' + (x - 15) + ' ' + (y + 12) + ' ' + (x - 14) + ' ' + (y - 9) + 'Z', '#1b1020', 'stroke="' + ar + '" stroke-width="2.6"') + S('M' + (x - 8) + ' ' + (y - 4) + 'l7-2M' + (x - 9) + ' ' + y + 'l3-1', 1.8, '#fff', .55); };
  var lw = id === 'oculosRedondo' ? 13.5 : 14;
  return um(x0) + um(200 + dx) + S('M' + (x0 + lw) + ' ' + (y - 3) + 'Q200 ' + (y - 8) + ' ' + (200 + dx - lw) + ' ' + (y - 3), 2.4, ar) +
    espelho(S('M' + (200 + dx + lw) + ' ' + (y - 3) + 'L' + (200 + R.w) + ' ' + (y - 5), 2.4, ar));
}

/* ================================================================ montagem */
function cor(v, p) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : p; }
function resolver(conf) {
  conf = conf || {};
  var o = {};
  CATEGORIAS.forEach(function (cat) {
    var ids = cat.itens.map(function (i) { return i.id; });
    if (cat.multi) {
      var v = conf[cat.id] == null ? PADRAO[cat.id] : [].concat(conf[cat.id]);
      o[cat.id] = v.filter(function (x, i) { return x !== 'nenhum' && ids.indexOf(x) >= 0 && v.indexOf(x) === i; });
    } else o[cat.id] = ids.indexOf(conf[cat.id]) >= 0 ? conf[cat.id] : PADRAO[cat.id];
    if (cat.cores) o[cat.id + 'Cor'] = cor(conf[cat.id + 'Cor'], PADRAO[cat.id + 'Cor']);
  });
  o.barbaCor = cor(conf.barbaCor, o.cabeloCor);
  return o;
}

function svg(conf, opcoes) {
  opcoes = opcoes || {};
  var c = resolver(conf), T = new Tela(), g = medidas(c.corpo), R = ROSTOS[c.rosto];
  var pele = PELES[c.pele], li = mix(pele, '#2b0a14', .6), som = mix(pele, '#4a0f28', .4);
  var luzPele = T.lin(160, 60, 250, 190, [[0, mix(pele, '#ffe3c4', .28)], [.5, pele], [1, mix(pele, som, .35)]]);
  var acs = c.acessorios, tem = function (a) { return acs.indexOf(a) >= 0; };
  var chapeu = acs.filter(function (a) { return CHAPEUS[a]; })[0];
  var vidro = acs.filter(function (a) { return a.indexOf('oculos') === 0; })[0];
  var blusa = BLUSA[c.blusa], pal = PALETO[c.paleto], sob = SOBRETUDO[c.sobretudo];
  var cab = cabelo(T, c.cabelo, c.cabeloCor, pele);
  var sx = Math.round(R.w / 42 * 1000) / 1000, dyTopo = R.m[0][1] - 46;
  var ajuste = 'translate(200 ' + dyTopo + ') scale(' + sx + ' 1) translate(-200 0)';
  function naCabeca(x) { return x ? '<g transform="translate(200 150) scale(1.14) translate(-200 -150)">' + x + '</g>' : ''; }
  function cabeloG(x) {
    if (!x) return '';
    if (chapeu) {                                             /* chapéu esconde o que ficaria acima da aba */
      var y = CHAPEUS[chapeu].aba - 4;
      x = '<g ' + T.clip('M0 ' + y + 'H400V600H0Z') + '>' + x + '</g>';
    }
    return G('cabelo', x, ajuste);
  }
  var s = '';
  if (opcoes.sombra !== false) s += E(200, 579, g.qd + 44, 9, '#1b0a25', 'opacity=".18"');
  s += naCabeca(cabeloG(cab.tras));
  if (c.blusa === 'moletom' || (sob && sob.capuz)) {
    var cc = sob && sob.capuz ? c.sobretudoCor : c.blusaCor, w = g.pesc + 22;
    s += G('capuz', peca(T, 'M' + (200 - w) + ' 172C' + (200 - w - 4) + ' 132 ' + (200 + w + 4) + ' 132 ' + (200 + w) + ' 172Z', esc(cc, .22)));
  }

  /* pernas, calçado, calça */
  var pernas = peca(T, pernaD(g, -2, 552, g.tor - 2), pele, {fundo: luzPele, linha: li});
  var curtaPerna = c.calca === 'bermuda' || c.calca === 'saia' || c.calca === 'saiaLonga';
  if (curtaPerna) s += G('pernas', pernas + espelho(S('M' + (200 + g.kx - 6) + ' 454q6 4 12 0', 1.4, li, .6)));
  s += G('tenis', calcado(c.tenis, T, g, c.tenisCor, pele, li));
  s += G('calca', CALCA[c.calca](T, g, c.calcaCor));

  /* pescoço */
  var pw = g.pesc;
  var pesc = 'M' + (200 - pw + 1) + ' 120L' + (200 - pw) + ' 160Q' + (200 - pw - 3) + ' 170 ' + (200 - pw - 16) + ' 176Q200 206 ' + (200 + pw + 16) + ' 176Q' + (200 + pw + 3) + ' 170 ' + (200 + pw) + ' 160L' + (200 + pw - 1) + ' 120Z';
  if (c.blusa === 'regata') s += G('peito', peca(T, tronco(g, 0, 300, pw, 8), pele, {fundo: luzPele, linha: li}));
  s += G('pescoco', peca(T, pesc, pele, {fundo: luzPele, linha: li, dentro: T.blur(4, E(200, R.q, 26, 10, som), .65)}));

  var ondeBlusa = s.length;
  /* blusa (e jardineira por cima) */
  var bl = blusaTronco(T, g, c.blusaCor, blusa);
  if (c.blusa !== 'regata') bl += dobrasTronco(g, c.blusaCor);
  if (blusa.cima) bl += blusa.cima(T, g, c.blusaCor);
  s += G('blusa', bl);
  if (c.calca === 'jardineira') s += G('jardineira', peitilho(T, g, c.calcaCor));
  if (c.calca !== 'jardineira' && !sob && (!pal || c.paleto === 'aberto') && (c.blusa === 'camisa' || c.blusa === 'gravata')) {
    var cinto = 'M' + (200 - g.wb - 1) + ' 297H' + (200 + g.wb + 1) + 'V307H' + (200 - g.wb - 1) + 'Z';
    s += P(cinto, '#3a2418', 'stroke="#1b0a10" stroke-width="1.4"') + P('M193 296h14v12h-14Z', 'none', 'stroke="#e8c35a" stroke-width="2.6"');
  }
  if (pal) s += G('paleto', pal.corpo(T, g, c.paletoCor));
  if (sob) s += G('sobretudo', sob.corpo(T, g, c.sobretudoCor));

  /* braços: só a camada de manga mais de fora aparece */
  var bracos = '';
  [-1, 1].forEach(function (l) {
    var manga = null, mc = null, f = 0, fundo = null, punho = null;
    if (sob && sob.manga) { mc = c.sobretudoCor; manga = 'longa'; f = 5.5; punho = c.sobretudo === 'cardiga' ? cla(mc, .18) : esc(mc, .08); }
    else if (pal && pal.manga) { mc = c.paletoCor; manga = 'longa'; f = 3.5; if (pal.xadrez) fundo = 'x'; }
    else if (blusa.manga) { mc = c.blusaCor; manga = blusa.manga; f = blusa.folga ? 3.5 : 1.5; punho = blusa.punho === 2 ? esc(mc, .18) : blusa.punho === 1 ? cla(mc, .2) : null; }
    var b = '';
    if (manga !== 'longa') {
      b += braco(T, g, l, pele, 0, null, luzPele);
      b += S('M' + (200 + l * (g.ex - g.a2 + 3)) + ' 264q' + (l * 5) + ' 1 ' + (l * 8) + ' -3', 1.3, li, .6);
    }
    b += mao(T, g, l, pele, li);
    if (manga === 'curta') {
      b += braco(T, g, l, mc, 2.5, 'curta');
      if (c.blusa === 'listrada') { var bd = bracoD(g, l, 2.5, 'curta').d; b += '<g ' + T.clip(bd) + '>' + S('M100 204H300M100 226H300', 8, cla(mc, .75), .92) + '</g>' + S(bd, 1.6, esc(mc, .68)); }
    } else if (manga === 'longa') {
      b += braco(T, g, l, mc, f, 'longa');
      if (fundo) { var xd = bracoD(g, l, f, 'longa').d; b += '<g ' + T.clip(xd) + '><rect x="80" y="150" width="240" height="200" fill="' + xadrez(T, mc) + '"/></g>' + S(xd, 1.6, esc(mc, .68)); }
      b += detalheManga(g, l, mc, f, punho);
      if (!punho) b += E(200 + l * (g.wx + g.a3 - 2), 317, 2, 2, cla(mc, .45));
    }
    bracos += b;
  });
  if (c.blusa === 'regata' && !pal && !sob) s = s.slice(0, ondeBlusa) + G('bracos', bracos) + s.slice(ondeBlusa);   /* regata cobre a raiz do braço */
  else s += G('bracos', bracos);

  if (tem('lenco')) s += G('lenco', lenco(T, g, c.acessoriosCor));
  if (tem('broche')) s += G('broche', broche(g));
  if (tem('megafone')) {
    var mx = 200 + g.wx + 2, mc2 = c.acessoriosCor;
    s += G('megafone', P('M' + (mx - 6) + ' 350H' + (mx + 6) + 'V370H' + (mx - 6) + 'Z', '#f4f0f5', 'stroke="#2b0a14" stroke-width="1.4"') +
      peca(T, 'M' + (mx - 7) + ' 366L' + (mx + 7) + ' 366L' + (mx + 24) + ' 414Q' + mx + ' 426 ' + (mx - 24) + ' 414Z', mc2, {sw: 7}) + E(mx, 415, 23, 7, esc(mc2, .45), 'stroke="#f4f0f5" stroke-width="3"'));
  }

  /* cabeça */
  var rosto = meia(R.m), h = '';
  h += espelho(E(200 + R.w + 2, 106, 8, 12.5, luzPele, 'stroke="' + li + '" stroke-width="1.6"') + S('M' + (200 + R.w + 2) + ' 100q5 2 2 8q-1 3-4 4', 1.3, li, .7));
  h += P(rosto, T.lin(165, 55, 250, 150, [[0, mix(pele, '#ffe3c4', .28)], [.55, pele], [1, mix(pele, som, .4)]]));
  var maq = c.maquiagem, mc = c.maquiagemCor, full = maq === 'completa';
  var dentro = T.blur(8, S('M' + (200 + R.w) + ' 66Q' + (200 + R.w - 2) + ' 130 204 ' + (R.q + 4), 13, som), .5);
  var blushCor = maq === 'blush' || full ? mc : '#ff5a6e', blushOp = maq === 'blush' || full ? .55 : .22;
  dentro += T.blur(4, E(200 - R.w * .62, 118, 9, 6, blushCor) + E(200 + R.w * .62, 118, 9, 6, blushCor), blushOp);
  h += '<g ' + T.clip(rosto) + '>' + dentro + '</g>' + S(rosto, 1.8, li, .85);
  var bb = c.barba === 'nenhum' ? null : barba(T, c.barba, R, c.barbaCor);
  if (bb && bb.baixo) h += G('barba', bb.baixo);
  var labio = maq === 'batom' || full ? mc : mix(pele, '#b03a4e', .5);
  h += G('boca', boca(R, labio, mix(li, '#2b0a14', .3), maq === 'batom' || full));
  if (bb && bb.bigode) h += G('bigode', bb.bigode);        /* o bigode fica por cima do lábio */
  h += G('nariz', nariz(R, pele, li));
  h += G('olhos', olhos(T, R, pele, c.rostoCor, li, maq === 'sombra' || full ? (full && maq === 'completa' ? mix(mc, '#5a1f82', .5) : mc) : null, maq === 'delineado' || full));
  h += G('sobrancelhas', sobrancelhas(R, mix(c.cabeloCor, '#1b0a10', .35)));
  if (maq === 'glitter') {
    var est = '';
    [[-27, 113, 3.2], [-33, 120, 2], [-22, 119, 1.7], [27, 113, 3.2], [33, 120, 2], [22, 119, 1.7], [-31, 92, 1.8], [31, 92, 1.8]].forEach(function (p) {
      var x = 200 + p[0], y = p[1], r = p[2] * 1.4;
      est += 'M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z';
    });
    h += P(est, cla(mc, .35), 'stroke="' + mc + '" stroke-width=".9"');
  }
  if (maq === 'luta') h += espelho(S('M' + (200 + R.w - 19) + ' 113l15-3', 3.4, mc) + S('M' + (200 + R.w - 18) + ' 119.5l14-3', 3.4, '#f5c400'));
  if (tem('piercing')) h += S('M' + (200 + R.nariz - 1) + ' 119.5a2.6 2.6 0 1 0 3.4 2', 1.5, '#dfe3ea');
  var cabecaCima = G('rosto', h);

  cabecaCima += cabeloG(cab.frente);
  if (tem('faixa')) cabecaCima += G('faixa', P('M' + (200 - 44) + ' 80Q200 54 244 80L242 68Q200 40 158 68Z', T.pano(c.acessoriosCor), 'stroke="' + esc(c.acessoriosCor, .65) + '" stroke-width="1.6"') + E(236, 66, 7, 6, c.acessoriosCor, 'stroke="' + esc(c.acessoriosCor, .65) + '" stroke-width="1.4"') + P('M238 62l15-10-3 13ZM240 68l15 3-11 7Z', c.acessoriosCor, 'stroke="' + esc(c.acessoriosCor, .65) + '" stroke-width="1.2"'), ajuste);
  if (tem('argolas')) cabecaCima += espelho(E(200 + R.w + 3, 126, 7, 8.5, 'none', 'stroke="#a87400" stroke-width="3.4"') + E(200 + R.w + 3, 125.5, 7, 8.5, 'none', 'stroke="#ffd94a" stroke-width="1.8"'));
  if (tem('brinco')) cabecaCima += espelho(E(200 + R.w + 3, 117.5, 3.2, 3.2, c.acessoriosCor, 'stroke="#fff6e6" stroke-width="1.2"'));
  if (vidro) cabecaCima += G('oculos', oculos(vidro, R, c.acessoriosCor));
  if (chapeu) cabecaCima += G('chapeu', '<g transform="translate(0 -5)">' + CHAPEUS[chapeu].d(T, c.acessoriosCor) + '</g>', ajuste);
  if (tem('fones')) {
    var fx = 200 + R.w + 5;
    cabecaCima += G('fones', S('M' + (400 - fx) + ' 100C' + (400 - fx - 10) + ' 8 ' + (fx + 10) + ' 8 ' + fx + ' 100', 6, '#2a2430') +
      espelho('<rect x="' + (fx - 4) + '" y="92" width="14" height="28" rx="7" fill="' + c.acessoriosCor + '" stroke="#1b0a10" stroke-width="1.8"/>'));
  }

  s += naCabeca(cabecaCima);

  var vb = opcoes.busto ? '76 -14 248 279' : '-2 -14 404 606';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"><defs>' + T.defs + '</defs>' + s + '</svg>';
}

function um(a) { return a[Math.floor(Math.random() * a.length)]; }
function sortear() {
  var c = {}, chance = {barba: .35, maquiagem: .35, paleto: .3, sobretudo: .18};
  CATEGORIAS.forEach(function (cat) {
    if (cat.multi) {
      var v = [], k = um([0, 1, 1, 2]);
      while (v.length < k) { var x = um(cat.itens).id; if (x !== 'nenhum' && v.indexOf(x) < 0) v.push(x); }
      c[cat.id] = v;
    } else if (chance[cat.id] != null && Math.random() > chance[cat.id]) c[cat.id] = 'nenhum';
    else c[cat.id] = um(cat.itens).id;
    if (cat.cores && cat.id !== 'barba') c[cat.id + 'Cor'] = um(cat.id === 'cabelo' && Math.random() < .8 ? cat.cores.slice(0, 8) : cat.cores);
  });
  return c;
}

var Boneco = {CATEGORIAS: CATEGORIAS, PADRAO: PADRAO, PELES: PELES, svg: svg, sortear: sortear};
raiz.Boneco = Boneco;
if (typeof module !== 'undefined' && module.exports) module.exports = Boneco;
})(typeof window !== 'undefined' ? window : globalThis);

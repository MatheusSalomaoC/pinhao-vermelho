/* Boneco do jogo "Luta de Classes" (v5): corpo inteiro em SVG, de frente ou na diagonal. JavaScript puro, sem dependências.
 *   Boneco.svg(conf, {busto, sombra, foco})  -> texto "<svg ...>"   foco: "rosto" | "tronco" | "pernas" | "pes" | "corpo"
 *   Boneco.svg(conf, {pose: "diagonal"})     -> para andar: três quartos, para baixo e para a direita (à esquerda: scaleX(-1)),
 *                                               mesmo viewBox, pés em x=200, y=579, peças com as classes bd-* que o boneco.css anima
 *   Boneco.sortear(conf?)                    -> conf aleatória (com conf, mantém o que é definitivo)
 *   Boneco.migrar(confAntiga)                -> conf nova (null -> null)
 *   Boneco.vestir(conf, idDaSkin)            -> cópia da conf com a peça do provador
 *   Boneco.CATEGORIAS / LUGARES / SKINS / PADRAO / PELES
 * conf: { genero: "feminino"|"masculino", peso, musculos, altura: 0..1, pele, rosto, olhosCor,
 *         cabelo, cabeloCor, barba, barbaCor?, maquiagem, maquiagemCor,
 *         acessorios: {lugar: id}, acessoriosCor: {id: "#hex"},
 *         blusa, blusaCor, paleto, paletoCor, sobretudo, sobretudoCor, calca, calcaCor, tenis, tenisCor }
 * Desenho: centro x=200, chão y=579. O corpo é desenhado na altura média e esticado a partir do chão;
 * a cabeça (queixo y=149) acompanha o pescoço.
 *
 * COMO AMPLIAR (roupa nova): acrescente o item em CATEGORIAS (ou em SKINS) e o desenho com o mesmo id na
 * tabela da peça (cabelo, barba, BLUSA, PALETO, SOBRETUDO, CALCA, CHAPEUS...). As roupas saem das medidas
 * do corpo (objeto g, função medidas), então servem em qualquer gênero, peso, músculo e altura.
 * Na diagonal, blusa, paletó, sobretudo, saia, cabelo, barba, maquiagem e acessório novos funcionam sozinhos (função dobra).
 * Só calça comprida (CALCA_D), calçado (sapatoD) e boné com aba para a frente (CHAPEU_D) precisam também de um desenho lá.
 * Nunca renomeie nem tire um id: há partidas salvas. */
(function (raiz) {
'use strict';

/* ================================================================ catálogo */
var CORES_CABELO = ['#1c1214', '#3b2219', '#6b3f25', '#9c6b3c', '#d9ab5f', '#b5491f', '#8e8690', '#ece7ee', '#9b1228', '#5a1f82', '#1f5f9e', '#e0568c'];
var CORES_ROUPA = ['#9b1228', '#5a1f82', '#f5c400', '#2d6cae', '#1a8d4f', '#fff3bd', '#f4f0f5', '#2a2430', '#6e4a55', '#e96a2c', '#e0568c', '#1d3557'];
var CORES_SOCIAL = ['#2a2430', '#1d3557', '#4a3a52', '#8f1024', '#5b4636', '#8c8490', '#c8ad7f', '#3f5c46', '#5a1f82', '#f1e9d8'];
var CORES_CALCA = ['#2f4f7f', '#27334d', '#2a2430', '#5b4636', '#b89968', '#5c6b45', '#8c8490', '#9b1228', '#5a1f82', '#e8e0d0'];
var CORES_CALCADO = ['#f4f0f5', '#2a2430', '#9b1228', '#f5c400', '#5a1f82', '#2d6cae', '#7a4a28', '#1a8d4f'];
var CORES_MAQ = ['#c2123a', '#9b1228', '#e0568c', '#7a2a5a', '#5a1f82', '#2d6cae', '#1a8d4f', '#f5c400', '#1c1214'];
var CORES_OLHO = ['#3a1a10', '#6b3a1c', '#8a6a2a', '#3f7a4a', '#3f6f9e', '#6d6a78', '#1b1014', '#a8763a', '#6e7f3a', '#2f8f86', '#7fb2d6', '#7a5a9a'];
var PELES = {p1: '#ffe0c8', p2: '#f6c6a4', p3: '#e8ab82', p4: '#d2956a', p5: '#bb7a4e', p6: '#9c5f3c', p7: '#7a4630', p8: '#5d3526', p9: '#42241b'};

function itens(s) { return s.split('|').map(function (t) { var p = t.split(':'); return {id: p[0], nome: p[1]}; }); }

var CORES_ACESSORIO = CORES_ROUPA.concat(['#e8b423', '#c9ccd4']);

var LUGARES = [{id: 'cabeca', nome: 'Cabeça'}, {id: 'olhos', nome: 'Óculos'}, {id: 'orelha', nome: 'Orelhas'},
  {id: 'nariz', nome: 'Nariz'}, {id: 'pescoco', nome: 'Pescoço'}, {id: 'peito', nome: 'Peito'}, {id: 'mao', nome: 'Mão'}];

/* acessórios: id:nome:lugar:cor padrão ('-' = não muda de cor) */
function acessorio(t) {
  var p = t.split(':');
  return {id: p[0], nome: p[1], lugar: p[2], cor: p[3] !== '-', corPadrao: p[3] !== '-' ? p[3] : null, foco: p[2] === 'mao' ? 'corpo' : p[2] === 'pescoco' || p[2] === 'peito' ? 'tronco' : 'rosto'};
}
var ACESSORIOS = ('oculosRedondo:Óculos redondo:olhos:#2a2430|oculosQuadrado:Óculos quadrado:olhos:#9b1228|oculosEscuro:Óculos escuro:olhos:#2a2430|' +
  'bone:Boné:cabeca:#9b1228|boina:Boina:cabeca:#9b1228|gorro:Gorro:cabeca:#5a1f82|chapeu:Chapéu:cabeca:#6e4a55|capacete:Capacete:cabeca:#f5c400|faixa:Faixa na cabeça:cabeca:#f5c400|' +
  'palha:Chapéu de palha:cabeca:#d9b15f|pescador:Chapéu de pescador:cabeca:#3f5c46|viseira:Viseira:cabeca:#2d6cae|bandana:Bandana:cabeca:#9b1228|turbante:Turbante:cabeca:#e96a2c|flores:Coroa de flores:cabeca:#e0568c|' +
  'gatinho:Óculos gatinho:olhos:#9b1228|aviador:Óculos aviador:olhos:#e8b423|protecao:Óculos de proteção:olhos:#2d6cae|coracao:Óculos de coração:olhos:#e0568c|leitura:Óculos de leitura:olhos:#6e4a55|' +
  'argolas:Brinco de argola:orelha:#e8b423|brinco:Brinco de ponto:orelha:#e8b423|fones:Fones:orelha:#2a2430|brincoLongo:Brinco comprido:orelha:#e8b423|gota:Brinco de gota:orelha:#2d6cae|pena:Brinco de pena:orelha:#1a8d4f|alargador:Alargador:orelha:#2a2430|lapis:Lápis na orelha:orelha:#f5c400|' +
  'piercing:Piercing:nariz:#c9ccd4|pontinho:Pontinho:nariz:#e8b423|septo:Argola no meio:nariz:#c9ccd4|curativo:Curativo:nariz:#e8b98f|' +
  'lenco:Lenço no pescoço:pescoco:#9b1228|cachecol:Cachecol:pescoco:#1a8d4f|corrente:Corrente:pescoco:#e8b423|contas:Colar de contas:pescoco:#e96a2c|pingente:Pingente:pescoco:#2d6cae|borboleta:Gravata-borboleta:pescoco:#2a2430|' +
  'broche:Broche do pinhão:peito:-|botton:Botton liso:peito:#1a8d4f|laco:Laço de fita:peito:#9b1228|cravo:Flor na lapela:peito:#9b1228|cracha:Crachá:peito:#2d6cae|lencoBolso:Lenço de bolso:peito:#f4f0f5|' +
  'megafone:Megafone:mao:#f5c400|livro:Livro:mao:#9b1228|caneca:Caneca de café:mao:#f4f0f5|bandeirinha:Bandeirinha:mao:#9b1228|flor:Flor:mao:#e0568c|guardaChuva:Guarda-chuva:mao:#2a2430').split('|').map(acessorio);
/* acessórios que só existem no provador */
var ACESSORIOS_SKIN = ['boinaPinhao:Boina do Pinhão:cabeca:#5a1f82', 'boinaEpoca:Boina de época:cabeca:#6e4a55'].map(acessorio);
var ACESSORIO = {};
ACESSORIOS.concat(ACESSORIOS_SKIN).forEach(function (a) { ACESSORIO[a.id] = a; });

/* peças do provador e da vitrine "em breve": não entram em CATEGORIAS nem no sortear() */
var SKINS = [
  {id: 'camisetaPortal', nome: 'Camiseta do Pinhão', foco: 'tronco',
    muda: {blusa: 'camisetaPortal', blusaCor: '#5a1f82', paleto: 'nenhum', sobretudo: 'nenhum'}},
  {id: 'jaquetaPinhao', nome: 'Jaqueta do Pinhão', foco: 'tronco',
    muda: {paleto: 'jaquetaPinhao', paletoCor: '#5a1f82', sobretudo: 'nenhum'}},
  {id: 'macacaoOperario', nome: 'Macacão de operário', foco: 'corpo',
    muda: {blusa: 'macacaoTopo', blusaCor: '#2d6cae', calca: 'macacao', calcaCor: '#2d6cae', paleto: 'nenhum', sobretudo: 'nenhum', tenis: 'bota', tenisCor: '#7a4a28', acessorios: {cabeca: 'capacete'}}},
  {id: 'epocaColete', nome: 'Começo do século 20: colete e boina', foco: 'corpo',
    muda: {blusa: 'camisaEpoca', blusaCor: '#f1e9d8', paleto: 'coleteEpoca', paletoCor: '#5b4636', calca: 'calcaEpoca', calcaCor: '#4a4650', sobretudo: 'nenhum', tenis: 'bota', tenisCor: '#3a2418', acessorios: {cabeca: 'boinaEpoca'}}},
  {id: 'epocaXale', nome: 'Começo do século 20: saia longa e xale', foco: 'corpo',
    muda: {blusa: 'blusaEpoca', blusaCor: '#f1e9d8', paleto: 'xale', paletoCor: '#8f1024', calca: 'saiaEpoca', calcaCor: '#34404e', sobretudo: 'nenhum', tenis: 'bota', tenisCor: '#3a2418'}},
  {id: 'boinaPinhao', nome: 'Boina do Pinhão', foco: 'rosto', muda: {acessorios: {cabeca: 'boinaPinhao'}}}
];
var SKIN_PECAS = {};
SKINS.forEach(function (k) {
  Object.keys(k.muda).forEach(function (c) { if (c !== 'acessorios' && !/Cor$/.test(c)) (SKIN_PECAS[c] = SKIN_PECAS[c] || []).push(k.muda[c]); });
});

function cat(id, nome, foco, fixo, lista, cores, multi) {
  var c = {id: id, nome: nome, itens: typeof lista === 'string' ? (lista ? itens(lista) : []) : lista, multi: !!multi, fixo: !!fixo, foco: foco};
  if (cores) c.cores = cores;
  return c;
}
var CATEGORIAS = [
  cat('pele', 'Tom de pele', 'rosto', 1, 'p1:Tom 1|p2:Tom 2|p3:Tom 3|p4:Tom 4|p5:Tom 5|p6:Tom 6|p7:Tom 7|p8:Tom 8|p9:Tom 9'),
  cat('rosto', 'Rosto', 'rosto', 1, 'oval:Oval|redondo:Redondo|quadrado:Quadrado|coracao:Coração|comprido:Comprido|triangular:Triangular|losango:Losango|retangular:Retangular|cheio:Bochechudo|fino:Fino'),
  cat('olhos', 'Cor dos olhos', 'rosto', 1, '', CORES_OLHO),                /* só cor: conf.olhosCor */
  cat('cabelo', 'Cabelo', 'rosto', 0, 'careca:Careca|raspado:Raspado|curto:Curto|social:Repartido de lado|topete:Topete|franja:Franja|moicano:Moicano|cacheado:Cacheado curto|crespo:Crespo curto|black:Black power|puffs:Dois coques crespos|trancas:Tranças longas|nago:Tranças nagô|dreads:Dreads|coque:Coque|rabo:Rabo de cavalo|chanel:Chanel|longo:Longo liso|ondulado:Longo ondulado|cacheadoLongo:Cacheado longo|degrade:Degradê|militar:Militar|undercut:Raspado dos lados|samurai:Coque samurai|topeteAlto:Topete alto|blackRisco:Black baixo com risco|dreadsCurtos:Dreads curtos|franjaCaida:Franja caída|calvicie:Calvo com lados|mullet:Mullet|longoPreso:Longo preso|trancasCurtas:Tranças curtas', CORES_CABELO),
  cat('barba', 'Barba e bigode', 'rosto', 0, 'nenhum:Nenhum|porfazer:Por fazer|bigode:Bigode|guidao:Bigode guidão|cavanhaque:Cavanhaque|costeletas:Costeletas|curta:Barba curta|cheia:Barba cheia|longa:Barba longa|bigodeFino:Bigode fino|morsa:Bigodão|ferradura:Bigode ferradura|mosca:Mosca|ancora:Âncora|contorno:Contorno fino|semBigode:Barba sem bigode|suicas:Suíças com bigode|trancada:Barba trançada', CORES_CABELO),
  cat('maquiagem', 'Maquiagem', 'rosto', 0, 'nenhum:Nenhuma|blush:Blush|batom:Batom|delineado:Delineado|sombra:Sombra|completa:Completa|glitter:Brilho|luta:Pintura de luta|gloss:Brilho labial|cilios:Cílios longos|sardas:Sardas|gatinho:Gatinho colorido|esfumado:Esfumado|doisTons:Boca de dois tons|pedrinhas:Pedrinhas|carnaval:Carnaval', CORES_MAQ),
  cat('acessorios', 'Acessórios', 'rosto', 0, ACESSORIOS, CORES_ACESSORIO, true),
  cat('blusa', 'Blusa', 'tronco', 0, 'camiseta:Camiseta|listrada:Camiseta listrada|pinhao:Camiseta com selo|regata:Regata|camisa:Camisa social|gravata:Camisa com gravata|polo:Polo|gola:Gola alta|moletom:Moletom com capuz|raglan:Camiseta de duas cores|decoteV:Decote em V|cropped:Camiseta curta|marinheira:Listrada de manga longa|flanela:Camisa xadrez|florida:Camisa florida|sueter:Suéter de losangos', CORES_ROUPA),
  cat('paleto', 'Paletó', 'tronco', 0, 'nenhum:Nenhum|social:Paletó social|trespassado:Trespassado|aberto:Blazer aberto|xadrez:Paletó xadrez|colete:Colete|refletivo:Colete refletivo|jaquetaJeans:Jaqueta jeans|couro:Jaqueta de couro|bomber:Jaqueta esportiva|golaReta:Paletó de gola reta|smoking:Smoking|coleteTrico:Colete de tricô', CORES_SOCIAL),
  cat('sobretudo', 'Sobretudo', 'corpo', 0, 'nenhum:Nenhum|longo:Sobretudo longo|trench:Capa com cinto|chuva:Capa de chuva|cardiga:Cardigã longo|parka:Parca com capuz|quimono:Quimono|jaleco:Jaleco|acolchoado:Casaco acolchoado', CORES_SOCIAL),
  cat('calca', 'Calça e saia', 'pernas', 0, 'jeans:Jeans|social:Calça social|cargo:Cargo|moletom:Moletom|jardineira:Jardineira|bermuda:Bermuda|saia:Saia curta|saiaLonga:Saia longa|skinny:Calça justa|pantalona:Pantalona|rasgada:Jeans rasgado|short:Short|saiaPregas:Saia de pregas|saiaFlorida:Saia florida', CORES_CALCA),
  cat('tenis', 'Calçado', 'pes', 0, 'tenis:Tênis|canoAlto:Tênis cano alto|bota:Bota de trabalho|social:Sapato social|sapatilha:Sapatilha|chinelo:Chinelo|corrida:Tênis de corrida|coturno:Coturno|galocha:Galocha|mocassim:Mocassim|sandalia:Sandália|alpargata:Alpargata', CORES_CALCADO)
];

var PADRAO = {genero: 'feminino', peso: .5, musculos: .3, altura: .5, pele: 'p4', rosto: 'oval', olhosCor: '#3a1a10', cabelo: 'curto', cabeloCor: '#1c1214',
  barba: 'nenhum', maquiagem: 'nenhum', maquiagemCor: '#c2123a', acessorios: {}, acessoriosCor: {},
  blusa: 'camiseta', blusaCor: '#9b1228', paleto: 'nenhum', paletoCor: '#2a2430', sobretudo: 'nenhum', sobretudoCor: '#5b4636',
  calca: 'jeans', calcaCor: '#2f4f7f', tenis: 'tenis', tenisCor: '#f4f0f5'};
/* barbaCor não está no padrão de propósito: sem escolha, a barba usa a cor do cabelo. */

/* ================================================================ base de desenho */
function hex2(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
function mix(a, b, t) { var x = hex2(a), y = hex2(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); }
function esc(c, t) { return mix(c, '#1b0a25', t == null ? .25 : t); }
function cla(c, t) { return mix(c, '#fff6e6', t == null ? .25 : t); }
function n(v) { return Math.round(v * 10) / 10; }
function n3(v) { return Math.round(v * 1000) / 1000; }

var cont = 0;
function Tela() {
  var t = this;
  t.p = 'bn' + (++cont) + Math.floor(Math.random() * 1e6).toString(36) + '-';
  t.k = 0;
  t.defs = '';
  t.clips = {};
  t.memo = {};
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
  this.clips[i] = '<path d="' + d + '"/>';
  return 'clip-path="url(#' + i + ')"';
};
/* mancha macia (blush, sombra): três elipses fracas, sem filtro nem degradê radial */
Tela.prototype.mancha = function (x, y, rx, ry, c, op) {
  var a = n3((op == null ? 1 : op) * .24);
  return [1.3, .95, .62].map(function (k) { return E(x, y, rx * k, ry * k, c, 'opacity="' + a + '"'); }).join('');
};
/* sombra por dentro da borda: dois traços, o de fora mais fraco (usar recortado na própria forma) */
function sombraBorda(d, w, c, t) { return S(d, n(w * 1.2), c, .2, t) + S(d, n(w * .55), c, .26, t); }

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
  m += T.diag ? S(d, n((o.sw || 11) * .9), esc(cor, .6), .3, 'transform="translate(-3.5 -2)"') : sombraBorda(d, o.sw || 11, esc(cor, .6), 'transform="translate(-3.5 -2)"');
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

/* ================================================================ corpo: medidas contínuas
 * p = peso, m = músculos (0..1). Meias larguras na altura média: sw ombro, cin cintura, qd quadril,
 * peito, pesc pescoço, a1/a2/a3 braço (alto, cotovelo, pulso), joe joelho, tor tornozelo. */
function medidas(genero, p, m) {
  var f = genero === 'feminino';
  var g = {fem: f, p: p, m: m,
    sw: f ? 48 + 17 * p + 9 * m : 64 + 18 * p + 12 * m,          /* masculino: ombros bem mais largos */
    pesc: f ? 12.5 + 4 * p + 3 * m : 17 + 4.5 * p + 5.5 * m,
    cin: f ? 35 + 29 * p + 4 * m : 46 + 30 * p + 5 * m,          /* feminino: cintura marcada; masculino: tronco reto */
    qd: f ? 50 + 29 * p + 3 * m : 42 + 28 * p + 3 * m,           /* feminino: quadril mais largo */
    a1: f ? 10.5 + 6 * p + 6 * m : 11.5 + 6 * p + 8.5 * m,
    a2: f ? 8.5 + 4 * p + 3 * m : 9 + 4 * p + 4.5 * m,
    a3: f ? 6.8 + 2.6 * p + 1.6 * m : 7.6 + 2.6 * p + 2.2 * m,
    joe: 12 + 8 * p + (f ? 2.5 : 3.5) * m,
    tor: 9 + 3.5 * p + (f ? 1.5 : 2) * m,
    ycin: f ? 278 : 284};
  g.peito = f ? Math.max(g.sw - 9, g.cin + 5) : Math.max(g.sw - 10, g.cin + 1) + 2 * m;
  g.sx = g.sw - g.a1;                                              /* ombro */
  g.ex = Math.max(g.sw - g.a1 * .5 + 7, g.cin + g.a2 * .4 + 4, g.qd * (f ? .87 : .72) + g.a2 * .7);   /* cotovelo */
  g.wx = Math.max(g.qd + g.a3 + 3, g.cin + g.a3 + 5, g.ex + (f ? 0 : 2));        /* pulso */
  g.ax = Math.max(g.tor + 7, g.qd * .5);                           /* tornozelo */
  g.kx = (g.ax + g.qd * .5) / 2;                                   /* joelho */
  g.wb = Math.min(lado(g, 296), g.qd + 1);                        /* cós: nunca passa da blusa */
  return g;
}
/* meia largura do tronco numa altura entre a cintura e o quadril */
function lado(g, y) {
  var t = Math.max(0, Math.min(1, (y - g.ycin) / (318 - g.ycin)));
  return g.cin + (g.qd - g.cin) * t * t * (3 - 2 * t);
}
/* lateral direita (l=1) do ombro ao quadril; volta=true desenha de baixo para cima */
function lateral(g, f, l, volta) {
  var pts = [[g.sw - 8, 216], [g.sw - 8, 228], [g.peito, 230], [g.peito, 242], [g.peito, 258], [g.cin, g.ycin - 18], [g.cin, g.ycin], [g.cin, g.ycin + 14], [g.qd, 304], [g.qd, 318]];
  if (volta) pts.reverse();
  var d = '';
  for (var i = 1; i < pts.length; i += 3) d += 'C' + [0, 1, 2].map(function (k) { var q = pts[i + k]; return n(200 + l * (q[0] + f)) + ' ' + q[1]; }).join(' ');
  return d;
}

/* tronco: folga = quanto a peça sobra do corpo; fim = barra; nk = meia gola; fundo = descida do decote */
function tronco(g, f, fim, nk, fundo, abre) {
  var sw = g.sw + f, qd = g.qd + f, a = g.a1, aba = abre || 0, tz = g.m * 7;
  function R(x) { return n(200 + x); }
  function L(x) { return n(200 - x); }
  var d = 'M' + R(nk) + ' 159C' + R(nk + 8) + ' ' + n(169 - tz) + ' ' + R(sw - a * 1.3) + ' ' + n(167 - tz * .3) + ' ' + R(sw - a * .55) + ' 180C' + R(sw - 2) + ' 189 ' + R(sw - 6) + ' 201 ' + R(sw - 8) + ' 216';
  d += lateral(g, f, 1);
  d += 'L' + R(qd + aba) + ' ' + fim + 'Q200 ' + (fim + 6) + ' ' + L(qd + aba) + ' ' + fim + 'L' + L(qd) + ' 318';
  d += lateral(g, f, -1, true);
  d += 'C' + L(sw - 6) + ' 201 ' + L(sw - 2) + ' 189 ' + L(sw - a * .55) + ' 180C' + L(sw - a * 1.3) + ' ' + n(167 - tz * .3) + ' ' + L(nk + 8) + ' ' + n(169 - tz) + ' ' + L(nk) + ' 159';
  d += 'C' + L(nk) + ' ' + n(159 + fundo * 1.33) + ' ' + R(nk) + ' ' + n(159 + fundo * 1.33) + ' ' + R(nk) + ' 159Z';
  return d;
}
/* volume do corpo por cima da roupa fechada: busto, peitoral e barriga (sombras leves) */
function volume(g, c) {
  var e = esc(c, .6), s = '', ch = g.peito, d;
  if (g.fem) {
    d = 'M' + n(200 - ch * .82) + ' 238Q' + n(200 - ch * .5) + ' 257 ' + n(200 - 5) + ' 244';
    s += espelho(S(d, 5, e, .12) + S(d, 1.5, e, .2));
  } else if (g.m > .35) {
    d = 'M' + n(200 - ch * .78) + ' 236Q' + n(200 - ch * .42) + ' 248 196 238';
    s += espelho(S(d, 5, e, n(g.m * .16)) + S(d, 1.5, e, n(g.m * .3)));
  }
  if (g.p > .5) {
    d = 'M' + n(200 - g.cin * .72) + ' ' + (g.ycin + 16) + 'Q200 ' + (g.ycin + 36) + ' ' + n(200 + g.cin * .72) + ' ' + (g.ycin + 16);
    s += S(d, 7, e, n((g.p - .5) * .24)) + S(d, 1.6, e, n((g.p - .5) * .45));
  }
  return s;
}

/* ---------------- braços: lado = -1 (esquerda da tela) ou 1 */
function bracoPts(g, l, f, corte) {
  function p(x, y) { return [200 + l * x, y]; }
  function entre(a, b, t) { return a + (b - a) * t; }
  var a1 = g.a1 + f, a2 = g.a2 + f, a3 = g.a3 + f;
  var fora = [p(g.sx - a1 * .7, 181), p(g.sx + a1 * .4, 179.5), p(g.sx + a1 + .5, 198)];
  var dentro = [p(g.sx - g.a1 * .8 - f * .3, 224)];
  var biceps = 2.8 * g.m;
  if (corte === 'curta') {
    fora.push(p(entre(g.sx + a1, g.ex + a2, .54) + biceps + 1, 232));
    dentro.unshift(p(entre(g.sx - g.a1 * .8, g.ex - g.a2, .27) - f - 1, 235));
  } else {
    fora.push(p(entre(g.sx + a1, g.ex + a2, .48) + biceps, 228), p(g.ex + a2, 261), p(entre(g.ex + a2, g.wx + a3, .4) + 1.2 * g.m, 288), p(g.wx + a3, 327));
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
  s += '<g ' + T.clip(b.d) + '>' + sombraBorda(b.linha, 9, esc(cor, .6), 'transform="translate(-3 -1)"') + '</g>';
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
  s += '<g ' + T.clip(d) + '>' + sombraBorda(d, 6, mix(pele, '#4a0f28', .4), 'transform="translate(-2 -1)"') + '</g>';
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
    return calcaBase(T, g, c, 1.5, null, e + espelho(S('M' + (200 + g.kx + 3) + ' 372V428', n(g.joe * .9), cla(c, .3), .1) + S('M' + (200 + g.kx + 3) + ' 380V420', n(g.joe * .45), cla(c, .3), .12)));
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
  saiaLonga: function (T, g, c) { return saia(T, g, c, 512, 17); },
  skinny: function (T, g, c) {
    return calcaBase(T, g, c, .4, g.tor, espelho(S('M' + (200 + g.wb - 3) + ' 310Q' + (200 + g.wb - 9) + ' 328 ' + (200 + g.wb * .4) + ' 327', 1.2, cla(c, .4), .9) + S('M' + n(200 + g.ax - 6) + ' 520q6 3 12 0M' + n(200 + g.ax - 6) + ' 530q6 3 12 0', 1.3, esc(c, .5), .7)));
  },
  pantalona: function (T, g, c) {
    return calcaBase(T, g, c, 4, Math.min(g.tor + 15, g.ax + 1), espelho(S('M' + (200 + g.qd * .48) + ' 334L' + (200 + g.kx + 2) + ' 455L' + (200 + g.ax + 3) + ' 545', 1.4, cla(c, .35), .7) + S('M' + n(200 + g.ax + 9) + ' 480V546', 1.4, esc(c, .5), .5)));
  },
  rasgada: function (T, g, c) {
    var x = 200 + g.kx, w = g.joe * .72, r = '';
    [[444, 1], [462, .8], [392, .6]].forEach(function (q) { r += P('M' + n(x - w * q[1]) + ' ' + q[0] + 'Q' + n(x) + ' ' + (q[0] - 4) + ' ' + n(x + w * q[1]) + ' ' + q[0] + 'L' + n(x + w * q[1] * .8) + ' ' + (q[0] + 8) + 'Q' + n(x) + ' ' + (q[0] + 11) + ' ' + n(x - w * q[1] * .85) + ' ' + (q[0] + 8) + 'Z', g.pele, 'stroke="' + cla(c, .6) + '" stroke-width="1.8"') + S('M' + n(x - w * q[1] * .8) + ' ' + (q[0] + 4) + 'q' + n(w * q[1] * .8) + ' 2 ' + n(w * q[1] * 1.6) + ' 0', 1.1, cla(c, .7)); });
    return CALCA.jeans(T, g, c) + espelho(r);
  },
  short: function (T, g, c) {
    return peca(T, pernaD(g, 3, 388), c) + S('M200 308V354', 1.6, esc(c, .6)) + espelho(S('M' + (200 + Math.max(2, g.kx - g.joe - 2)) + ' 380H' + n(200 + g.qd), 1.2, cla(c, .45)) + S('M' + (200 + g.wb - 3) + ' 310Q' + (200 + g.wb - 8) + ' 330 ' + (200 + g.wb * .35) + ' 328', 1.2, cla(c, .45), .9)) + cos(g, c);
  },
  saiaPregas: function (T, g, c) {
    var w = g.wb, b = Math.max(g.qd + 4, g.kx + g.joe + 4) + 18, d = '';
    [-.8, -.6, -.4, -.2, 0, .2, .4, .6, .8].forEach(function (k) { d += 'M' + n(200 + k * w) + ' 312L' + n(200 + k * b) + ' ' + n(454 - k * k * 6); });
    return saia(T, g, c, 450, 18, 1) + S(d, 1.6, esc(c, .5), .7) + S(d, 3, cla(c, .4), .16, 'transform="translate(3 0)"');
  },
  saiaFlorida: function (T, g, c) { return saia(T, g, c, 492, 22, 1, flores(T, c)); }
};
/* calças que deixam a perna de fora */
var PERNA_NUA = ['bermuda', 'short', 'saia', 'saiaLonga', 'saiaPregas', 'saiaFlorida', 'saiaEpoca'];
/* estampa de flores para pano */
function flores(T, c) {
  var i = T.id(), claro = hex2(c)[0] + hex2(c)[1] + hex2(c)[2] > 520, a = claro ? '#e0568c' : '#fff3bd', b = claro ? '#1a8d4f' : cla(c, .5), s = '';
  [[11, 11], [33, 30]].forEach(function (q) { for (var k = 0; k < 5; k++) { var g_ = k * 72 * Math.PI / 180; s += E(q[0] + Math.sin(g_) * 4.4, q[1] - Math.cos(g_) * 4.4, 3, 3, a); } s += E(q[0], q[1], 2.2, 2.2, '#f5c400'); });
  T.defs += '<pattern id="' + i + '" patternUnits="userSpaceOnUse" width="44" height="40">' + s + '<path d="M27 8q5-5 9 0q-5 4-9 0ZM7 30q5-5 9 0q-5 4-9 0Z" fill="' + b + '"/></pattern>';
  return 'url(#' + i + ')';
}
function estampado(fundo, d) { return '<path d="' + (d || 'M60 140H340V560H60Z') + '" fill="' + fundo + '"/>'; }
function saia(T, g, c, fim, aba, lisa, estampa) {
  var w = g.wb + 1, q = g.qd + 4, b = Math.max(q, g.kx + g.joe + 4) + aba;
  var d = 'M' + (200 - w) + ' 296H' + (200 + w) + 'C' + (200 + q) + ' 316 ' + (200 + q) + ' 340 ' + (200 + q + 1) + ' 350L' + (200 + b) + ' ' + fim +
    'Q200 ' + (fim + 10) + ' ' + (200 - b) + ' ' + fim + 'L' + (200 - q - 1) + ' 350C' + (200 - q) + ' 340 ' + (200 - q) + ' 316 ' + (200 - w) + ' 296Z';
  var dobras = '';
  [-.62, -.22, .22, .62].forEach(function (k) { dobras += 'M' + n(200 + k * w) + ' 318L' + n(200 + k * b) + ' ' + (fim + 2); });
  return peca(T, d, c, {dentro: estampa ? estampado(estampa) : ''}) + (lisa && !estampa ? '' : S(dobras, 1.5, esc(c, .5), .55)) + cos(g, c);
}
function peitilho(T, g, c) {
  var w = +n(Math.min(g.cin * .72, 31)), li = esc(c, .65);
  var s = espelho(P('M' + n(200 + w - 10) + ' 232L' + (200 + g.pesc + 7) + ' 170L' + (200 + g.pesc + 16) + ' 172L' + n(200 + w) + ' 234Z', T.pano(c), 'stroke="' + li + '" stroke-width="1.5" stroke-linejoin="round"'));
  s += peca(T, 'M' + (200 - w) + ' 228H' + (200 + w) + 'L' + n(200 + g.wb) + ' 298L' + n(200 + g.qd + 4) + ' 322Q200 330 ' + n(200 - g.qd - 4) + ' 322L' + n(200 - g.wb) + ' 298Z', c) + S('M' + (200 - g.wb) + ' 300H' + (200 + g.wb), 1.4, li);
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
  var luzPe = T.lin(x - w, 520, x + w, 590, [[0, cla(c, .16)], [.5, c], [1, esc(c, .16)]]);
  function solado(cor, alto) {
    return P('M' + (x - w) + ' ' + (578 - alto) + 'Q' + x + ' ' + (578 - alto + 4) + ' ' + (x + w + 4) + ' ' + (578 - alto) + 'Q' + (x + w + 5) + ' 579 ' + (x + w - 5) + ' 579H' + (x - w + 4) + 'Q' + (x - w - 1) + ' 579 ' + (x - w) + ' ' + (578 - alto) + 'Z', cor, 'stroke="' + l + '" stroke-width="1.5"');
  }
  function cadarco(y, k, cor) { var d = ''; for (var i = 0; i < k; i++) d += 'M' + (x - 5) + ' ' + (y + i * 5) + 'l10 2.5'; return S(d, 1.8, cor); }
  var claro = hex2(c)[0] + hex2(c)[1] + hex2(c)[2] > 520;
  var cad = claro ? '#6e4a55' : '#f4f0f5';
  if (id === 'tenis') s = peca(T, forma(540, 565), c, {sw: 4, fundo: luzPe}) + E(x + 1, 568, w - 3, 6, cla(c, .25), 'stroke="' + l + '" stroke-width="1.2"') + cadarco(551, 3, cad) + solado('#f1ebe2', 8);
  else if (id === 'canoAlto') s = peca(T, forma(g.nua ? 522 : 540, 565), c, {sw: 4, fundo: luzPe}) + E(x + 1, 568, w - 3, 6, '#f1ebe2', 'stroke="' + l + '" stroke-width="1.2"') + cadarco(g.nua ? 530 : 545, g.nua ? 6 : 3, cad) + solado('#f1ebe2', 8) + (g.nua ? S('M' + (x - w + 3) + ' 530H' + (x + w - 4), 3, '#f1ebe2') : '');
  else if (id === 'bota') s = peca(T, forma(518, 563), c, {sw: 6, fundo: luzPe}) + S('M' + (x - w + 4) + ' 562Q' + x + ' 552 ' + (x + w + 1) + ' 562', 1.5, l) + cadarco(526, 5, '#f5c400') + P('M' + (x - w + 3) + ' 518H' + (x + w - 4) + 'V525H' + (x - w + 3) + 'Z', esc(c, .3)) + solado('#2a1c18', 10);
  else if (id === 'social') s = peca(T, forma(545, 566), c, {sw: 5, fundo: luzPe}) + S('M' + (x - 7) + ' 564Q' + x + ' 556 ' + (x + 8) + ' 564', 1.4, cla(c, .35)) + E(x + 4, 569, 4.5, 2, '#ffffff', 'opacity=".45"') + solado(esc(c, .5), 5);
  else if (id === 'corrida') s = peca(T, forma(541, 562), c, {sw: 4, fundo: luzPe}) + S('M' + (x - w + 4) + ' 562Q' + (x - 2) + ' 550 ' + (x + w - 2) + ' 556', 3.4, cla(c, .7)) + cadarco(549, 2, cad) + solado('#f5c400', 11) + solado('#f1ebe2', 6);
  else if (id === 'coturno') s = peca(T, forma(g.nua ? 500 : 540, 562), c, {sw: 6, fundo: luzPe}) + cadarco(g.nua ? 508 : 543, g.nua ? 8 : 2, '#c9ccd4') + S('M' + (x - w + 4) + ' 561Q' + x + ' 551 ' + (x + w + 1) + ' 561', 1.6, l) + solado('#17101c', 12) + S('M' + (x - w + 1) + ' 567Q' + x + ' 571 ' + (x + w + 3) + ' 567', 1.5, '#f5c400');
  else if (id === 'galocha') s = peca(T, forma(g.nua ? 488 : 540, 566), c, {sw: 7, fundo: luzPe}) + (g.nua ? P('M' + (x - w + 2) + ' 486H' + (x + w - 3) + 'V495H' + (x - w + 2) + 'Z', cla(c, .3), 'stroke="' + l + '" stroke-width="1.4"') : '') + S('M' + (x - w + 8) + ' ' + (g.nua ? 504 : 540) + 'V548', 4, '#fff', .45) + solado(esc(c, .35), 7);
  else if (id === 'mocassim') s = peca(T, pePele(x, w), pele, {linha: li, sw: 6}) + peca(T, 'M' + (x - w + 2) + ' 556Q' + x + ' 566 ' + (x + w) + ' 556Q' + (x + w + 6) + ' 578 ' + (x + w - 5) + ' 578H' + (x - w + 4) + 'Q' + (x - w - 2) + ' 578 ' + (x - w + 2) + ' 556Z', c, {sw: 5, fundo: luzPe}) + P('M' + (x - 8) + ' 561H' + (x + 9) + 'V567H' + (x - 8) + 'Z', cla(c, .25), 'stroke="' + l + '" stroke-width="1.2"') + solado(esc(c, .5), 4);
  else if (id === 'alpargata') s = peca(T, pePele(x, w), pele, {linha: li, sw: 6}) + peca(T, 'M' + (x - w + 2) + ' 554Q' + x + ' 562 ' + (x + w) + ' 554Q' + (x + w + 6) + ' 576 ' + (x + w - 5) + ' 576H' + (x - w + 4) + 'Q' + (x - w - 2) + ' 576 ' + (x - w + 2) + ' 554Z', c, {sw: 5, fundo: luzPe}) + solado('#d8b777', 7) + S('M' + (x - w + 4) + ' 574l3 3M' + (x - w + 11) + ' 575l3 3M' + (x - 3) + ' 575l3 3M' + (x + 4) + ' 575l3 3M' + (x + w - 6) + ' 575l3 3', 1.1, '#8a6a3a');
  else if (id === 'sandalia') s = peca(T, pePele(x, w), pele, {linha: li, sw: 6}) + S('M' + (x - 3) + ' 573v3M' + (x + 3) + ' 573v3M' + (x + 8) + ' 571v4', 1.1, li) + S('M' + (x - w + 6) + ' 545Q' + x + ' 551 ' + (x + w - 7) + ' 545', 4, c) + S('M' + (x - w + 3) + ' 566Q' + (x + 2) + ' 554 ' + (x + w + 1) + ' 566M' + (x + 1) + ' 548V561', 4, c) + E(x + w - 9, 546, 2, 2, '#e8c35a') + P('M' + (x - w) + ' 574H' + (x + w + 3) + 'Q' + (x + w + 6) + ' 581 ' + (x + w - 3) + ' 581H' + (x - w + 3) + 'Q' + (x - w - 3) + ' 581 ' + (x - w) + ' 574Z', esc(c, .3), 'stroke="' + l + '" stroke-width="1.5"');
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
    return ribana(g, c, g.pesc + 3, 14) + redondo(g, 200, 230, E(200, 230, 23, 23, fundo, 'stroke="#fff6e6" stroke-width="2.5"') + adaga(178, 208, .92));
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
  }},
  /* corDoTronco: o tronco usa outra cor (as mangas ficam com a cor escolhida) */
  raglan: {manga: 'curta', barra: 318, fundo: 14, corDoTronco: function (c) { return hex2(c)[0] + hex2(c)[1] + hex2(c)[2] > 600 ? '#5a1f82' : '#f6efe0'; }, cima: function (T, g, c) {
    return ribana(g, c, g.pesc + 3, 14, 5) + espelho(S('M' + n(200 + g.pesc + 5) + ' 166Q' + n(200 + g.sw * .62) + ' 190 ' + n(200 + g.sw - 7) + ' 222', 2, esc(c, .2)));
  }},
  decoteV: {manga: 'curta', barra: 318, fundo: 14, cima: function (T, g, c) {
    var k = g.pesc + 3;
    return P('M' + n(200 - k) + ' 156L200 207L' + n(200 + k) + ' 156Q200 176 ' + n(200 - k) + ' 156Z', g.luzPele) + S('M' + n(200 - k * .55) + ' 184Q' + n(200 - 3) + ' 187 200 194', 1.2, g.li, .4) + S('M' + n(200 - k) + ' 159L200 207L' + n(200 + k) + ' 159', 4, esc(c, .25));
  }},
  cropped: {manga: 'curta', barra: 318, fundo: 14, corta: 268, cima: function (T, g, c) { return ribana(g, c, g.pesc + 3, 14) + S('M' + n(200 - lado(g, 258) * .5) + ' 226Q200 232 ' + n(200 + lado(g, 258) * .5) + ' 226', 5, cla(c, .6)); }},
  marinheira: {manga: 'longa', barra: 318, fundo: 12, listras: true, punho: 2, cima: function (T, g, c) { return ribana(g, c, g.pesc + 3, 12, 5); }},
  flanela: {manga: 'longa', barra: 318, fundo: 10, punho: 1, estampa: xadrez, cima: function (T, g, c) { return S('M200 172V322', 1.4, esc(c, .6)) + botoes(196, 312, '#f4f0f5') + S('M' + n(200 + g.peito * .28) + ' 216h' + n(g.cin * .42) + 'v17l-' + n(g.cin * .21) + ' 6l-' + n(g.cin * .21) + '-6Z', 1.4, esc(c, .65)) + golaCamisa(g, c); }},
  florida: {manga: 'curta', barra: 318, fundo: 10, estampa: flores, cima: function (T, g, c) { return S('M200 172V322', 1.4, esc(c, .6)) + botoes(200, 312, '#f4f0f5') + golaCamisa(g, c); }},
  sueter: {manga: 'longa', barra: 320, fundo: 12, folga: 4, punho: 2, cima: function (T, g, c) {
    return ribana(g, c, g.pesc + 4, 13, 7) + barraRibana(g, c, 320, 4);
  }, dentro: function (T, g, c) {
    var s = '', w = lado(g, 262) * .5, a = cla(c, .55), b = esc(c, .35);
    [-2, -1, 0, 1, 2].forEach(function (k) { var x = 200 + k * w; s += P('M' + n(x) + ' 226L' + n(x + w * .5) + ' 246L' + n(x) + ' 266L' + n(x - w * .5) + ' 246Z', k % 2 ? a : b) + S('M' + n(x - w * .5) + ' 226L' + n(x + w * .5) + ' 266M' + n(x + w * .5) + ' 226L' + n(x - w * .5) + ' 266', 1, cla(c, .75), .8); });
    return s;
  }}
};
function barraRibana(g, c, y, f) {
  var w = g.qd + (f || 2);
  return S('M' + (200 - w + 2) + ' ' + (y - 10) + 'Q200 ' + (y - 4) + ' ' + (200 + w - 2) + ' ' + (y - 10), 1.5, esc(c, .55));
}
function blusaTronco(T, g, c, b) {
  var f = b.folga || 2.5, d;
  if (b.regata) {
    var a = g.pesc + 3, om = Math.max(a + 9, Math.min(g.sw - g.a1 - 3, a + 20));
    var R = function (x) { return n(200 + x); }, L = function (x) { return n(200 - x); };
    var pt = g.peito + 2.5, cin = g.cin + 2.5, qd = g.qd + 2.5, y = g.ycin;
    d = 'M' + R(a) + ' 163L' + R(om) + ' 170C' + R(om - 3) + ' 205 ' + R(pt - 14) + ' 224 ' + R(pt) + ' 236' +
      'C' + R(pt) + ' 258 ' + R(cin) + ' ' + (y - 18) + ' ' + R(cin) + ' ' + y + 'C' + R(cin) + ' ' + (y + 14) + ' ' + R(qd) + ' 304 ' + R(qd) + ' 318' +
      'Q200 324 ' + L(qd) + ' 318C' + L(qd) + ' 304 ' + L(cin) + ' ' + (y + 14) + ' ' + L(cin) + ' ' + y + 'C' + L(cin) + ' ' + (y - 18) + ' ' + L(pt) + ' 258 ' + L(pt) + ' 236' +
      'C' + L(pt - 14) + ' 224 ' + L(om - 3) + ' 205 ' + L(om) + ' 170L' + L(a) + ' 163C' + L(a - 2) + ' 202 ' + R(a - 2) + ' 202 ' + R(a) + ' 163Z';
  } else d = tronco(g, f, b.barra, g.pesc + 3, b.fundo);
  var dentro = '';
  if (b.listras) for (var y = 182; y < 320; y += 22) dentro += S('M90 ' + y + 'Q200 ' + (y + 8) + ' 310 ' + y, 9, cla(c, .75), .92);
  if (b.dentro) dentro += b.dentro(T, g, c);
  if (b.estampa) dentro += estampado(b.estampa(T, c), 'M60 140H340V340H60Z');
  if (b.corta) {                                                   /* camiseta curta: barra acima da cintura */
    var w = lado(g, b.corta) + 9, y0 = b.corta;
    return '<g ' + T.clip('M60 130H340V' + y0 + 'Q200 ' + (y0 + 9) + ' 60 ' + y0 + 'Z') + '>' + '<g ' + T.clip(d) + '>' + peca(T, d, c, {dentro: volume(g, c)}) + S('M60 ' + y0 + 'Q200 ' + (y0 + 9) + ' 340 ' + y0, 4, esc(c, .68)) + '</g></g>';
  }
  return peca(T, d, c, {dentro: dentro + volume(g, c)});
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
  T.clips[id] = '<path d="' + corte + '"/><path d="' + corte + '" transform="matrix(-1 0 0 1 400 0)"/>';
  var s = '<g clip-path="url(#' + id + ')">' + peca(T, base, c, {dentro: (o.dentro || '') + volume(g, c)}) + '</g>';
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
  xadrez: {manga: true, xadrez: true, corpo: function (T, g, c) { var pad = '<rect x="60" y="150" width="280" height="220" fill="' + xadrez(T, c) + '"/>'; return casaco(T, g, c, {f: 5, fim: 342, v: 262, lapela: 1, fenda: 9, dentro: pad}) + botoes(268, 292, '#6b3f25') + bolsos(g, c, 310); }},
  colete: {manga: false, corpo: function (T, g, c) {
    var nk = g.pesc + 3, om = Math.max(nk + 12, g.sx - 1), q = lado(g, 312) + 5, cava = g.sw - g.a1 - 3, li = esc(c, .68);
    var borda = 'M' + n(200 - nk) + ' 150L' + n(200 - nk) + ' 160L200 232L' + n(200 + nk) + ' 160L' + n(200 + nk) + ' 150L' + n(200 + om) + ' 150V172C' + n(200 + om - 6) + ' 205 ' + n(200 + cava) + ' 218 ' + n(200 + g.sw - 2) + ' 226';
    var baixo = 'L' + n(200 + q) + ' 312L212 326L200 314L188 326L' + n(200 - q) + ' 312';
    var volta = 'L' + n(200 - g.sw + 2) + ' 226C' + n(200 - cava) + ' 218 ' + n(200 - om + 6) + ' 205 ' + n(200 - om) + ' 172V150Z';
    var recorte = borda + 'L330 232V300' + baixo + 'L70 300V232' + volta;
    var s = '<g ' + T.clip(recorte) + '>' + peca(T, tronco(g, 4.5, 334, nk, 4), c, {dentro: volume(g, c)}) + '</g>';
    s += '<g ' + T.clip(tronco(g, 5.5, 336, nk, 4)) + '>' + S(recorte, 1.8, li) + '</g>';
    return s + S('M200 232V314', 1.6, li) + botoes(242, 296, cla(c, .5)) + bolsos(g, c, 286);
  }},
  refletivo: {manga: false, corpo: function (T, g, c) {
    var cor = '#f57c00', d = tronco(g, 5, 326, g.pesc + 6, 40);
    var faixas = '<path d="M60 268H340V284H60Z" fill="#e9eef0"/><path d="M60 273H340V279H60Z" fill="#f5e000"/>' + espelho('<path d="M' + (200 + g.sw * .42) + ' 150h13V268h-13Z" fill="#e9eef0"/>');
    return peca(T, d, cor, {dentro: faixas}) + S('M200 212V328', 2, '#5a3200');
  }},
  jaquetaJeans: {manga: true, corpo: function (T, g, c) {
    var li = esc(c, .68), cs = cla(c, .5), x = g.peito * .5, w = Math.min(g.peito * .46, 26);
    var s = peca(T, tronco(g, 5, 318, g.pesc + 4, 14), c, {dentro: volume(g, c)});
    s += espelho(S('M200 212Q' + n(200 + x) + ' 208 ' + n(200 + g.peito + 2) + ' 214', 1.2, cs) + P('M' + n(200 + x - w / 2) + ' 218H' + n(200 + x + w / 2) + 'V228L' + n(200 + x) + ' 234L' + n(200 + x - w / 2) + ' 228Z', esc(c, .1), 'stroke="' + cs + '" stroke-width="1.3"') + E(200 + x, 228, 1.8, 1.8, '#e8c35a') + S('M' + n(200 + x - w * .4) + ' 236L' + n(200 + g.cin * .45) + ' 300M' + n(200 + x + w * .4) + ' 236L' + n(200 + g.cin * .75) + ' 300', 1.1, cs, .85));
    s += S('M' + n(200 - g.qd - 3) + ' 306Q200 312 ' + n(200 + g.qd + 3) + ' 306', 1.4, li) + S('M200 174V322', 1.8, li) + S('M204.5 176V320', 1.1, cs) + botoes(196, 312, '#e8c35a', 200) + golaCamisa(g, c);
    return s;
  }},
  couro: {manga: true, corpo: function (T, g, c) {
    var li = esc(c, .68), w = g.pesc + 4, q = lado(g, 300) + 5, pr = '#c9ccd4';
    var s = peca(T, tronco(g, 5, 318, w, 14), c, {dentro: volume(g, c)});
    s += espelho(P('M' + n(200 + w - 1) + ' 157L' + n(200 + w + 14) + ' 178L' + n(200 + w + 5) + ' 196L' + n(200 + w + 12) + ' 212L203 232Q' + n(200 + w - 6) + ' 200 ' + n(200 + w - 1) + ' 157Z', cla(c, .12), 'stroke="' + li + '" stroke-width="1.6" stroke-linejoin="round"'));
    s += S('M203 232L' + n(200 - g.cin * .16) + ' 318', 3.6, li) + S('M203 232L' + n(200 - g.cin * .16) + ' 318', 1.5, pr, 1, 'stroke-dasharray="2 2"');
    s += espelho(S('M' + n(200 + g.cin * .5) + ' 268L' + n(200 + g.cin * .78) + ' 282', 3.2, li) + S('M' + n(200 + g.cin * .5) + ' 268L' + n(200 + g.cin * .78) + ' 282', 1.3, pr) + S('M' + n(200 + g.sw * .62) + ' 176l12 8', 4, esc(c, .3)));
    return s + P('M' + n(200 - q - 1) + ' 303Q200 310 ' + n(200 + q + 1) + ' 303V315Q200 322 ' + n(200 - q - 1) + ' 315Z', esc(c, .15), 'stroke="' + li + '" stroke-width="1.4"') + P('M202 305h13v14h-13Z', 'none', 'stroke="' + pr + '" stroke-width="2.4"');
  }},
  bomber: {manga: true, punhoCor: function (c) { return cla(c, .35); }, corpo: function (T, g, c) {
    var li = esc(c, .68), nk = g.pesc + 5, q = g.qd + 6.5, rib = cla(c, .35), s = peca(T, tronco(g, 6.5, 326, nk, 12), c, {dentro: volume(g, c)});
    s += P('M' + n(200 - q) + ' 310Q200 316 ' + n(200 + q) + ' 310V327Q200 335 ' + n(200 - q) + ' 327Z', rib, 'stroke="' + li + '" stroke-width="1.6"') + S('M' + n(200 - q + 1) + ' 318Q200 325 ' + n(200 + q - 1) + ' 318', 1.4, esc(c, .2));
    s += espelho(S('M' + n(200 + nk + 3) + ' 168L' + n(200 + g.peito + 4) + ' 228', 5, rib) + S('M' + n(200 + g.cin * .5) + ' 272L' + n(200 + g.cin * .76) + ' 298', 3, li));
    return s + S('M' + n(200 - nk) + ' 156C' + n(200 - nk) + ' 180 ' + n(200 + nk) + ' 180 ' + n(200 + nk) + ' 156', 9, li) + S('M' + n(200 - nk) + ' 156C' + n(200 - nk) + ' 180 ' + n(200 + nk) + ' 180 ' + n(200 + nk) + ' 156', 6.4, rib) + S('M200 177V330', 3, li) + S('M200 177V330', 1.2, '#c9ccd4');
  }},
  golaReta: {manga: true, corpo: function (T, g, c) {
    var li = esc(c, .68), w = g.pesc + 3, x = g.peito * .5, k = Math.min(g.peito * .5, 27), s = peca(T, tronco(g, 5, 338, w, 6), c, {dentro: volume(g, c)});
    [[222, 24, x, k], [286, 34, Math.min(g.cin * .56, 38), k * 1.15]].forEach(function (q) { s += espelho(P('M' + n(200 + q[2] - q[3] / 2) + ' ' + q[0] + 'H' + n(200 + q[2] + q[3] / 2) + 'V' + (q[0] + q[1]) + 'H' + n(200 + q[2] - q[3] / 2) + 'Z', esc(c, .06), 'stroke="' + li + '" stroke-width="1.3"') + S('M' + n(200 + q[2] - q[3] / 2) + ' ' + (q[0] + 8) + 'Q' + n(200 + q[2]) + ' ' + (q[0] + 13) + ' ' + n(200 + q[2] + q[3] / 2) + ' ' + (q[0] + 8), 1.3, li) + E(200 + q[2], q[0] + 9, 1.6, 1.6, cla(c, .5))); });
    s += S('M200 172V342', 1.8, li) + botoes(190, 334, cla(c, .5));
    return s + espelho(peca(T, 'M200 169Q' + n(200 + w * .7) + ' 166 ' + n(200 + w) + ' 150L' + n(200 + w + 4) + ' 163Q' + n(200 + w * .7) + ' 181 200 184Z', cla(c, .1), {sw: 4}));
  }},
  smoking: {manga: true, corpo: function (T, g, c) {
    var li = esc(c, .75), nk = g.pesc + 4, lw = Math.min(17, g.sw * .28);
    return casaco(T, g, c, {f: 5, fim: 342, v: 268, fenda: 9}) + espelho(P('M' + n(200 + nk - 1) + ' 158Q' + n(200 + nk + lw) + ' 188 ' + n(200 + lw * .9) + ' 236Q206 256 200 268Q' + n(200 + nk - 5) + ' 208 ' + n(200 + nk - 1) + ' 158Z', cla(c, .32), 'stroke="' + li + '" stroke-width="1.5" stroke-linejoin="round"') + S('M' + n(200 + nk + 3) + ' 176Q' + n(200 + nk + lw * .45) + ' 206 ' + n(200 + lw * .7) + ' 234', 2, '#fff', .3)) + botoes(274, 280, '#1b1020') + bolsos(g, c, 312) + P('M' + n(200 + g.sw * .4) + ' 222l5-8 5 6 5-7 3 9Z', '#f4f0f5', 'stroke="' + li + '" stroke-width="1"');
  }},
  coleteTrico: {manga: false, corpo: function (T, g, c) {
    var nk = g.pesc + 3, om = Math.max(nk + 12, g.sx - 1), cava = g.sw - g.a1 - 3, li = esc(c, .68), l2 = cla(c, .4), t = '';
    var dec = 'M' + n(200 - nk) + ' 150V160L200 224L' + n(200 + nk) + ' 160V150', cv = 'V172C' + n(200 + om - 6) + ' 205 ' + n(200 + cava) + ' 218 ' + n(200 + g.sw - 2) + ' 226';
    var recorte = dec + 'L' + n(200 + om) + ' 150' + cv + 'L330 232V340H70V232L' + n(200 - g.sw + 2) + ' 226C' + n(200 - cava) + ' 218 ' + n(200 - om + 6) + ' 205 ' + n(200 - om) + ' 172V150Z';
    [-2, -1, 0, 1, 2].forEach(function (k) { var x = 200 + k * g.cin * .36; t += 'M' + n(x) + ' 236q-5 7 0 14t0 14t0 14t0 14t0 14'; });
    var s = '<g ' + T.clip(recorte) + '>' + peca(T, tronco(g, 5, 322, nk, 4), c, {dentro: S(t, 2.6, esc(c, .4), .45) + S(t, 1.2, l2, .6) + volume(g, c)}) + S('M' + n(200 - g.qd - 6) + ' 308Q200 315 ' + n(200 + g.qd + 6) + ' 308', 1.4, li) + '</g>';
    s += '<g ' + T.clip(tronco(g, 6, 324, nk, 4)) + '>' + S(recorte, 6, esc(c, .2)) + S(recorte, 1.6, li) + '</g>';
    return s;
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
    s += espelho(S('M' + (200 + g.pesc + 5) + ' 162L' + (200 + ab * .9 + 5) + ' 216L' + (200 + ab + 5) + ' 437', 9, cla(c, .18)));
    return s + bolsos(g, c, 372);
  }},
  parka: {manga: true, capuz: true, corpo: function (T, g, c) {
    var li = esc(c, .68), w = g.pesc + 7, s = peca(T, tronco(g, 9, 404, w, 10, 7), c), x = Math.min(g.cin * .62, 40), k = Math.min(g.cin * .5, 30), pelo = '#d9c4a0';
    s += S('M200 190V410', 5, esc(c, .2)) + S('M206 192V408', 1.3, li) + S('M' + n(200 - g.cin - 7) + ' 288Q200 296 ' + n(200 + g.cin + 7) + ' 288', 2, li);
    s += espelho(P('M' + n(200 + x - k / 2) + ' 322H' + n(200 + x + k / 2) + 'V354Q' + n(200 + x) + ' 359 ' + n(200 + x - k / 2) + ' 354Z', esc(c, .08), 'stroke="' + li + '" stroke-width="1.4"') + S('M' + n(200 + x - k / 2) + ' 332H' + n(200 + x + k / 2), 1.4, li) + E(200 + x, 337, 2, 2, '#e8c35a'));
    var p = '';
    for (var i = 0; i <= 10; i++) { var a = Math.PI * (i / 10); p += E(200 - Math.cos(a) * (w + 9), 160 + Math.sin(a) * 23, 7.6, 7, pelo, 'stroke="' + esc(pelo, .4) + '" stroke-width="1.2"'); }
    return s + p + S('M' + n(200 - w - 9) + ' 160Q200 206 ' + n(200 + w + 9) + ' 160', 9, pelo) + S('M191 196q-2 16 0 28M212 196q2 16 0 28', 2, '#f4f0f5');
  }},
  quimono: {manga: true, folga: 10, semPunho: true, corpo: function (T, g, c) {
    var ab = Math.min(g.cin * .5, 22), b = hex2(c)[0] + hex2(c)[1] + hex2(c)[2] > 480 ? '#5a1f82' : '#f5c400', s = casaco(T, g, c, {f: 8, fim: 456, abre: ab, aba: 9, dentro: estampado(flores(T, c), 'M60 330H340V480H60Z')});
    var d = 'M' + n(200 + g.pesc + 5) + ' 160L' + n(200 + ab * .9 + 6) + ' 216L' + n(200 + ab + 6) + ' 450';
    return s + espelho(S(d, 11, esc(b, .55)) + S(d, 8.6, b));
  }},
  jaleco: {manga: true, corpo: function (T, g, c) {
    var li = esc(c, .6), x = n(200 + g.sw * .3), k = Math.min(g.cin * .4, 23), s = casaco(T, g, c, {f: 7, fim: 436, v: 250, lapela: 1, fenda: 7, aba: 7});
    s += botoes(262, 390, esc(c, .45), 194) + S('M' + x + ' 220h' + n(k) + 'v20h-' + n(k) + 'Z', 1.5, li) + S('M' + n(+x + 6) + ' 214v12', 3, '#2d6cae') + S('M' + n(+x + 12) + ' 215v11', 3, '#9b1228');
    return s + espelho(S('M' + n(200 + g.cin * .38) + ' 318h' + n(g.cin * .5) + 'v30q-' + n(g.cin * .25) + ' 5-' + n(g.cin * .5) + ' 0Z', 1.5, li));
  }},
  acolchoado: {manga: true, gomos: true, corpo: function (T, g, c) {
    var li = esc(c, .68), t = '', w = g.pesc + 6;
    for (var y = 196; y < 420; y += 25) t += 'M80 ' + y + 'Q200 ' + (y + 11) + ' 320 ' + y;
    var s = peca(T, tronco(g, 9, 424, w, 8, 5), c, {dentro: S(t, 7, cla(c, .4), .22, 'transform="translate(0 7)"') + S(t, 2, li, .8)});
    s += peca(T, 'M' + n(200 - w) + ' 148Q200 160 ' + n(200 + w) + ' 148L' + n(200 + w + 5) + ' 172Q200 190 ' + n(200 - w - 5) + ' 172Z', c, {sw: 6}) + S('M' + n(200 - w - 2) + ' 160Q200 174 ' + n(200 + w + 2) + ' 160', 1.6, li);
    return s + S('M200 156V428', 3.4, li) + S('M200 156V428', 1.4, '#c9ccd4') + bolsos(g, c, 330);
  }}
};

/* ================================================================ broche, lenço */
/* logo oficial do portal (ativos/site-svg/01-logo-adaga.svg), em tela 48x48 */
var LAMINA = 'M15.5 32C9.5 21 15 8.5 38.5 3C34.3 6.2 33.6 8 35.6 7.6L33.6 10.2L33.2 13L31.6 15.4L31.3 18.2L29.7 20.6L29.4 23.4L27.8 25.8L27.5 28.6L26 31Z';
var GUARDA = 'M8 30.6C10 35.2 16 36.2 20.5 36.2C25 36.2 30.4 35 33 29.8L32 33.6C29.2 37.2 24.6 38.4 20.5 38.4C15.4 38.4 10.6 36.8 8 30.6Z';
function adaga(x, y, e) {
  var b = ' fill="#fff" stroke="#fff" stroke-width="4.6" stroke-linejoin="round"/>';
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + e + ') translate(.7 .6) scale(.97)">' +
    '<path d="' + LAMINA + '"' + b + '<path d="' + GUARDA + '"' + b + '<rect x="18" y="36" width="5" height="5.6" rx="1"' + b + '<circle cx="20.5" cy="42.6" r="3.2"' + b +
    P(LAMINA, '#b3122b') + P('M15.5 32C9.5 21 15 8.5 38.5 3C28 8.5 23.5 19 21.5 32Z', '#7d0b1e', 'opacity=".6"') +
    S('M16.5 29C13 21 17 12 31 6.5M20.5 30C18 23 21 15.5 31.5 10.5M24.2 30C22.8 25 25 19 30.2 15.5M14.5 24L18.4 25.4M15.5 18.2L20 20.4M20 12.4L23.8 15.4M18.7 27L22.2 28M22.2 21.4L26 23.4M25.6 15.4L28.2 18.6', .85, '#4f0513') +
    E(17.6, 22, .65, .65, '#ff9aa8', 'opacity=".6"') + E(22, 16.4, .65, .65, '#ff9aa8', 'opacity=".6"') + E(26, 22.2, .6, .6, '#ff9aa8', 'opacity=".6"') + E(20.2, 27, .6, .6, '#ff9aa8', 'opacity=".6"') +
    P(GUARDA, '#5a1f82') + S('M9.6 32C12 35 16.4 35.4 20.5 35.4', .7, '#b58be0') +
    '<rect x="18" y="36" width="5" height="5.6" rx="1" fill="#8f1024"/>' + S('M18 37.6L23 36.6M18 39.4L23 38.4M18 41.2L23 40.2', .9, '#f5c400') +
    '<circle cx="20.5" cy="42.6" r="3.2" fill="#f1e8cf" stroke="#3a0a16" stroke-width=".7"/>' +
    E(19.2, 42.2, .85, .85, '#3a0a16') + E(21.8, 42.2, .85, .85, '#3a0a16') + P('M20.5 43.2L20.1 44.2H20.9Z', '#3a0a16') + '</g>';
}
/* mantém redondo o que é desenho (o corpo é esticado na altura) */
function barriga(T, g) { return peca(T, tronco(g, 0, 318, g.pesc, 8), g.pele, {fundo: g.luzPele, linha: g.li}) + S('M200 ' + n(g.ycin + 6) + 'v5', 2.2, g.li, .8); }
function redondo(g, x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(1 ' + n3(1 / g.sy) + ') translate(' + (-x) + ' ' + (-y) + ')">' + s + '</g>'; }
function broche(g) {
  var x = n(200 + g.sw * .5), y = 222;
  return redondo(g, x, y, E(x, y, 12, 12, '#f5c400', 'stroke="#fff6e6" stroke-width="2"') + adaga(n(x - 12), y - 12, .5));
}
function lenco(T, g, c) {
  var w = g.pesc + 3;
  var s = peca(T, 'M' + (200 - w) + ' 156Q200 170 ' + (200 + w) + ' 156L' + (200 + w + 6) + ' 170L200 214L' + (200 - w - 6) + ' 170Z', c, {sw: 6});
  return s + peca(T, 'M' + (200 - w - 2) + ' 153Q200 171 ' + (200 + w + 2) + ' 153L' + (200 + w + 4) + ' 166Q200 185 ' + (200 - w - 4) + ' 166Z', c, {sw: 5}) + E(200, 178, 5.5, 4.5, esc(c, .2), 'stroke="' + esc(c, .65) + '" stroke-width="1.2"');
}

/* pescoço: desenhados no corpo (200 = meio) */
var PESCOCO = {
  lenco: lenco,
  corrente: function (T, g, c) { var k = g.pesc + 4, d = 'M' + n(200 - k) + ' 160Q' + n(200 - k * .7) + ' 206 200 212Q' + n(200 + k * .7) + ' 206 ' + n(200 + k) + ' 160'; return S(d, 4.2, esc(c, .55)) + S(d, 2.6, c, 1, 'stroke-dasharray="3.4 2.6"'); },
  contas: function (T, g, c) {
    var k = g.pesc + 6, s = '';
    for (var i = 0; i <= 12; i++) { var a = Math.PI * i / 12; s += E(200 - Math.cos(a) * k, 162 + Math.sin(a) * 34, i % 3 ? 4 : 5, i % 3 ? 4 : 5, i % 3 ? c : '#f5c400', 'stroke="' + esc(c, .6) + '" stroke-width="1"'); }
    return s;
  },
  pingente: function (T, g, c) { var k = g.pesc + 3; return S('M' + n(200 - k) + ' 160L200 218L' + n(200 + k) + ' 160', 1.8, '#3a2418') + E(200, 226, 9, 9, c, 'stroke="#e8b423" stroke-width="2.4"') + E(197.4, 223, 2.6, 2, '#fff', 'opacity=".55"'); },
  borboleta: function (T, g, c) { return peca(T, 'M200 170L182 161Q177 173 182 185L200 176L218 185Q223 173 218 161Z', c, {sw: 4}) + P('M195.5 167Q200 165 204.5 167V179Q200 181 195.5 179Z', esc(c, .2), 'stroke="' + esc(c, .7) + '" stroke-width="1.3"'); },
  cachecol: function (T, g, c) {
    var w = g.pesc + 5, l2 = cla(c, .55), x = 200 - w * .55, s = '';
    s += peca(T, 'M' + n(x - 11) + ' 170L' + n(x - 14) + ' 252H' + n(x + 9) + 'L' + n(x + 12) + ' 170Z', c, {sw: 6}) + S('M' + n(x - 13) + ' 226H' + n(x + 10) + 'M' + n(x - 13) + ' 236H' + n(x + 9), 4, l2) + S('M' + n(x - 12) + ' 253v8M' + n(x - 6) + ' 253v9M' + n(x) + ' 253v8M' + n(x + 6) + ' 253v9', 2, c);
    return s + peca(T, 'M' + n(200 - w) + ' 147Q200 164 ' + n(200 + w) + ' 147L' + n(200 + w + 6) + ' 168Q200 196 ' + n(200 - w - 6) + ' 168Z', c, {sw: 7}) + S('M' + n(200 - w - 2) + ' 157Q200 178 ' + n(200 + w + 2) + ' 157', 1.5, esc(c, .5), .8);
  }
};
/* peito: do lado do coração, redondos mesmo com o corpo esticado */
var PEITO = {
  broche: function (T, g) { return broche(g); },
  botton: function (T, g, c, x) { return E(x, 222, 9, 9, c, 'stroke="#fff6e6" stroke-width="2"') + E(x - 2.6, 218.8, 3, 2, '#fff', 'opacity=".55"'); },
  laco: function (T, g, c, x) { return P('M' + x + ' 216C' + n(x - 9) + ' 202 ' + n(x + 9) + ' 202 ' + x + ' 216L' + n(x + 8) + ' 234L' + n(x + 3) + ' 236L' + x + ' 224L' + n(x - 3) + ' 236L' + n(x - 8) + ' 234Z', c, 'stroke="' + esc(c, .6) + '" stroke-width="1.3" stroke-linejoin="round"') + S('M' + x + ' 216L' + n(x + 5) + ' 228', 1.1, esc(c, .5)); },
  cravo: function (T, g, c, x) { return S('M' + x + ' 222l-2 17', 2.2, '#2f7a45') + folha(+x, 232, .7, 10) + florzinha(+x, 219, 1.3, c, cla(c, .5)); },
  cracha: function (T, g, c, x) { return P('M' + n(x - 11) + ' 214H' + n(+x + 11) + 'V240H' + n(x - 11) + 'Z', '#f4f0f5', 'stroke="#4a3a52" stroke-width="1.3"') + P('M' + n(x - 11) + ' 214H' + n(+x + 11) + 'V220H' + n(x - 11) + 'Z', c) + E(x - 4.5, 227, 2.6, 2.6, '#6e4a55') + P('M' + n(x - 9) + ' 235q4.5-7 9 0Z', '#6e4a55') + S('M' + n(+x + 2.5) + ' 227h6M' + n(+x + 2.5) + ' 232h5', 1.4, '#8c8490') + S('M' + x + ' 214v-5', 3, '#c9ccd4'); },
  lencoBolso: function (T, g, c, x) { return P('M' + n(x - 9) + ' 228L' + n(x - 7) + ' 216L' + n(x - 2) + ' 222L' + n(+x + 2) + ' 213L' + n(+x + 5) + ' 221L' + n(+x + 9) + ' 217L' + n(+x + 9) + ' 228Z', c, 'stroke="' + esc(c, .5) + '" stroke-width="1.2" stroke-linejoin="round"') + S('M' + n(x - 11) + ' 229h22', 2, '#2b0a14', .55); }
};
function noPeito(T, g, id, c) { var x = n(200 + g.sw * .5); return id === 'broche' ? broche(g) : redondo(g, x, 222, PEITO[id](T, g, c, x)); }
/* coisas de segurar: (0, 0) = meio da mão fechada; +x = lado de fora (na diagonal, l escolhe o lado) */
var NA_MAO = {
  megafone: {d: function (T, c) { return P('M-5 -9H5V22H-5Z', '#f4f0f5', 'stroke="#2b0a14" stroke-width="1.4"') + peca(T, 'M-7 20H7L24 68Q0 80 -24 68Z', c, {sw: 7}) + E(0, 69, 23, 7, esc(c, .45), 'stroke="#f4f0f5" stroke-width="3"'); }},
  livro: {d: function (T, c) { return '<g transform="rotate(-6)">' + P('M-13 -8H20V41H-13Z', '#fff6e6', 'stroke="#4a3a2a" stroke-width="1.3"') + S('M20 -4V40M17.5 -5V40', 1, '#b9a98a') + peca(T, 'M-17 -10H16V38H-17Z', c, {sw: 5}) + S('M-12 -10V38', 1.6, esc(c, .5)) + S('M-5 22H10M-3 28H8', 2, '#f5c400') + '</g>'; }},
  caneca: {l: 1, d: function (T, c) { return S('M8 -5Q-3 -4 -2 3Q-1 10 9 9', 4.6, esc(c, .5)) + S('M8 -5Q-3 -4 -2 3Q-1 10 9 9', 2.4, c) + peca(T, 'M7 -14H34L32 14Q20 19 9 14Z', c, {sw: 5}) + E(20.5, -14, 13.5, 4.2, '#4a2a18', 'stroke="' + esc(c, .5) + '" stroke-width="1.6"') + S('M15 -22q-4-5 0-10t0-9M25 -23q-4-5 0-10t0-8', 2, '#fff', .75); }},
  bandeirinha: {l: -1, d: function (T, c) { return S('M-4 26L22 -112', 5, '#4a2a18') + S('M-4 26L22 -112', 2.8, '#b98a52') + peca(T, 'M21 -108Q36 -118 50 -108T78 -106L70 -68Q56 -62 42 -70T14 -70Z', c, {sw: 6}) + E(22.5, -114, 3.4, 3.4, '#f5c400', 'stroke="#7a5600" stroke-width="1"'); }},
  flor: {l: -1, d: function (T, c) { return S('M-3 24Q2 -10 14 -42', 3.6, '#17401f') + S('M-3 24Q2 -10 14 -42', 2.2, '#3f9a5a') + folha(4, -14, 1.2, 10) + folha(7, -24, 1.1, 150) + florzinha(16, -48, 2.5, c); }},
  guardaChuva: {l: 1, d: function (T, c) { return S('M0 12V-14Q0 -26 9 -25Q16 -24 15 -16', 6.4, '#3a2210') + S('M0 12V-14Q0 -26 9 -25Q16 -24 15 -16', 4, '#a56a34') + S('M0 150V178', 3, '#8c8490') + peca(T, 'M-6 14H6Q14 60 9 100L3 156H-3L-9 100Q-14 60 -6 14Z', c, {sw: 6}) + S('M-2 18Q-5 70 -1 150M4 18Q8 80 2 150', 1.3, esc(c, .6)) + S('M-10 78Q0 84 11 76', 3, cla(c, .35)); }}
};
/* mão fechada com o pulso em (0, 0); o meio da mão fica em (0, 13) */
function maoFechada(T, pele, li) {
  var d = 'M-8 -3C-11 2-14 7-13.5 15C-13 24-8 27.5 0 27.5C8 27.5 13 24 13.5 15C14 7 11 2 8 -3Z';
  return P(d, pele) + S(d.slice(0, -1), 1.6, li) + S('M-13 12Q-8 9 -2 11.5M-12.6 17.5Q-7 15 -2 17M-11 23Q-6 21 -1 22.5', 1.2, li, .75) + P('M12.5 7Q4 5 .5 10Q-1 15 4 16.5Q10 17 13.4 14Z', pele, 'stroke="' + li + '" stroke-width="1.3" stroke-linejoin="round"');
}

/* ================================================================ rostos */
var ROSTOS = {
  oval: {m: [[0, 46], [22, 49], [36, 61], [42, 86], [41, 108], [35, 127], [22, 141], [9, 148], [0, 149]], w: 42, q: 149, olho: [17.5, 9, 5.4], sob: 'arco', nariz: 6.5, boca: 12},
  redondo: {m: [[0, 48], [28, 51], [43, 67], [46.5, 92], [45.5, 112], [38, 131], [24, 143], [10, 148], [0, 148.5]], w: 46, q: 148, olho: [18.5, 8.6, 6.3], sob: 'suave', nariz: 7.5, boca: 11},
  quadrado: {m: [[0, 47], [29, 49.5], [41, 64], [43, 92], [43, 115], [40, 134], [25, 146], [10, 148.5], [0, 148.5]], w: 43, q: 148, olho: [18, 9, 4.6], sob: 'reta', nariz: 8, boca: 13.5},
  coracao: {m: [[0, 46], [28, 49], [43, 64], [44.5, 88], [40, 108], [30, 127], [17, 141], [7, 148], [0, 149]], w: 43.5, q: 149, olho: [18, 9.6, 6], sob: 'fina', nariz: 5.5, boca: 10.5},
  comprido: {m: [[0, 42], [23, 45], [35, 61], [38.5, 90], [38.5, 112], [34.5, 134], [23, 148], [10, 154.5], [0, 155]], w: 38.5, q: 155, olho: [16.5, 8.4, 4.8], sob: 'grossa', nariz: 6.5, boca: 12},
  triangular: {m: [[0, 47], [20, 50], [33, 62], [39, 86], [41, 108], [38.5, 128], [23, 146], [9, 149], [0, 149]], w: 40, q: 149, olho: [17, 8.8, 5.2], sob: 'grossa', nariz: 8, boca: 13},
  losango: {m: [[0, 45], [18, 48], [32, 62], [43, 92], [40, 110], [29, 130], [16, 143], [7, 149], [0, 150]], w: 43, q: 150, olho: [17.5, 9.2, 5], sob: 'fina', nariz: 6, boca: 11},
  retangular: {m: [[0, 44], [26, 46.5], [37, 60], [39.5, 90], [39.5, 114], [37, 136], [24, 149], [10, 152], [0, 152]], w: 39.5, q: 152, olho: [17, 8.8, 4.6], sob: 'reta', nariz: 7.5, boca: 13},
  cheio: {m: [[0, 48], [30, 51], [44, 67], [47.5, 92], [48, 114], [43, 134], [28, 146], [12, 149.5], [0, 149.5]], w: 47, q: 149, olho: [19, 8.4, 5.8], sob: 'suave', nariz: 8.5, boca: 12.5},
  fino: {m: [[0, 44], [20, 47], [33, 61], [37, 86], [35.5, 108], [29, 129], [18, 144], [8, 152], [0, 153]], w: 37, q: 153, olho: [15.8, 8.6, 5.6], sob: 'arco', nariz: 5.5, boca: 10}
};
/* mandíbula: só a parte de baixo do rosto muda com o gênero (largura na altura dos olhos, orelhas e cabelo ficam iguais) */
function mandibula(R, fem) {
  var o = {}, k;
  for (k in R) o[k] = R[k];
  o.m = R.m.map(function (p) {
    var t = Math.max(0, Math.min(1, (p[1] - 98) / 30)), queixo = p[1] > 140 && p[0] > 0;
    return [n(p[0] * (1 + t * (fem ? -.05 : queixo ? .28 : .105))), p[1]];
  });
  return o;
}
var OY = 101;                                                    /* linha dos olhos */

function olhos(T, R, pele, iris, li, sombraCor, delineado, o) {
  o = o || {};
  var traco = typeof delineado === 'string' ? delineado : '#1b0610';
  var dx = R.olho[0], w = R.olho[1], h = R.olho[2], s = '';
  [-1, 1].forEach(function (l) {
    var x = 200 + l * dx, y = OY;
    var d = 'M' + (x - w) + ' ' + y + 'C' + (x - w * .55) + ' ' + (y - h * 1.25) + ' ' + (x + w * .55) + ' ' + (y - h * 1.25) + ' ' + (x + w) + ' ' + y + 'C' + (x + w * .55) + ' ' + (y + h) + ' ' + (x - w * .55) + ' ' + (y + h) + ' ' + (x - w) + ' ' + y + 'Z';
    if (sombraCor) s += T.mancha(x + l * 1.5, y - h * 1.05, w * 1.15, h * .85, sombraCor, .95);
    if (o.esfumado) s += T.mancha(x + l, y + h * .9, w * 1.05, h * .6, sombraCor, .9);
    s += P(d, '#fffdf8') + '<g ' + T.clip(d) + '>' + E(x, y - .4, 5, 5, mix(iris, '#12040a', .45)) + E(x, y + .1, 4, 3.9, iris) + P('M' + n(x - 3.2) + ' ' + n(y + 1.2) + 'Q' + x + ' ' + n(y + 5.4) + ' ' + n(x + 3.2) + ' ' + n(y + 1.2) + 'Q' + x + ' ' + n(y + 3) + ' ' + n(x - 3.2) + ' ' + n(y + 1.2) + 'Z', mix(iris, '#ffcf9a', .45)) + E(x, y - .4, 2.5, 2.5, '#12060a') + P('M' + (x - w) + ' ' + (y - h * 1.3) + 'H' + (x + w) + 'V' + (y - h * .55) + 'Q' + x + ' ' + (y - h * .95) + ' ' + (x - w) + ' ' + (y - h * .3) + 'Z', '#5b3a4a', 'opacity=".28"') + '</g>';
    s += E(x + 1.8, y - 2.2, 1.6, 1.6, '#fff') + E(x - 1.7, y + 1.6, .8, .8, '#fff', 'opacity=".7"');
    s += S('M' + n(x - w * .8) + ' ' + n(y - h * 1.2) + 'Q' + x + ' ' + n(y - h * 1.95) + ' ' + n(x + w * .8) + ' ' + n(y - h * 1.2), 1.1, li, .5);
    s += S('M' + (x - w - (l < 0 ? .8 : 0)) + ' ' + y + 'C' + (x - w * .55) + ' ' + (y - h * 1.3) + ' ' + (x + w * .55) + ' ' + (y - h * 1.3) + ' ' + (x + w + (l > 0 ? .8 : 0)) + ' ' + y, delineado ? 3.2 : 2.3, '#1b0610');
    if (o.cilios) s += S([.95, .55, .1].map(function (k, i) { return 'M' + n(x + l * w * k) + ' ' + n(y - h * [.25, .8, 1.02][i]) + 'l' + n(l * [5, 3.6, 1.6][i]) + ' ' + n(-[4, 5.2, 5.4][i]); }).join(''), 1.7, '#1b0610');
    if (delineado) s += P('M' + (x + l * w) + ' ' + (y + .8) + 'L' + (x + l * (w + 6)) + ' ' + (y - 5) + 'L' + (x + l * w * .55) + ' ' + (y - h * .9) + 'Z', traco);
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
function boca(R, lab, li, batom, maq) {
  var w = R.boca, y = 133;
  var inf = 'M' + (200 - w) + ' ' + (y - 1) + 'Q200 ' + (y + 4) + ' ' + (200 + w) + ' ' + (y - 1) + 'Q' + (200 + w * .5) + ' ' + (y + (batom ? 9 : 7.5)) + ' 200 ' + (y + (batom ? 9 : 7.5)) + 'Q' + (200 - w * .5) + ' ' + (y + (batom ? 9 : 7.5)) + ' ' + (200 - w) + ' ' + (y - 1) + 'Z';
  var sup = 'M' + (200 - w) + ' ' + (y - 1) + 'Q' + (200 - w * .4) + ' ' + (y - 6) + ' 200 ' + (y - 2.5) + 'Q' + (200 + w * .4) + ' ' + (y - 6) + ' ' + (200 + w) + ' ' + (y - 1) + 'Q200 ' + (y + 4) + ' ' + (200 - w) + ' ' + (y - 1) + 'Z';
  if (maq === 'doisTons') return P(inf, cla(lab, .45)) + P(sup, esc(lab, .3)) + S('M' + (200 - w - 1) + ' ' + (y - 1.5) + 'Q200 ' + (y + 4.5) + ' ' + (200 + w + 1) + ' ' + (y - 1.5), 1.5, li);
  if (maq === 'gloss') return P(inf, lab) + P(sup, mix(lab, '#2b0a14', .14)) + S('M' + (200 - w - 1) + ' ' + (y - 1.5) + 'Q200 ' + (y + 4.5) + ' ' + (200 + w + 1) + ' ' + (y - 1.5), 1.5, li) + E(200, y + 5.2, w * .55, 1.7, '#fff', 'opacity=".75"') + E(196, y - 2.6, 2.6, .9, '#fff', 'opacity=".55"');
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
  if (id === 'bigodeFino') return r_('', cheio('M200 126C192 122.5 184 124.5 178 130.5C187 127.8 194 129 200 128.6C206 129 213 127.8 222 130.5C216 124.5 208 122.5 200 126Z'));
  if (id === 'morsa') { var mo = 'M200 121.5C189 115 176 121 172 139C179 143 186 139 190 136C194 140 206 140 210 136C214 139 221 143 228 139C224 121 211 115 200 121.5Z'; return r_('', cheio(mo) + fios(mo, 26, 121, 133, 24)); }
  if (id === 'ferradura') return r_('', cheio('M200 124C191 119 180 122 178.5 133L177 151Q181 156 185 151L187 136C190 131 196 130 200 129C204 130 210 131 213 136L215 151Q219 156 223 151L221.5 133C220 122 209 119 200 124Z'));
  if (id === 'mosca') return r_(cheio('M193.5 143Q200 140.5 206.5 143Q205.5 151 200 152Q194.5 151 193.5 143Z'));
  if (id === 'ancora') return r_(cheio('M197.4 142H202.6L203.6 147.5Q212 149 220 143Q214 159 200 161Q186 159 180 143Q188 149 196.4 147.5Z'), cheio(bigodinho(-3)));
  if (id === 'contorno') return r_(cheio('M157 96C158 118 166 135 181 144Q200 153 219 144C234 135 242 118 243 96L244.5 110C243.5 132 232 148 218 155.5C210 159.5 190 159.5 182 155.5C168 148 156.5 132 155.5 110Z'));
  if (id === 'semBigode') { var sb = 'M156 98C158 112 163 122 171 129C179 139 188 142.5 200 142.5C212 142.5 221 139 229 129C237 122 242 112 244 98C248 116 247 134 236 146C228 160 212 166 200 166C188 166 172 160 164 146C153 134 152 116 156 98Z'; return r_(cheio(sb) + fios(sb, 80, 124, 160, 44)); }
  if (id === 'suicas') { var su = 'M155.5 90L163 90C162 106 166 114 176 119.5C185 122 192 120.5 200 124C208 120.5 215 122 224 119.5C234 114 238 106 237 90L244.5 90C247 116 241 134 226 141C218 139 213 131.5 200 129.5C187 131.5 182 139 174 141C159 134 153 116 155.5 90Z'; return r_('', cheio(su) + fios(su, 50, 100, 134, 44)); }
  if (id === 'curta') return r_(P(BARBA_CHEIA, cor, 'stroke="' + li + '" stroke-width="1.2" opacity=".92"') + fios(BARBA_CHEIA, 120, 112, 154, 44), cheio(bigodinho(2)));
  var g_ = id === 'longa'
    ? 'M156 96C158 112 164 123 176 124C185 125 190 121 200 122C210 121 215 125 224 124C236 123 242 112 244 96C250 118 252 136 243 148C252 160 240 176 230 176C234 190 218 200 210 195C208 208 192 208 190 195C182 200 166 190 170 176C160 176 148 160 157 148C148 136 150 118 156 96Z'
    : 'M156 98C158 112 163 122 175 124C184 125 189 121 200 122C211 121 216 125 225 124C237 122 242 112 244 98C248 116 249 132 241 143C244 154 232 164 222 163C218 172 182 172 178 163C168 164 156 154 159 143C151 132 152 116 156 98Z';
  if (id === 'trancada') for (var j = 0; j < 4; j++) s += E(200, 192 - j * 9, 7.2 - (3 - j) * .9, 6.8, cor, 'stroke="' + li + '" stroke-width="1.3"') + S('M' + n(196.5) + ' ' + (190 - j * 9) + 'q3.5 4 7 0', 1.1, cla(cor, .4), .6);
  if (id === 'trancada') s = P('M197 198H203L202 208Q200 210 198 208Z', cor, 'stroke="' + li + '" stroke-width="1.2"') + s + S('M196.5 199.5H203.5', 3.4, '#e96a2c');
  s += cheio(g_) + fios(g_, id === 'longa' ? 130 : 80, 126, id === 'longa' ? 198 : 164, 46);
  return r_(s, cheio(bigodinho(id === 'longa' ? 9 : 5)));
}

/* ================================================================ cabelos (desenhados para w=42, topo 46) */
var CALOTA = 'M157 104C148 54 168 37 200 37C232 37 252 54 243 104C241 90 238 82 232 76C224 66 212 64 200 64C188 64 176 66 168 76C162 82 159 90 157 104Z';
function conta(x, y, rx, ry) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + n(rx) + '" ry="' + n(ry) + '"/>'; }
function nuvem(T, pts, cor, li, cachos) {
  var s = '<g fill="' + li + '">' + pts.map(function (p) { return conta(p[0], p[1], p[2] + 1.6, p[2] + 1.6); }).join('') + '</g><g fill="' + cor + '">' + pts.map(function (p) { return conta(p[0], p[1], p[2], p[2]); }).join('') + '</g>';
  var r = semente(17), t = '';
  pts.forEach(function (p) {
    for (var i = 0; i < (T.diag ? Math.min(2, cachos) : cachos); i++) {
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
  var li = esc(cor, .55), luz = cla(cor, .3), tras = '', frente = '', solto = '', lado = 'cheio';
  var F = T.lin(160, 30, 245, 150, [[0, cla(cor, .16)], [.5, cor], [1, esc(cor, .3)]]);
  function M(d) { return P(d, F, 'stroke="' + li + '" stroke-width="1.6" stroke-linejoin="round"'); }
  function fios(d, op) { return S(d, 1.7, luz, op || .65); }
  function tranca(x0, y0, x1, y1, k, r) {
    var s = '', l = '';
    if (T.diag) k = Math.ceil(k * .8);
    for (var i = 0; i < k; i++) { var t = i / (k - 1); var x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; s += conta(x, y, r, r * 1.25); l += 'M' + n(x - r * .6) + ' ' + n(y - 2) + 'q' + n(r * .6) + ' 4 ' + n(r * 1.1) + ' 0'; }
    return '<g fill="' + cor + '" stroke="' + li + '" stroke-width="1.3">' + s + '</g>' + S(l, 1.1, luz, .6) + E(x1, y1 + r * 1.3, r * .6, r * .5, '#f5c400');
  }
  var liso = fios('M172 56q16-13 36-12M224 52q13 9 16 24');
  function atras(x) { return T.diag ? '<g transform="translate(-24 3)">' + x + '</g>' : x; }
  /* laterais raspadas: manchas em faixas (mais claras embaixo) e pontinhos */
  function rente(op) {
    if (T.diag) return '';
    var r = semente(3), t = '';
    for (var i = 0; i < 190; i++) t += 'M' + n(155 + r() * 90) + ' ' + n(46 + r() * 56) + 'h.1';
    return '<g ' + T.clip('M157.5 100C154 62 172 44.5 200 44.5C228 44.5 246 62 242.5 100C240 88 237 82 232 76C224 68 212 66 200 66C188 66 176 68 168 76C163 82 160 88 157.5 100Z') + '>' + P('M140 30H260V104H140Z', cor, 'opacity="' + n(op * .5 * 100) / 100 + '"') + P('M140 30H260V86H140Z', cor, 'opacity="' + n(op * .6 * 100) / 100 + '"') + P('M140 30H260V70H140Z', cor, 'opacity="' + op + '"') + S(t, 1.5, cor, .8) + '</g>';
  }
  switch (id) {
    case 'careca': lado = ''; frente = E(184, 58, 11, 5, '#fff', 'opacity=".3" transform="rotate(-22 184 58)"'); break;
    case 'raspado': {
      lado = 'rente';
      var d = 'M157.5 100C154 62 172 44.5 200 44.5C228 44.5 246 62 242.5 100C240 88 237 82 232 76C224 68 212 66 200 66C188 66 176 68 168 76C163 82 160 88 157.5 100Z';
      var r = semente(3), t = '';
      for (var i = 0; i < 260; i++) t += 'M' + n(155 + r() * 90) + ' ' + n(44 + r() * 56) + 'h.1';
      if (!T.diag) frente = P(d, cor, 'opacity=".55"') + '<g ' + T.clip(d) + '>' + S(t, 1.5, cor, .9) + '</g>'; break;
    }
    case 'curto': frente = M(CALOTA) + liso; break;
    case 'social': frente = M('M156 105C147 66 164 36 200 34C238 32 254 62 243 104C241 88 238 80 232 72C220 70 196 74 182 62C178 70 170 76 164 80C160 86 158 94 156 105Z') + S('M182 62Q178 50 183 38', 2, esc(cor, .6)) + fios('M188 46q24-8 46 10M192 57q20 6 36 2M166 62q4-10 12-16'); break;
    case 'topete': frente = M('M157 104C152 80 154 64 162 52C160 34 172 18 196 16C226 10 246 26 240 40C250 50 248 76 243 104C241 88 237 78 232 70C212 62 186 66 168 74C162 82 159 92 157 104Z') + fios('M170 48q4-22 32-26M184 54q8-22 44-20M200 60q14-12 34-9'); break;
    case 'franja': frente = M('M155 112C146 62 168 34 200 34C232 34 254 62 245 112C242 100 240 92 236 86Q228 82 224 88Q214 82 208 89Q198 82 190 89Q182 82 174 88Q166 82 164 86C160 92 157 100 155 112Z') + fios('M168 60q6 14 6 24M188 52q3 18 1 32M210 50q2 20 1 32M230 62q-2 12-4 22'); break;
    case 'moicano': {
      lado = 'rente';
      var rr = semente(9), tt = '';
      for (var j = 0; j < 170; j++) { var x = 156 + rr() * 88, y = 48 + rr() * 50; if (y > 72 && x > 166 && x < 234) continue; tt += 'M' + n(x) + ' ' + n(y) + 'h.1'; }
      frente = (T.diag ? '' : '<g ' + T.clip(CALOTA) + '>' + S(tt, 1.5, cor, .65) + '</g>') + M('M183 68C180 54 172 44 180 36L177 26L189 28L190 13L201 23L210 9L213 24L226 20L220 34C230 44 220 56 217 68Q200 62 183 68Z') + fios('M188 58q-2-20 6-30M200 60q0-24 9-38M211 60q3-16 9-26'); break;
    }
    case 'cacheado': lado = 'nuvem'; frente = nuvem(T, arco(200, 80, 42, 37, 172, 368, 11, 13).concat(arco(200, 70, 26, 22, 190, 350, 6, 13), [[200, 56, 14], [178, 66, 11], [222, 66, 11]]), cor, li, 3); break;
    case 'crespo': lado = 'nuvem'; frente = M(CALOTA) + nuvem(T, arco(200, 76, 40, 35, 182, 358, 15, 9).concat(arco(200, 68, 27, 20, 190, 350, 8, 10)), cor, li, 3); break;
    case 'black':
      lado = 'nuvem';
      tras = nuvem(T, arco(200, 84, 58, 54, 140, 400, 19, 19).concat(arco(200, 80, 34, 34, 150, 390, 11, 21), [[200, 70, 26]]), cor, li, 5);
      frente = nuvem(T, arco(200, 80, 40, 30, 202, 338, 8, 10), cor, cor, 3); break;
    case 'puffs':
      tras = nuvem(T, [[156, 44, 16], [146, 36, 13], [166, 34, 13], [146, 54, 12], [164, 52, 14]].concat([[244, 44, 16], [254, 36, 13], [234, 34, 13], [254, 54, 12], [236, 52, 14]]), cor, li, 4);
      frente = M(CALOTA) + fios('M200 39v24M176 48q6 8 8 18M224 48q-6 8-8 18') + espelho(S('M163 57q8-2 12-11', 4, '#f5c400')); break;
    case 'trancas': {
      var at = '', fr = '';
      [-52, -40, 40, 52].forEach(function (x) { at += tranca(200 + x * .9, 88, 200 + x * 1.15, 236, 16, 6.5); });
      [-44, 44].forEach(function (x) { fr += tranca(200 + x, 82, 200 + x * 1.12, 212, 15, 6); });
      tras = at; frente = M(CALOTA) + S('M200 39V64M186 40Q174 52 168 74M214 40Q226 52 232 74', 1.5, luz, .7); solto = fr; break;
    }
    case 'nago': {
      var l = '';
      [-30, -18, -6, 6, 18, 30].forEach(function (x) { l += 'M' + (200 + x * 1.15) + ' 68Q' + (200 + x * 1.2) + ' 48 ' + (200 + x * .55) + ' 40'; });
      var pontas = '';
      [-42, 42].forEach(function (x) { pontas += tranca(200 + x, 96, 200 + x * 1.18, 176, 10, 5); });
      lado = 'nago'; tras = pontas; frente = M(CALOTA) + S(l, 2.6, mix(pele, cor, .35), .9); break;
    }
    case 'dreads': {
      var a = '', b = '';
      [-56, -46, -34, 34, 46, 56].forEach(function (x, i) { var d = 'M' + (200 + x * .6) + ' 60Q' + (200 + x * 1.1) + ' 70 ' + (200 + x * 1.08) + ' ' + (178 + (i % 3) * 14); a += S(d, 12, li) + S(d, 9.5, cor) + S(d, 6, luz, .5, 'stroke-dasharray="1 7"'); });
      [-44, 44].forEach(function (x) { var d = 'M' + (200 + x * .5) + ' 52Q' + (200 + x * 1.15) + ' 58 ' + (200 + x * 1.05) + ' 158'; b += S(d, 11, li) + S(d, 8.6, cor) + S(d, 5, luz, .5, 'stroke-dasharray="1 7"'); });
      tras = a; frente = M(CALOTA) + S('M180 62Q184 46 200 42M220 62Q216 46 200 42M200 62V42', 6, li, .6); solto = b; break;
    }
    case 'coque': tras = ''; frente = atras(E(200, 30, 20, 17, F, 'stroke="' + li + '" stroke-width="1.6"') + fios('M188 28q8-10 22-6M190 38q14 4 22-6')) + M(CALOTA) + liso + atras(S('M186 41q14 6 28 0', 4.5, '#9b1228')); break;
    case 'rabo': tras = M('M222 46C262 40 272 82 264 120C258 148 266 178 254 204C236 190 232 160 240 134C248 104 244 82 224 70Z') + fios('M250 70q10 26 0 62t4 58'); frente = M(CALOTA) + liso + (T.diag ? S('M160 52q-2 6-7 11', 6, '#f5c400') : S('M226 46q10 6 12 14', 6, '#f5c400')); break;
    case 'chanel':
      tras = M('M153 84C146 110 146 134 146 150Q160 160 176 150H224Q240 160 254 150C254 134 254 110 247 84C240 30 160 30 153 84Z');
      lado = 'atras'; solto = M('M154 138C146 112 148 80 158 58C170 34 232 32 244 60C254 82 254 112 246 138Q238 140 236 132C240 110 238 90 232 78C214 78 190 74 178 60C174 70 170 74 165 80C160 92 161 114 164 132Q162 140 154 138Z') + fios('M186 50q18 18 48 22M160 92q-4 20 0 36M241 92q4 20-1 36'); break;
    case 'longo':
      tras = M('M154 84C142 130 146 200 138 262Q170 274 200 262Q230 274 262 262C254 200 258 130 246 84C240 28 160 28 154 84Z') + fios('M150 140q-2 60-4 112M250 140q2 60 4 112', .45);
      lado = 'atras'; solto = M('M200 40C170 38 154 62 153 96C151 130 154 170 146 214Q158 220 168 212C160 170 164 130 164 106C168 86 190 74 200 54C210 74 232 86 236 106C236 130 240 170 232 212Q242 220 254 214C246 170 249 130 247 96C246 62 230 38 200 40Z') + fios('M186 50q-24 14-28 50M214 50q24 14 28 50M157 128q0 36-5 72M243 128q0 36 5 72'); break;
    case 'ondulado':
      tras = M('M154 84C136 108 156 130 142 152C126 176 150 190 138 214C130 236 152 252 170 244Q200 262 230 244C248 252 270 236 262 214C250 190 274 176 258 152C244 130 264 108 246 84C240 26 160 26 154 84Z') + fios('M150 110q-10 24 4 44t-6 50t10 32M250 110q10 24-4 44t6 50t-10 32', .5);
      lado = 'atras'; solto = M('M196 40C166 38 148 66 154 98C158 114 142 128 150 146C158 164 140 180 152 200C162 204 170 196 166 186C156 172 174 158 166 142C158 128 172 118 164 104C166 84 184 72 196 56C208 74 232 74 236 104C228 118 242 128 234 142C226 158 244 172 234 186C230 196 238 204 248 200C260 180 242 164 250 146C258 128 242 114 246 98C252 66 228 34 196 40Z') + fios('M184 50q-22 12-24 44q-10 24-2 44M212 52q24 8 30 42q8 26 0 44'); break;
    case 'cacheadoLongo':
      tras = nuvem(T, arco(200, 84, 47, 44, 180, 360, 11, 17).concat([[152, 108, 17], [147, 132, 18], [152, 158, 17], [148, 184, 15], [168, 172, 16], [248, 108, 17], [253, 132, 18], [248, 158, 17], [252, 184, 15], [232, 172, 16]]), cor, li, 5);
      lado = 'atras'; solto = nuvem(T, arco(200, 78, 40, 32, 184, 356, 10, 11).concat([[157, 100, 10], [155, 118, 9], [243, 100, 10], [245, 118, 9]]), cor, li, 3); break;
    case 'degrade': lado = 'rente'; frente = rente(.42) + M('M161 72C154 46 168 33 184 34Q192 28 204 30Q216 27 224 33C238 36 246 50 239 72C230 65 214 62 200 62C186 62 170 65 161 72Z') + fios('M174 50q4-10 12-12M190 52q3-12 12-16M208 52q4-10 12-13M224 56q3-8 8-10'); break;
    case 'militar': lado = 'rente'; frente = rente(.6) + M('M159 76C155 58 157 40 166 38Q200 33 234 38C243 40 245 58 241 76C231 67 214 64.5 200 64.5C186 64.5 169 67 159 76Z') + S((function () { var q = semente(21), a = ''; for (var i = 0; i < 60; i++) a += 'M' + n(164 + q() * 72) + ' ' + n(41 + q() * 18) + 'v2.6'; return a; })(), 1.2, luz, .5); break;
    case 'undercut': lado = 'rente'; frente = rente(.42) + M('M160 76C146 48 162 24 196 22C234 18 258 40 246 82C240 66 226 60 206 62C190 66 172 64 160 76Z') + fios('M168 56q10-22 38-26M178 60q14-22 46-22M196 60q18-14 42-4M222 58q12 2 18 12'); break;
    case 'samurai': lado = 'rente'; frente = rente(.42) + atras(E(200, 28, 13, 12, F, 'stroke="' + li + '" stroke-width="1.6"') + fios('M192 26q7-7 15-2M194 33q8 3 13-3')) + M('M163 74C156 50 176 38 200 37C224 38 244 50 237 74C226 65 212 63 200 63C188 63 174 65 163 74Z') + fios('M174 64q4-16 20-22M188 60q2-12 9-18M212 60q-2-12-9-18M226 64q-4-16-20-22') + atras(S('M190 39q10 5 20 0', 4, '#5a1f82')); break;
    case 'topeteAlto': frente = M('M157 102C151 82 153 64 160 54C150 32 168 14 194 15C214 4 246 12 246 30C258 44 250 62 246 74C247 86 245 96 243 104C241 88 237 78 231 72C212 62 186 64 170 74C162 82 159 92 157 102Z') + fios('M170 52q-4-22 24-30M184 55q0-24 32-34M202 57q6-22 34-25M222 58q8-12 20-12'); break;
    case 'blackRisco': lado = 'nuvem'; frente = M(CALOTA) + nuvem(T, arco(200, 78, 41, 38, 180, 360, 17, 7).concat(arco(200, 74, 30, 27, 190, 350, 11, 9)), cor, li, 2) + S('M181 47Q166 58 160.5 76', 3, mix(pele, cor, .12)); break;
    case 'dreadsCurtos': {
      var da = '', db = '';
      [[-24, 40, -50, 84], [-30, 46, -53, 100], [24, 40, 50, 84], [30, 46, 53, 100], [-18, 38, -44, 66], [18, 38, 44, 66], [-12, 38, -29, 74], [12, 38, 29, 74], [-5, 37, -13, 72], [5, 37, 14, 72]].forEach(function (v, i) { var d = 'M' + (200 + v[0]) + ' ' + v[1] + 'Q' + (200 + v[2] * .95) + ' ' + (v[1] - 2) + ' ' + (200 + v[2]) + ' ' + v[3], x = S(d, 10.5, li) + S(d, 8, cor) + S(d, 4.6, luz, .5, 'stroke-dasharray="1 6"'); if (i < 4) da += x; else db += x; });
      frente = M(CALOTA) + db; solto = da; break;
    }
    case 'franjaCaida': frente = M('M156 106C144 60 166 32 200 32C236 32 256 60 245 108C243 98 241 90 238 84C232 96 206 92 184 62C178 74 170 78 165 84C160 90 158 96 156 106Z') + S('M184 62Q180 48 186 37', 2, esc(cor, .6)) + fios('M190 58q14 24 40 28M194 48q18 20 42 26M206 42q18 6 32 22M170 62q3-10 9-15'); break;
    case 'calvicie': frente = E(184, 56, 12, 5, '#fff', 'opacity=".3" transform="rotate(-22 184 56)"') + espelho(M('M242 106C250 88 248 68 238 58C232 66 233 78 237 86C239 92 241 98 242 106Z')) + S('M190 47q10-5 22-1M186 52q14-6 30-1', 1.3, cor, .7); break;
    case 'mullet': tras = M('M157 96C146 124 148 152 150 180Q164 176 172 186Q186 180 198 188Q212 180 226 187Q236 176 250 180C252 152 254 124 243 96Z') + fios('M156 130q-3 24 0 44M244 130q3 24 0 44', .5); frente = M('M157 104C148 54 166 34 200 34C234 34 252 54 243 104C241 90 238 82 233 77L225 84L219 72L210 82L202 70L193 82L185 71L177 83L168 76C162 82 159 90 157 104Z') + fios('M172 56q4 8 5 20M190 48q3 12 3 24M208 48q2 14 2 24M226 56q-1 10-2 20'); break;
    case 'longoPreso': {
      var rb = 'M156 116C138 132 138 158 144 180C146 200 138 214 146 232C160 226 166 208 164 190C163 170 168 146 170 126Z';
      frente = M(CALOTA) + fios('M200 40Q180 50 166 78M200 40Q220 50 234 78M186 44Q168 58 161 86M214 44Q232 58 239 86'); solto = M(rb) + fios('M154 140q-8 24 0 48t0 34M162 142q-4 20-2 44', .6) + S('M155 128q8 7 16 4', 5, '#f5c400'); break;
    }
    case 'trancasCurtas': {
      var ca = '', cb = '';
      [-47, -40, 40, 47].forEach(function (x, i) { var q = tranca(200 + x, i % 3 ? 82 : 92, 200 + x * 1.1, i % 3 ? 136 : 142, 7, 5.4); if (i % 3) cb += q; else ca += q; });
      frente = M(CALOTA) + S('M200 39V64M184 41Q172 52 165 76M216 41Q228 52 235 76M192 39Q186 50 182 66M208 39Q214 50 218 66', 1.6, luz, .7); solto = ca + cb; break;
    }
  }
  return {tras: tras, frente: frente, solto: solto, lado: lado, F: F, li: li, cor: cor};
}

/* ================================================================ acessórios de cabeça */
var CHAPEUS = {
  palha: {aba: 66, d: function (T, c) {
    var li = esc(c, .45), t = '';
    [-34, -20, -6, 8, 22, 36].forEach(function (x) { t += 'M' + (200 + x * .8) + ' 27Q' + (200 + x) + ' 44 ' + (200 + x * 1.05) + ' 54'; });
    return peca(T, 'M160 70C158 36 166 22 200 21C234 22 242 36 240 70Z', c) + S(t + 'M160 40Q200 48 240 40', 1.2, li, .6) + P('M159 54Q200 63 241 54L241 67Q200 75 159 67Z', '#9b1228') +
      peca(T, 'M118 74Q150 56 200 58Q250 56 282 74Q262 88 200 78Q138 88 118 74Z', c, {sw: 6}) + S('M132 74Q200 60 268 74M146 78Q200 68 254 78', 1.2, li, .7);
  }},
  pescador: {aba: 70, d: function (T, c) {
    return peca(T, 'M162 64C162 34 172 25 200 25C228 25 238 34 238 64Z', c) + S('M163 52Q200 58 237 52', 1.2, esc(c, .5), .8) + peca(T, 'M160 58Q200 66 240 58L254 84Q200 70 146 84Z', c, {sw: 6}) + S('M155 70Q200 62 245 70M151 77Q200 67 249 77', 1.1, cla(c, .4), .7);
  }},
  viseira: {aba: 0, d: function (T, c) {
    return peca(T, 'M157 74Q200 54 243 74L242 60Q200 41 158 60Z', cla(c, .12), {sw: 5}) + peca(T, 'M154 71Q200 57 246 71Q255 88 240 97Q200 79 160 97Q145 88 154 71Z', esc(c, .16), {sw: 5}) + S('M162 88Q200 71 238 88', 1.3, cla(c, .4), .7);
  }},
  bandana: {aba: 66, d: function (T, c) {
    var p = '';
    [[172, 50], [188, 40], [206, 44], [224, 50], [190, 56], [214, 58], [178, 62], [232, 62]].forEach(function (q) { p += E(q[0], q[1], 2.4, 2.4, cla(c, .75)); });
    return P('M242 66l18 4-6 10-12-6Z M243 70l10 16-10 2-5-14Z', c, 'stroke="' + esc(c, .65) + '" stroke-width="1.4" stroke-linejoin="round"') + peca(T, 'M155 76C148 44 168 32 200 32C232 32 252 44 245 76Q200 56 155 76Z', c) + p + S('M156 74Q200 54 244 74', 3, esc(c, .3)) + E(242, 70, 5.5, 5, c, 'stroke="' + esc(c, .65) + '" stroke-width="1.4"');
  }},
  turbante: {aba: 70, d: function (T, c) {
    return peca(T, 'M154 80C134 62 140 30 168 20Q184 10 200 13Q216 10 232 20C260 30 266 62 246 80Q200 60 154 80Z', c) + espelho(S('M208 58Q228 46 252 66M208 52Q230 32 258 48M206 46Q222 20 246 28M202 42Q206 24 222 16', 1.8, esc(c, .5), .8) + S('M210 55Q230 40 254 57M208 49Q226 27 250 37', 4, cla(c, .4), .3)) + peca(T, 'M188 40Q200 32 212 40Q208 52 213 64Q200 70 187 64Q192 52 188 40Z', cla(c, .14), {sw: 4}) + S('M195 40Q198 52 195 64M204 39Q203 52 206 65', 1.3, esc(c, .5), .7);
  }},
  flores: {aba: 0, d: function (T, c) {
    var s = S('M157 76Q200 48 243 76', 4, '#2f7a45');
    [[159, 74, .8], [171, 66, .95], [185, 60, 1.05], [200, 58, 1.2], [215, 60, 1.05], [229, 66, .95], [241, 74, .8]].forEach(function (q, i) { s += folha(q[0] + 6, q[1] + 6, .5 * q[2], 40) + florzinha(q[0], q[1], q[2], i % 2 ? cla(c, .75) : c); });
    return s;
  }},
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
/* flor de cinco pétalas e folha */
function faixa(T, c) { var e = 'stroke="' + esc(c, .65) + '" stroke-width="'; return P('M156 80Q200 54 244 80L242 68Q200 40 158 68Z', T.pano(c), e + '1.6"') + E(236, 66, 7, 6, c, e + '1.4"') + P('M238 62l15-10-3 13ZM240 68l15 3-11 7Z', c, e + '1.2"'); }
function florzinha(x, y, e, c, miolo) {
  var s = '', b = 'stroke="' + esc(c, .5) + '" stroke-width=".9"';
  for (var i = 0; i < 5; i++) { var a = (i * 72 - 90) * Math.PI / 180; s += E(x + Math.cos(a) * 4.6 * e, y + Math.sin(a) * 4.6 * e, 3.9 * e, 3.9 * e, c, b); }
  return s + E(x, y, 2.8 * e, 2.8 * e, miolo || '#f5c400');
}
function folha(x, y, e, giro) { return '<path d="M0 0Q6 -7 14 -4Q9 5 0 0Z" fill="#2f7a45" stroke="#17401f" stroke-width="1" transform="translate(' + x + ' ' + y + ') rotate(' + giro + ') scale(' + e + ')"/>'; }
/* brincos: um lado só, com o furo da orelha em (x, y) */
var BRINCO = {
  argolas: function (T, x, y, a) { return E(x, y + 8, 7, 8.5, 'none', 'stroke="' + esc(a, .45) + '" stroke-width="3.6"') + E(x, y + 7.5, 7, 8.5, 'none', 'stroke="' + a + '" stroke-width="2"'); },
  brinco: function (T, x, y, a) { return E(x, y - .5, 3.4, 3.4, a, 'stroke="#fff6e6" stroke-width="1.2"'); },
  brincoLongo: function (T, x, y, a) { return S('M' + x + ' ' + y + 'v20', 1.8, esc(a, .25)) + E(x, y, 2.2, 2.2, a) + E(x, y + 9, 2.4, 2.4, a) + P('M' + x + ' ' + (y + 14) + 'l5 8-5 9-5-9Z', a, 'stroke="' + esc(a, .5) + '" stroke-width="1.1"'); },
  gota: function (T, x, y, a) { return E(x, y, 2, 2, '#e8b423') + P('M' + x + ' ' + (y + 2) + 'C' + (x + 2) + ' ' + (y + 8) + ' ' + (x + 6) + ' ' + (y + 10) + ' ' + (x + 5) + ' ' + (y + 15) + 'Q' + x + ' ' + (y + 21) + ' ' + (x - 5) + ' ' + (y + 15) + 'C' + (x - 6) + ' ' + (y + 10) + ' ' + (x - 2) + ' ' + (y + 8) + ' ' + x + ' ' + (y + 2) + 'Z', a, 'stroke="#e8b423" stroke-width="1.4"') + E(x - 1.8, y + 13, 1.2, 2, '#fff', 'opacity=".6"'); },
  pena: function (T, x, y, a) { return E(x, y, 2, 2, '#e8b423') + P('M' + x + ' ' + (y + 3) + 'C' + (x + 8) + ' ' + (y + 12) + ' ' + (x + 7) + ' ' + (y + 24) + ' ' + x + ' ' + (y + 32) + 'C' + (x - 7) + ' ' + (y + 24) + ' ' + (x - 8) + ' ' + (y + 12) + ' ' + x + ' ' + (y + 3) + 'Z', a, 'stroke="' + esc(a, .55) + '" stroke-width="1.2"') + S('M' + x + ' ' + (y + 3) + 'v26M' + x + ' ' + (y + 14) + 'l4-4M' + x + ' ' + (y + 20) + 'l4-4M' + x + ' ' + (y + 17) + 'l-4-4M' + x + ' ' + (y + 23) + 'l-4-4', 1, cla(a, .55), .9); },
  alargador: function (T, x, y, a) { return E(x, y, 5, 5.4, a, 'stroke="' + esc(a, .6) + '" stroke-width="1.2"') + E(x, y, 2.6, 2.9, cla(a, .35)); },
  lapis: function (T, x, y, a) { return ''; }
};
/* lápis atrás da orelha: aponta para a frente do rosto; l = 1 na orelha da direita da tela */
function lapis(x, y, a, l) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + l * 14 + ') scale(' + l + ' 1)">' + P('M-20 -2.8H16V2.8H-20Z', a, 'stroke="' + esc(a, .6) + '" stroke-width="1.2"') + P('M16 -2.8H21Q23 0 21 2.8H16Z', '#e0568c', 'stroke="#7a2a5a" stroke-width="1"') + P('M-20 -2.8L-28 0L-20 2.8Z', '#f1d9b0', 'stroke="' + esc(a, .6) + '" stroke-width="1"') + P('M-25.5 -.9L-28 0L-25.5 .9Z', '#1b0a10') + '</g>'; }
/* coisas do nariz (x, y) = meio da base do nariz */
function noNariz(id, R, c, x, l) {
  if (id === 'pontinho') return E(x + l * (R.nariz - .5), 118.5, 1.9, 1.9, c, 'stroke="#fff6e6" stroke-width=".7"');
  if (id === 'septo') return S('M' + n(x - 3) + ' 122.5Q' + n(x - 4.4) + ' 128.5 ' + x + ' 129Q' + n(x + 4.4) + ' 128.5 ' + n(x + 3) + ' 122.5', 1.9, c) + E(x - 3, 123, 1.4, 1.4, c) + E(x + 3, 123, 1.4, 1.4, c);
  if (id === 'curativo') return '<g transform="rotate(-8 ' + x + ' 112)">' + P('M' + n(x - 11) + ' 108H' + n(x + 11) + 'Q' + n(x + 15) + ' 112 ' + n(x + 11) + ' 116H' + n(x - 11) + 'Q' + n(x - 15) + ' 112 ' + n(x - 11) + ' 108Z', c, 'stroke="' + esc(c, .45) + '" stroke-width="1.1"') + P('M' + n(x - 4.5) + ' 108H' + n(x + 4.5) + 'V116H' + n(x - 4.5) + 'Z', cla(c, .4)) + '</g>';
  return '';
}
function oculos(id, R, c, semHaste) {
  var dx = R.olho[0], x0 = 200 - dx, y = OY, ar = esc(c, .35);
  var um, lw0 = 14;
  if (id === 'protecao') return P('M' + (x0 - 15) + ' ' + (y - 11) + 'Q200 ' + (y - 15) + ' ' + (200 + dx + 15) + ' ' + (y - 11) + 'Q' + (200 + dx + 19) + ' ' + (y + 12) + ' ' + (200 + dx + 4) + ' ' + (y + 14) + 'Q206 ' + (y + 14) + ' 200 ' + (y + 6) + 'Q194 ' + (y + 14) + ' ' + (x0 - 4) + ' ' + (y + 14) + 'Q' + (x0 - 19) + ' ' + (y + 12) + ' ' + (x0 - 15) + ' ' + (y - 11) + 'Z', '#dff1f7', 'fill-opacity=".5" stroke="' + ar + '" stroke-width="3.4" stroke-linejoin="round"') + S('M' + (x0 - 9) + ' ' + (y - 5) + 'l8-2M' + (x0 - 10) + ' ' + y + 'l4-1', 1.8, '#fff', .8) + (semHaste ? '' : espelho(S('M' + (200 + dx + 16) + ' ' + (y - 3) + 'L' + (200 + R.w) + ' ' + (y - 5), 4.4, ar)));
  if (id === 'oculosRedondo') um = function (x) { return E(x, y, 13.5, 13.5, 'none', 'stroke="' + ar + '" stroke-width="2.6"'); };
  else if (id === 'oculosQuadrado') um = function (x) { return '<rect x="' + (x - 14) + '" y="' + (y - 10) + '" width="28" height="21" rx="5" fill="none" stroke="' + ar + '" stroke-width="3"/>'; };
  else if (id === 'gatinho') um = function (x) { var l = x < 200 ? -1 : 1; return P('M' + (x - l * 13) + ' ' + (y - 6) + 'Q' + x + ' ' + (y - 11) + ' ' + (x + l * 18) + ' ' + (y - 14) + 'Q' + (x + l * 17) + ' ' + (y + 11) + ' ' + x + ' ' + (y + 11) + 'Q' + (x - l * 14) + ' ' + (y + 10) + ' ' + (x - l * 13) + ' ' + (y - 6) + 'Z', 'none', 'stroke="' + ar + '" stroke-width="3" stroke-linejoin="round"'); };
  else if (id === 'aviador') um = function (x) { var l = x < 200 ? -1 : 1; return P('M' + (x - l * 13) + ' ' + (y - 9) + 'Q' + x + ' ' + (y - 12) + ' ' + (x + l * 14) + ' ' + (y - 8) + 'Q' + (x + l * 15) + ' ' + (y + 15) + ' ' + (x + l * 2) + ' ' + (y + 15) + 'Q' + (x - l * 13) + ' ' + (y + 12) + ' ' + (x - l * 13) + ' ' + (y - 9) + 'Z', '#3a2a18', 'fill-opacity=".72" stroke="' + c + '" stroke-width="2.4"') + S('M' + (x - 7) + ' ' + (y - 4) + 'l7-2', 1.8, '#fff', .5); };
  else if (id === 'coracao') um = function (x) { return P('M' + x + ' ' + (y - 6) + 'C' + (x - 4) + ' ' + (y - 14) + ' ' + (x - 16) + ' ' + (y - 12) + ' ' + (x - 15) + ' ' + (y - 1) + 'C' + (x - 14) + ' ' + (y + 7) + ' ' + (x - 5) + ' ' + (y + 11) + ' ' + x + ' ' + (y + 16) + 'C' + (x + 5) + ' ' + (y + 11) + ' ' + (x + 14) + ' ' + (y + 7) + ' ' + (x + 15) + ' ' + (y - 1) + 'C' + (x + 16) + ' ' + (y - 12) + ' ' + (x + 4) + ' ' + (y - 14) + ' ' + x + ' ' + (y - 6) + 'Z', c, 'fill-opacity=".5" stroke="' + ar + '" stroke-width="2.6" stroke-linejoin="round"') + S('M' + (x - 9) + ' ' + (y - 5) + 'l5-2', 1.8, '#fff', .7); };
  else if (id === 'leitura') um = function (x) { return P('M' + (x - 13) + ' ' + (y + 2) + 'H' + (x + 13) + 'Q' + (x + 13) + ' ' + (y + 15) + ' ' + x + ' ' + (y + 15) + 'Q' + (x - 13) + ' ' + (y + 15) + ' ' + (x - 13) + ' ' + (y + 2) + 'Z', '#dff1f7', 'fill-opacity=".35" stroke="' + ar + '" stroke-width="2.6" stroke-linejoin="round"'); };
  else um = function (x) { return P('M' + (x - 14) + ' ' + (y - 9) + 'H' + (x + 14) + 'Q' + (x + 15) + ' ' + (y + 12) + ' ' + x + ' ' + (y + 12) + 'Q' + (x - 15) + ' ' + (y + 12) + ' ' + (x - 14) + ' ' + (y - 9) + 'Z', '#1b1020', 'stroke="' + ar + '" stroke-width="2.6"') + S('M' + (x - 8) + ' ' + (y - 4) + 'l7-2M' + (x - 9) + ' ' + y + 'l3-1', 1.8, '#fff', .55); };
  var lw = id === 'oculosRedondo' ? 13.5 : 14;
  var py = id === 'leitura' ? y + 6 : y;
  if (id === 'leitura') lw = 13;
  if (id === 'gatinho') lw = 13;
  return um(x0) + um(200 + dx) + S('M' + (x0 + lw) + ' ' + (py - 3) + 'Q200 ' + (py - 8) + ' ' + (200 + dx - lw) + ' ' + (py - 3), 2.4, ar) +
    (semHaste ? '' : espelho(S('M' + (200 + dx + lw) + ' ' + (py - 3) + 'L' + (200 + R.w) + ' ' + (y - 5), 2.4, ar)));
}

/* ================================================================ peças do provador */
var AMARELO = '#f5c400';
BLUSA.camisetaPortal = {manga: 'curta', barra: 318, fundo: 14, semPeitilho: true, barraManga: AMARELO, cima: function (T, g, c) {
  return S('M' + n(200 - g.pesc - 3) + ' 159C' + n(200 - g.pesc - 3) + ' 178 ' + n(200 + g.pesc + 3) + ' 178 ' + n(200 + g.pesc + 3) + ' 159', 4.5, AMARELO) +
    redondo(g, 200, 230, adaga(169, 199, 1.3));
}};
BLUSA.macacaoTopo = {manga: 'longa', barra: 312, fundo: 8, folga: 4, semPeitilho: true, punho: 2, cima: function (T, g, c) {
  var li = esc(c, .65), w = Math.min(24, g.peito * .5), x = Math.min(g.peito * .48, 30), s = '';
  [-1, 1].forEach(function (l) {
    var m = 200 + l * x;
    s += P('M' + n(m - w / 2) + ' 214H' + n(m + w / 2) + 'V237Q' + n(m) + ' 242 ' + n(m - w / 2) + ' 237Z', esc(c, .08), 'stroke="' + li + '" stroke-width="1.4"') + S('M' + n(m - w / 2) + ' 221H' + n(m + w / 2), 1.4, li) + E(m, 219, 1.8, 1.8, '#c9ccd4');
  });
  return s + S('M200 174V312', 3.4, li) + S('M200 174V312', 1.2, '#c9ccd4') + P('M197.5 188h5v10h-5Z', '#c9ccd4', 'stroke="' + li + '" stroke-width="1"') + golaCamisa(g, c);
}};
BLUSA.camisaEpoca = {manga: 'longa', barra: 302, fundo: 8, punho: 1, semPeitilho: true, cima: function (T, g, c) {
  var w = g.pesc + 2, li = esc(c, .45);
  return peca(T, 'M' + n(200 - w) + ' 154Q200 166 ' + n(200 + w) + ' 154L' + n(200 + w + 2) + ' 164Q200 178 ' + n(200 - w - 2) + ' 164Z', c, {sw: 4}) +
    S('M196 174V298M204 174V298', 1, li) + botoes(184, 292, '#8a6a4a');
}};
BLUSA.blusaEpoca = {manga: 'longa', barra: 302, fundo: 6, punho: 1, folga: 3, semPeitilho: true, cima: function (T, g, c) {
  var w = g.pesc + 2, li = esc(c, .45);
  var s = peca(T, 'M' + n(200 - w) + ' 149Q200 156 ' + n(200 + w) + ' 149L' + n(200 + w + 2) + ' 166Q200 178 ' + n(200 - w - 2) + ' 166Z', c, {sw: 4});
  s += espelho(S('M' + n(200 + 9) + ' 176Q' + n(200 + 14) + ' 230 ' + n(200 + 8) + ' 300', 1.1, li));
  return s + botoes(180, 292, '#8a6a4a') + E(200, 170, 5, 6, '#e8b423', 'stroke="#7a5600" stroke-width="1.2"');
}};

PALETO.jaquetaPinhao = {manga: true, punho: AMARELO, corpo: function (T, g, c) {
  var li = esc(c, .68), nk = g.pesc + 5, q = g.qd + 6.5, rib = esc(c, .25);
  var s = peca(T, tronco(g, 6, 328, nk, 12), c, {dentro: volume(g, c)});
  s += P('M' + n(200 - q) + ' 310Q200 316 ' + n(200 + q) + ' 310V327Q200 335 ' + n(200 - q) + ' 327Z', rib, 'stroke="' + li + '" stroke-width="1.6"');
  s += S('M' + n(200 - q + 1) + ' 316Q200 323 ' + n(200 + q - 1) + ' 316M' + n(200 - q + 1) + ' 322Q200 329 ' + n(200 + q - 1) + ' 322', 2.4, AMARELO);
  var gola = 'M' + n(200 - nk) + ' 156C' + n(200 - nk) + ' 180 ' + n(200 + nk) + ' 180 ' + n(200 + nk) + ' 156';
  s += S(gola, 10, rib) + S(gola, 2.4, AMARELO) + S('M200 176V332', 3.2, li) + S('M200 176V332', 1.2, '#c9ccd4') + P('M197.5 180h5v11h-5Z', AMARELO, 'stroke="' + li + '" stroke-width="1"');
  s += espelho(S('M' + n(200 + g.cin * .46) + ' 272L' + n(200 + g.cin * .72) + ' 298', 3.4, li));
  var x = n(200 + Math.min(g.peito * .42, 25));
  return s + redondo(g, x, 238, adaga(n(x - 15), 223, .62));
}};
PALETO.coleteEpoca = {manga: false, corpo: function (T, g, c) {
  var s = PALETO.colete.corpo(T, g, c), x = Math.min(g.cin * .62, 34);
  s += S('M200 264Q' + n(200 + x * .45) + ' 296 ' + n(200 + x) + ' 279', 2.2, '#e8b423') + E(n(200 + x), 280, 3, 3, '#e8b423');
  return s + espelho(P('M' + n(200 + g.pesc + 3) + ' 160L' + n(200 + g.pesc + 14) + ' 184L' + n(200 + g.pesc + 8) + ' 190L' + n(200 + g.pesc + 13) + ' 196L200 232Z', cla(c, .14), 'stroke="' + esc(c, .68) + '" stroke-width="1.4" stroke-linejoin="round"'));
}};
/* xale: fica por cima dos braços */
PALETO.xale = {manga: false, porCima: true, corpo: function (T, g, c) {
  var nk = g.pesc + 2, om = g.sw + 9, li = esc(c, .68);
  function lateralX(l) {
    function x(v) { return n(200 + l * v); }
    var d = 'M' + x(nk) + ' 158C' + x(nk + 10) + ' 166 ' + x(om - 14) + ' 168 ' + x(om - 3) + ' 188C' + x(om + 4) + ' 206 ' + x(om + 3) + ' 224 ' + x(om - 2) + ' 240' +
      'Q' + x(om * .55) + ' 268 ' + x(-10) + ' 290Q' + x(-6) + ' 262 ' + x(2) + ' 232Q' + x(nk * .7) + ' 196 ' + x(nk) + ' 158Z';
    var franja = '', p0 = [om - 2, 240], p1 = [om * .55, 268], p2 = [-10, 290];
    for (var i = 1; i < 16; i++) {
      var t = i / 16, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), e = t * t;
      var px = a * p0[0] + b * p1[0] + e * p2[0], py = a * p0[1] + b * p1[1] + e * p2[1];
      franja += 'M' + x(px) + ' ' + n(py) + 'l' + (l * 1.5) + ' 10';
    }
    return S(franja, 1.8, c) + peca(T, d, c) + S('M' + x(om - 6) + ' 226Q' + x(om * .5) + ' 250 ' + x(0) + ' 268', 3, cla(c, .35), .6) + S('M' + x(om - 10) + ' 208Q' + x(om * .42) + ' 224 ' + x(4) + ' 240', 1.6, esc(c, .45), .6);
  }
  return lateralX(1) + lateralX(-1);
}};

CALCA.macacao = function (T, g, c) {
  var x = 200 + g.kx, w = g.joe * .8;
  return calcaBase(T, g, c, 4, g.tor + 4, espelho(P('M' + n(x - w) + ' 440H' + n(x + w + 2) + 'L' + n(x + w) + ' 476Q' + n(x) + ' 482 ' + n(x - w) + ' 476Z', esc(c, .12), 'stroke="' + esc(c, .65) + '" stroke-width="1.4"')));
};
CALCA.calcaEpoca = function (T, g, c) {
  var t = g.tor + 6, risca = '', x = g.ax;
  [-.45, .05, .55].forEach(function (k) { risca += 'M' + n(200 + g.qd * .5 + k * g.joe) + ' 330L' + n(200 + g.kx + k * g.joe) + ' 455L' + n(200 + x + k * g.tor) + ' 535'; });
  return calcaBase(T, g, c, 4, t, espelho(S(risca, .9, cla(c, .35), .55) + P('M' + n(200 + x - t - .5) + ' 537H' + n(200 + x + t + .5) + 'V549H' + n(200 + x - t - .5) + 'Z', esc(c, .12), 'stroke="' + esc(c, .65) + '" stroke-width="1.4"')));
};
CALCA.saiaEpoca = function (T, g, c) {
  var w = g.wb + 1, b = Math.max(g.qd + 4, g.kx + g.joe + 4) + 14;
  return saia(T, g, c, 546, 14) + S('M' + n(200 - b + 4) + ' 528Q200 538 ' + n(200 + b - 4) + ' 528M' + n(200 - b + 3) + ' 534Q200 544 ' + n(200 + b - 3) + ' 534', 2, cla(c, .28)) +
    P('M' + n(200 - w - 1) + ' 294H' + n(200 + w + 1) + 'V308H' + n(200 - w - 1) + 'Z', esc(c, .3), 'stroke="' + esc(c, .65) + '" stroke-width="1.4"');
};

CHAPEUS.boinaPinhao = {aba: 64, d: function (T, c) {
  return peca(T, 'M156 70C132 60 148 28 196 26C246 22 270 46 254 60C250 68 240 68 242 72Q200 56 156 70Z', c) + S('M156 70Q200 55 242 72', 5, AMARELO) + S('M204 27q2-9 8-10', 4, esc(c, .3)) + adaga(211, 33, .66);
}};
CHAPEUS.boinaEpoca = {aba: 66, d: function (T, c) {
  var s = peca(T, 'M150 70C140 40 166 28 200 28C234 28 260 40 250 70Q200 54 150 70Z', c);
  s += S('M200 30Q184 44 178 62M200 30Q216 44 222 62M200 30V57', 1.2, esc(c, .5), .8) + E(200, 30, 4.5, 3, esc(c, .2), 'stroke="' + esc(c, .65) + '" stroke-width="1"');
  return s + peca(T, 'M156 68Q200 50 244 68Q246 79 232 79Q200 68 168 79Q154 79 156 68Z', esc(c, .14), {sw: 5});
}};

/* ================================================================ configuração */
var FIXOS = ['genero', 'peso', 'musculos', 'altura', 'pele', 'rosto', 'olhosCor'];
var CORPO_ANTIGO = {magro: [.15, .2], medio: [.45, .35], forte: [.5, .85], gordo: [.88, .35]};
function cor(v, p) { return typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : p; }
function medida(v, p) { var x = typeof v === 'string' && v.trim() ? +v : v; return typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(1, x)) : p; }
function daCategoria(id) { return CATEGORIAS.filter(function (c) { return c.id === id; })[0]; }
function temItem(id, v) { return daCategoria(id).itens.some(function (i) { return i.id === v; }) || (SKIN_PECAS[id] || []).indexOf(v) >= 0; }

/* aceita a configuração antiga (corpo, rostoCor, acessorios em lista) ou a nova e devolve a nova, completa */
function migrar(conf) {
  if (!conf || typeof conf !== 'object') return null;
  var o = {}, antigo = CORPO_ANTIGO.hasOwnProperty(conf.corpo) ? CORPO_ANTIGO[conf.corpo] : null;
  o.genero = conf.genero === 'masculino' || conf.genero === 'feminino' ? conf.genero : PADRAO.genero;
  o.peso = medida(conf.peso, antigo ? antigo[0] : PADRAO.peso);
  o.musculos = medida(conf.musculos, antigo ? antigo[1] : PADRAO.musculos);
  o.altura = medida(conf.altura, PADRAO.altura);
  o.olhosCor = cor(conf.olhosCor, cor(conf.rostoCor, PADRAO.olhosCor));
  CATEGORIAS.forEach(function (c) {
    if (c.id === 'acessorios' || c.id === 'olhos') return;
    o[c.id] = temItem(c.id, conf[c.id]) ? conf[c.id] : PADRAO[c.id];
    if (c.cores && c.id !== 'barba') o[c.id + 'Cor'] = cor(conf[c.id + 'Cor'], PADRAO[c.id + 'Cor']);
  });
  if (cor(conf.barbaCor)) o.barbaCor = cor(conf.barbaCor);
  var acs = conf.acessorios, lista = [];
  if (Array.isArray(acs)) lista = acs;
  else if (acs && typeof acs === 'object') LUGARES.forEach(function (l) { if (ACESSORIO.hasOwnProperty(acs[l.id]) && ACESSORIO[acs[l.id]].lugar === l.id) lista.push(acs[l.id]); });
  o.acessorios = {};
  lista.forEach(function (id) { if (ACESSORIO.hasOwnProperty(id) && !o.acessorios[ACESSORIO[id].lugar]) o.acessorios[ACESSORIO[id].lugar] = id; });
  o.acessoriosCor = {};
  var cs = conf.acessoriosCor;
  if (typeof cs === 'string') {                                  /* antiga: uma cor só para todos */
    lista.forEach(function (id) { if (cor(cs) && ACESSORIO.hasOwnProperty(id) && ACESSORIO[id].cor) o.acessoriosCor[id] = cor(cs); });
  } else if (cs && typeof cs === 'object') {
    Object.keys(cs).forEach(function (id) { if (ACESSORIO.hasOwnProperty(id) && ACESSORIO[id].cor && cor(cs[id])) o.acessoriosCor[id] = cor(cs[id]); });
  }
  return o;
}

/* junta a peça do provador à conf do jogador, sem alterar a original */
function vestir(conf, id) {
  var o = migrar(conf) || migrar(PADRAO), k = SKINS.filter(function (x) { return x.id === id; })[0];
  if (!k) return o;
  Object.keys(k.muda).forEach(function (c) {
    if (c !== 'acessorios') { o[c] = k.muda[c]; return; }
    Object.keys(k.muda[c]).forEach(function (l) { o.acessorios[l] = k.muda[c][l]; delete o.acessoriosCor[k.muda[c][l]]; });
  });
  return o;
}

/* ================================================================ montagem */
/* só a camada de manga mais de fora aparece */
function mangas(c) {
  var b = BLUSA[c.blusa], p = PALETO[c.paleto], s = SOBRETUDO[c.sobretudo], m;
  if (s && s.manga) { m = c.sobretudoCor; return {mc: m, manga: 'longa', f: s.folga || 5.5, larga: s.folga ? 5 : 0, gomos: s.gomos, punho: s.semPunho ? 'nada' : c.sobretudo === 'cardiga' ? cla(m, .18) : esc(m, .08)}; }
  if (p && p.manga) { m = c.paletoCor; return {mc: m, manga: 'longa', f: 3.5, xad: p.xadrez ? xadrez : null, punho: p.punho || (p.punhoCor ? p.punhoCor(m) : null)}; }
  if (!b.manga) return {mc: null, manga: null, f: 0};
  m = c.blusaCor;
  return {mc: m, manga: b.manga, daBlusa: true, f: b.folga ? 3.5 : 1.5, punho: b.punho === 2 ? esc(m, .18) : b.punho === 1 ? cla(m, .2) : null, xad: b.estampa || null, listra: b.listras ? cla(m, .75) : null};
}
function temCinto(c, sob, pal) { return ['jardineira', 'macacao', 'saiaEpoca'].indexOf(c.calca) < 0 && !sob && (!pal || c.paleto === 'aberto') && ['camisa', 'gravata', 'camisaEpoca'].indexOf(c.blusa) >= 0; }
/* chapéu esconde o que ficaria acima da aba */
function cortaCabelo(T, x, chapeu, ajuste) {
  if (!x) return '';
  if (chapeu && chapeu !== 'faixa' && CHAPEUS[chapeu].aba) {
    var y = CHAPEUS[chapeu].aba - 4;
    x = '<g ' + T.clip('M0 600V' + (y + 62) + 'H112C112 ' + (y + 24) + ' 126 ' + (y + 6) + ' 152 ' + (y + 5) + 'L165 ' + (y - 3) + 'H235L248 ' + (y + 5) + 'C274 ' + (y + 6) + ' 288 ' + (y + 24) + ' 288 ' + (y + 62) + 'H400V600Z') + '>' + x + '</g>';
  }
  return G('cabelo', x, ajuste);
}

/* só para gente do cenário: chapéu-coco (Salomão) e cadeira de rodas (Analista) */
CHAPEUS.coco = {aba: 70, d: function (T, c) {
  return peca(T, 'M150 72C146 26 168 6 200 6C232 6 254 26 250 72Z', c, {sw: 6}) + P('M150 52Q200 62 250 52L250 70Q200 80 150 70Z', '#5a1426') +
    peca(T, 'M124 70Q128 58 148 66Q200 84 252 66Q272 58 276 70Q266 90 200 90Q134 90 124 70Z', c, {sw: 6}) + S('M164 46q0-22 24-30', 5, '#fff', .35);
}};
ACESSORIO.coco = {id: 'coco', nome: 'Chapéu-coco', lugar: 'cabeca', corPadrao: '#2e2735'};
function miolo(s){return s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}
function cadeirante(conf){
  var full=svg(conf, {sombra: false, semPernas: true}), vb=VIEWBOX.join(' ');
  var L='stroke="#2b0a14" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"', D=92;
  var calca=conf.calcaCor||'#2a2430', tenis=conf.tenisCor||'#5a1f82';
  function roda(x){var r='<ellipse cx="'+x+'" cy="478" rx="40" ry="98" fill="none" stroke="#2b0a14" stroke-width="19"/><ellipse cx="'+x+'" cy="478" rx="40" ry="98" fill="none" stroke="#4a4452" stroke-width="9"/><ellipse cx="'+x+'" cy="478" rx="28" ry="80" fill="none" stroke="#c9ccd4" stroke-width="5"/>';
    for(var k=0;k<6;k++){var a=k*Math.PI/6;r+='<path d="M'+(x+28*Math.cos(a))+' '+(478+80*Math.sin(a))+'L'+(x-28*Math.cos(a))+' '+(478-80*Math.sin(a))+'" stroke="#c9ccd4" stroke-width="3"/>'}
    return r+'<circle cx="'+x+'" cy="478" r="9" fill="#e0568c" '+L+'/>'}
  var tras='<path d="M128 290Q200 274 272 290L268 452H132Z" fill="#5a1f82" '+L+'/><path d="M128 292l-18-8M272 292l18-8" stroke="#2b0a14" stroke-width="14" stroke-linecap="round"/>'+roda(102)+roda(298);
  var frente='<path d="M122 408H278L270 438H130Z" fill="#3a1459" '+L+'/>';
  [-1,1].forEach(function(l){var x=200+l*34;
    frente+='<path d="M'+(x-22)+' 448L'+(x-18)+' 548H'+(x+18)+'L'+(x+22)+' 448Z" fill="'+calca+'" '+L+'/>';
    frente+='<path d="M'+(x-31)+' 390Q'+x+' 376 '+(x+31)+' 390L'+(x+27)+' 448Q'+x+' 468 '+(x-27)+' 448Z" fill="'+calca+'" '+L+'/>';
    frente+='<path d="M'+(x-22)+' 544H'+(x+22)+'Q'+(x+30)+' 566 '+(x+14)+' 570H'+(x-14)+'Q'+(x-30)+' 566 '+(x-22)+' 544Z" fill="'+tenis+'" '+L+'/>';});
  frente+='<path d="M142 572H258" stroke="#2b0a14" stroke-width="12" stroke-linecap="round"/><path d="M142 572H258" stroke="#c9ccd4" stroke-width="5" stroke-linecap="round"/>';
  [-1,1].forEach(function(l){var x=200+l*74;frente+='<circle cx="'+x+'" cy="566" r="14" fill="#4a4452" '+L+'/><circle cx="'+x+'" cy="566" r="4" fill="#c9ccd4"/>';});
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+vb+'">'+tras+frente+'<g transform="translate(0 '+D+')">'+miolo(full)+'</g></svg>';
}

function svg(conf, opcoes) {
  opcoes = opcoes || {};
  var c = migrar(conf) || migrar(PADRAO), T = new Tela(), R = mandibula(ROSTOS[c.rosto], c.genero === 'feminino');
  c.barbaCor = c.barbaCor || c.cabeloCor;
  var g = medidas(c.genero, c.peso, c.musculos);
  if (opcoes.pose === 'diagonal') return diagonal(c, opcoes, T, R, g);
  var sy = g.sy = .88 + .24 * c.altura;                            /* altura: estica o corpo a partir do chão */
  var Y = function (y) { return 579 - (579 - y) * sy; };
  var dy = Y(150) - 150;                                           /* quanto a cabeça sobe ou desce */
  var foco = opcoes.busto ? 'busto' : opcoes.foco || 'corpo';
  var soCima = foco === 'busto' || foco === 'rosto', soBaixo = foco === 'pes';      /* não desenha o que fica fora do recorte */
  var semCabeca = foco === 'pes' || foco === 'pernas';

  var pele = PELES[c.pele], li = mix(pele, '#2b0a14', .6), som = mix(pele, '#4a0f28', .4);
  var luzPele = T.lin(160, 60, 250, 190, [[0, mix(pele, '#ffe3c4', .28)], [.5, pele], [1, mix(pele, som, .35)]]);
  g.pele = pele; g.luzPele = luzPele; g.li = li;
  var acs = c.acessorios;
  var tem = function (id) { return acs[ACESSORIO[id].lugar] === id; };
  var corDe = function (id) { return c.acessoriosCor[id] || ACESSORIO[id].corPadrao; };
  var chapeu = acs.cabeca && CHAPEUS[acs.cabeca] ? acs.cabeca : null;
  var blusa = BLUSA[c.blusa], pal = PALETO[c.paleto], sob = SOBRETUDO[c.sobretudo];
  var sx = n3(R.w / 42), dyTopo = R.m[0][1] - 46;
  var ajuste = 'translate(200 ' + dyTopo + ') scale(' + sx + ' 1) translate(-200 0)';
  var cab = semCabeca ? {} : cabelo(T, c.cabelo, c.cabeloCor, pele);
  var cabX = n3(1.13 * (.98 + .07 * c.peso)), cabY = 1.13;
  function naCabeca(x) { return x ? '<g transform="translate(200 ' + n(Y(150)) + ') scale(' + cabX + ' ' + cabY + ') translate(-200 -150)">' + x + '</g>' : ''; }
  function noCorpo(x) { return '<g transform="translate(0 579) scale(1 ' + n3(sy) + ') translate(0 -579)">' + x + '</g>'; }
  function cabeloG(x) { return cortaCabelo(T, x, chapeu, ajuste); }

  var s = '';
  if (opcoes.sombra !== false && !soCima) s += E(200, 579, n(g.qd + 44), 9, '#1b0a25', 'opacity=".18"');
  if (!semCabeca) s += naCabeca(cabeloG(cab.tras));
  var b = '';                                                       /* corpo (tudo que é esticado) */
  if (!semCabeca && (c.blusa === 'moletom' || (sob && sob.capuz))) {
    var cc = sob && sob.capuz ? c.sobretudoCor : c.blusaCor, w = g.pesc + 22;
    b += G('capuz', peca(T, 'M' + n(200 - w) + ' 172C' + n(200 - w - 4) + ' 132 ' + n(200 + w + 4) + ' 132 ' + n(200 + w) + ' 172Z', esc(cc, .22)));
  }

  /* pernas, calçado, calça */
  if (!soCima && !opcoes.semPernas) {
    var curtaPerna = PERNA_NUA.indexOf(c.calca) >= 0;
    g.nua = curtaPerna;
    if (blusa.corta) b += G('barriga', barriga(T, g));
    if (curtaPerna) b += G('pernas', peca(T, pernaD(g, -2, 552, g.tor - 2), pele, {fundo: luzPele, linha: li}) + espelho(S('M' + n(200 + g.kx - 6) + ' 454q6 4 12 0', 1.4, li, .6)));
    b += G('tenis', calcado(c.tenis, T, g, c.tenisCor, pele, li));
    b += G('calca', CALCA[c.calca](T, g, c.calcaCor));
  }

  /* pescoço e blusa (e jardineira por cima) */
  if (soCima && blusa.corta) b += G('barriga', barriga(T, g));
  var antesDaBlusa = b.length;
  if (!soBaixo) {
    var pw = g.pesc;
    if (c.blusa === 'regata') b += G('peito', peca(T, tronco(g, 0, 300, pw, 8), pele, {fundo: luzPele, linha: li}));
    var pesc = 'M' + n(200 - pw + 1) + ' 120L' + n(200 - pw) + ' 160Q' + n(200 - pw - 3) + ' 170 ' + n(200 - pw - 14) + ' 176Q200 206 ' + n(200 + pw + 14) + ' 176Q' + n(200 + pw + 3) + ' 170 ' + n(200 + pw) + ' 160L' + n(200 + pw - 1) + ' 120Z';
    b += G('pescoco', peca(T, pesc, pele, {fundo: luzPele, linha: li, semLinha: c.blusa === 'regata', dentro: T.mancha(200, 150, pw + 12, 11, som, .9)}));
    antesDaBlusa = b.length;
    var bl = blusaTronco(T, g, blusa.corDoTronco ? blusa.corDoTronco(c.blusaCor) : c.blusaCor, blusa);
    if (c.blusa !== 'regata' && !blusa.corta) bl += dobrasTronco(g, blusa.corDoTronco ? blusa.corDoTronco(c.blusaCor) : c.blusaCor);
    if (blusa.cima) bl += blusa.cima(T, g, c.blusaCor);
    b += G('blusa', bl);
  }
  if (c.calca === 'jardineira' && !soBaixo && !blusa.semPeitilho) b += G('jardineira', peitilho(T, g, c.calcaCor));
  if (c.calca === 'macacao' && !soBaixo) {
    var cs = c.calcaCor, wc = g.wb + 5;
    b += P('M' + n(200 - wc) + ' 296H' + n(200 + wc) + 'L' + n(200 + wc + 1) + ' 311H' + n(200 - wc - 1) + 'Z', esc(cs, .2), 'stroke="' + esc(cs, .65) + '" stroke-width="1.5"') + P('M193 296h14v15h-14Z', 'none', 'stroke="#c9ccd4" stroke-width="2.6"');
  }
  if (!soCima && !soBaixo && temCinto(c, sob, pal)) {
    var cinto = 'M' + n(200 - g.wb - 1) + ' 297H' + n(200 + g.wb + 1) + 'V307H' + n(200 - g.wb - 1) + 'Z';
    b += P(cinto, '#3a2418', 'stroke="#1b0a10" stroke-width="1.4"') + P('M193 296h14v12h-14Z', 'none', 'stroke="#e8c35a" stroke-width="2.6"');
  }
  if (pal && !soBaixo && !pal.porCima) b += G('paleto', pal.corpo(T, g, c.paletoCor));
  if (sob) b += G('sobretudo', sob.corpo(T, g, c.sobretudoCor));

  /* braços: só a camada de manga mais de fora aparece */
  var bracos = '';
  if (!soBaixo) [-1, 1].forEach(function (l) {
    var mg = mangas(c), manga = mg.manga, mc = mg.mc, f = mg.f, xad = mg.xad, punho = mg.punho, gomos = mg.gomos, listra = mg.listra;
    var x = '';
    if (manga !== 'longa') {
      x += braco(T, g, l, pele, 0, null, luzPele);
      x += S('M' + n(200 + l * (g.ex - g.a2 + 3)) + ' 264q' + (l * 5) + ' 1 ' + (l * 8) + ' -3', 1.3, li, .6);
    }
    if (!soCima && !(l === 1 && acs.mao)) x += mao(T, g, l, pele, li);
    if (manga === 'curta') {
      x += braco(T, g, l, mc, 2.5, 'curta');
      if (xad) { var ed = bracoD(g, l, 2.5, 'curta').d; x += '<g ' + T.clip(ed) + '>' + estampado(xad(T, mc), 'M60 150H340V260H60Z') + '</g>' + S(ed, 1.6, esc(mc, .68)); }
      if (c.blusa === 'listrada') { var bd = bracoD(g, l, 2.5, 'curta').d; x += '<g ' + T.clip(bd) + '>' + S('M60 204H340M60 226H340', 8, cla(mc, .75), .92) + '</g>' + S(bd, 1.6, esc(mc, .68)); }
      if (blusa.barraManga) { var q = bracoPts(g, l, 2.5, 'curta'), a = q.fora[q.fora.length - 1], z = q.dentro[0]; x += S('M' + n(a[0] - l) + ' ' + (a[1] - 3) + 'L' + n(z[0] + l) + ' ' + (z[1] - 3), 4.5, blusa.barraManga); }
    } else if (manga === 'longa') {
      x += braco(T, g, l, mc, f, 'longa');
      if (xad) { var xd = bracoD(g, l, f, 'longa').d; x += '<g ' + T.clip(xd) + '><rect x="60" y="150" width="280" height="200" fill="' + xad(T, mc) + '"/></g>' + S(xd, 1.6, esc(mc, .68)); }
      if (gomos || listra) { var ld = '', yd = gomos ? 200 : 182; for (; yd < 322; yd += gomos ? 25 : 22) ld += 'M60 ' + yd + 'Q200 ' + (yd + 8) + ' 340 ' + yd; var xg = bracoD(g, l, f, 'longa').d; x += '<g ' + T.clip(xg) + '>' + (gomos ? S(ld, 2, esc(mc, .68), .8) : S(ld, 8, listra, .92)) + '</g>' + S(xg, 1.6, esc(mc, .68)); }
      x += detalheManga(g, l, mc, f, punho === 'nada' ? null : punho);
      if (!punho) x += E(n(200 + l * (g.wx + g.a3 - 2)), 317, 2, 2, cla(mc, .45));
    }
    bracos += x;
  });
  if (c.blusa === 'regata' && !(pal && !pal.porCima) && !sob) b = b.slice(0, antesDaBlusa) + G('bracos', bracos) + b.slice(antesDaBlusa);   /* regata cobre a raiz do braço */
  else b += G('bracos', bracos);
  if (pal && !soBaixo && pal.porCima && !sob) b += G('paleto', pal.corpo(T, g, c.paletoCor));

  if (acs.pescoco && !soBaixo) b += G(acs.pescoco, PESCOCO[acs.pescoco](T, g, corDe(acs.pescoco)));
  if (acs.peito && !soBaixo) b += G(acs.peito, noPeito(T, g, acs.peito, corDe(acs.peito)));
  if (acs.mao && !soCima && !soBaixo) {
    var mx = n(200 + g.wx), em = n(Math.min(1.2, .55 + g.a3 * .05));
    b += G(acs.mao, redondo(g, mx, 341, '<g transform="translate(' + mx + ' 342)">' + NA_MAO[acs.mao].d(T, corDe(acs.mao)) + '</g><g transform="translate(' + mx + ' 328) scale(' + (-em) + ' ' + em + ')">' + maoFechada(T, luzPele, li) + '</g>'));
  }
  s += noCorpo(b);

  if (!semCabeca) s += naCabeca(cabeca(T, c, R, {pele: pele, li: li, som: som, luzPele: luzPele, tem: tem, corDe: corDe, chapeu: chapeu, ajuste: ajuste, frente: cabeloG((cab.frente || '') + (cab.solto || '')), vidro: acs.olhos}));

  var vb, L;
  if (foco === 'busto') vb = [76, -18 + dy, 248, 283];
  else if (foco === 'rosto') vb = [97, -17 + dy, 206, 206];
  else if (foco === 'tronco') { L = Math.max(236 * sy, 2 * g.wx + 50); vb = [200 - L / 2, Y(262) - L / 2, L, L]; }
  else if (foco === 'pernas') { L = Math.max(304 * sy, 2 * g.wx + 40); vb = [200 - L / 2, 593 - L, L, L]; }
  else if (foco === 'pes') vb = [128, 448, 144, 144];
  else vb = VIEWBOX;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb.map(n).join(' ') + '"><defs>' + T.defs + Object.keys(T.clips).map(function (i) { return '<clipPath id="' + i + '">' + T.clips[i] + '</clipPath>'; }).join('') + '</defs>' + s + '</svg>';
}
var VIEWBOX = [-20, -68, 440, 660];

function labios(maq, mc, pele) {
  var pintada = ['batom', 'completa', 'gloss', 'doisTons', 'carnaval'].indexOf(maq) >= 0, natural = mix(pele, '#b03a4e', .5);
  return {pintada: pintada, cor: maq === 'gloss' ? mix(mix(pele, '#d8566e', .5), cla(mc, .2), .45) : maq === 'sardas' ? mix(natural, mc, .4) : pintada ? mc : natural};
}
function olhosDe(T, R, pele, iris, li, maq, mc) {
  var full = maq === 'completa';
  return olhos(T, R, pele, iris, li, maq === 'sombra' || maq === 'esfumado' || maq === 'carnaval' ? mc : full ? mix(mc, '#5a1f82', .5) : null, maq === 'gatinho' ? mc : maq === 'delineado' || maq === 'esfumado' || maq === 'pedrinhas' || full, {cilios: maq === 'cilios' || maq === 'carnaval', esfumado: maq === 'esfumado'});
}
function pinturas(maq, R, pele, mc) {
  var h = enfeites(maq, R, pele, mc);
  if (maq === 'glitter') {
    var est = '';
    [[-27, 113, 3.2], [-33, 120, 2], [-22, 119, 1.7], [27, 113, 3.2], [33, 120, 2], [22, 119, 1.7], [-31, 92, 1.8], [31, 92, 1.8]].forEach(function (p) {
      var x = 200 + p[0], y = p[1], r = n(p[2] * 1.4);
      est += 'M' + x + ' ' + n(y - r) + 'Q' + x + ' ' + y + ' ' + n(x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + n(y + r) + 'Q' + x + ' ' + y + ' ' + n(x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + n(y - r) + 'Z';
    });
    h += P(est, cla(mc, .35), 'stroke="' + mc + '" stroke-width=".9"');
  }
  if (maq === 'luta') h += espelho(S('M' + (200 + R.w - 19) + ' 113l15-3', 3.4, mc) + S('M' + (200 + R.w - 18) + ' 119.5l14-3', 3.4, '#f5c400'));
  return h;
}
/* sardas, pedrinhas e pintura de carnaval */
function enfeites(maq, R, pele, mc) {
  var s = '', dx = R.olho[0], h = R.olho[2];
  if (maq === 'sardas') {
    var t = '';
    [[-28, 112], [-24, 116], [-20, 111.5], [-17, 116.5], [-13, 112.5], [-26, 120], [-21, 121], [-9, 115], [28, 112], [24, 116], [20, 111.5], [17, 116.5], [13, 112.5], [26, 120], [21, 121], [9, 115], [-3, 109], [3, 111]].forEach(function (q) { t += 'M' + n(200 + q[0] * R.w / 42) + ' ' + q[1] + 'h.1'; });
    s = S(t, 2.5, mix(pele, '#6b2a12', .55), .85);
  }
  if (maq === 'pedrinhas') [-1, 1].forEach(function (l) { [[-.75, 1.75], [-.1, 2.25], [.6, 2.1], [1.2, 1.35]].forEach(function (q, i) { s += E(200 + l * (dx + q[0] * R.olho[1]), OY + h * q[1], i === 1 ? 2.1 : 1.7, i === 1 ? 2.1 : 1.7, i % 2 ? '#fff6e6' : cla(mc, .3), 'stroke="' + esc(mc, .3) + '" stroke-width=".8"'); }); });
  if (maq === 'carnaval') [-1, 1].forEach(function (l) {
    var x = 200 + l * dx, c3 = ['#f5c400', '#1a8d4f', '#2d6cae'];
    s += P('M' + x + ' ' + n(OY + h + 5) + 'l4 6-4 8-4-8Z', '#f5c400', 'stroke="' + mc + '" stroke-width="1.2" stroke-linejoin="round"');
    [[13, 9], [16, 3], [16.5, -4], [13, -10]].forEach(function (q, i) { s += E(x + l * q[0], OY + q[1], 1.9, 1.9, c3[i % 3]); });
  });
  return s;
}

/* tudo que fica na cabeça (desenhado na posição média; quem chama posiciona) */
function cabeca(T, c, R, o) {
  var pele = o.pele, li = o.li, som = o.som, tem = o.tem, corDe = o.corDe;
  var rosto = meia(R.m), h = '';
  h += espelho(E(200 + R.w + 2, 106, 8, 12.5, o.luzPele, 'stroke="' + li + '" stroke-width="1.6"') + S('M' + (200 + R.w + 2) + ' 100q5 2 2 8q-1 3-4 4', 1.3, li, .7));
  h += P(rosto, T.lin(165, 55, 250, 150, [[0, mix(pele, '#ffe3c4', .28)], [.55, pele], [1, mix(pele, som, .4)]]));
  var maq = c.maquiagem, mc = c.maquiagemCor, full = maq === 'completa';
  var lateralR = 'M' + (200 + R.w) + ' 66Q' + (200 + R.w - 2) + ' 130 204 ' + (R.q + 4);
  var dentro = S(lateralR, 22, som, .14) + S(lateralR, 12, som, .18);
  var blushCor = maq === 'blush' || full ? mc : '#ff5a6e', blushOp = maq === 'blush' || full ? .7 : .34;
  dentro += T.mancha(200 - R.w * .62, 118, 10, 7, blushCor, blushOp) + T.mancha(200 + R.w * .62, 118, 10, 7, blushCor, blushOp);
  h += '<g ' + T.clip(rosto) + '>' + dentro + '</g>' + S(rosto, 1.8, li, .85);
  var bb = c.barba === 'nenhum' ? null : barba(T, c.barba, R, c.barbaCor);
  if (bb && bb.baixo) h += G('barba', bb.baixo);
  var bk = labios(maq, mc, pele);
  h += G('boca', boca(R, bk.cor, mix(li, '#2b0a14', .3), bk.pintada, maq));
  if (bb && bb.bigode) h += G('bigode', bb.bigode);        /* o bigode fica por cima do lábio */
  h += G('nariz', nariz(R, pele, li));
  h += G('olhos', olhosDe(T, R, pele, c.olhosCor, li, maq, mc));
  h += G('sobrancelhas', sobrancelhas(R, mix(c.cabeloCor, '#1b0a10', .35)));
  h += pinturas(maq, R, pele, mc);
  if (c.acessorios.nariz) h += noNariz(c.acessorios.nariz, R, corDe(c.acessorios.nariz), 200, 1);
  if (tem('piercing')) h += S('M' + (200 + R.nariz - 1) + ' 119.5a2.6 2.6 0 1 0 3.4 2', 1.7, corDe('piercing'));
  var s = G('rosto', h) + o.frente;

  if (tem('faixa')) {
    s += G('faixa', faixa(T, corDe('faixa')), o.ajuste);
  }
  var br = c.acessorios.orelha;
  if (br && BRINCO[br]) s += G('brinco', espelho(BRINCO[br](T, 200 + R.w + 3, 118, corDe(br))));
  if (br === 'lapis') s += lapis(200 + R.w - 3, 93, corDe(br), 1);
  if (o.vidro) s += G('oculos', oculos(o.vidro, R, corDe(o.vidro)));
  if (o.chapeu && o.chapeu !== 'faixa') s += G('chapeu', '<g transform="translate(0 -5)">' + CHAPEUS[o.chapeu].d(T, corDe(o.chapeu)) + '</g>', o.ajuste);
  if (tem('fones')) {
    var fx = 200 + R.w + 5, fc2 = corDe('fones');
    s += G('fones', S('M' + (400 - fx) + ' 100C' + (400 - fx - 10) + ' 8 ' + (fx + 10) + ' 8 ' + fx + ' 100', 6, esc(fc2, .3)) +
      espelho('<rect x="' + (fx - 4) + '" y="92" width="14" height="28" rx="7" fill="' + fc2 + '" stroke="#1b0a10" stroke-width="1.8"/>'));
  }
  return s;
}

/* ================================================================ vista diagonal (três quartos, para baixo e para a direita)
 * O tronco e a cabeça são os mesmos desenhos da frente, "enrolados" num cilindro: a função dobra() passa cada ponto
 * por uma curva W que leva o meio para a direita, abre o lado de perto (esquerda da tela) e aperta o de longe.
 * Braços, pernas, calçado, nariz, orelha e bonés com aba são desenhados aqui, em peças com junta (ombro, cotovelo, quadril, joelho).
 * Roupa nova feita com as medidas g funciona sozinha; calça nova precisa de uma linha em CALCA_D e calçado novo, de um desenho em sapatoD. */
function mult(a, b) { return [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]; }
var UM = [1, 0, 0, 1, 0, 0];
function matriz(s) {
  var m = UM, re = /(\w+)\(([^)]*)\)/g, q;
  while ((q = re.exec(s))) {
    var v = q[2].trim().split(/[\s,]+/).map(Number), k = UM;
    if (q[1] === 'matrix') k = v;
    else if (q[1] === 'translate') k = [1, 0, 0, 1, v[0], v[1] || 0];
    else if (q[1] === 'scale') k = [v[0], 0, 0, v.length > 1 ? v[1] : v[0], 0, 0];
    else if (q[1] === 'rotate') { var a = v[0] * Math.PI / 180, c = Math.cos(a), s_ = Math.sin(a); k = [c, s_, -s_, c, 0, 0]; if (v.length > 2) k = mult(mult([1, 0, 0, 1, v[1], v[2]], k), [1, 0, 0, 1, -v[1], -v[2]]); }
    m = mult(m, k);
  }
  return m;
}
/* números colados quando dá: "10-3" em vez de "10 -3" */
function nums(l) { var s = ''; for (var i = 0; i < l.length; i++) { var v = String(n(l[i])); if (v === '-0') v = '0'; if (v.charAt(0) === '0' && v.length > 1) v = v.slice(1); else if (v.slice(0, 3) === '-0.') v = '-' + v.slice(2); s += (i && v.charAt(0) !== '-' ? ' ' : '') + v; } return s; }
var QUANTOS = {M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0};
/* reescreve um traçado: aplica a matriz M e depois a curva W */
function caminho(d, M, W) {
  var tk = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)/g) || [], i = 0, cmd = '', x = 0, y = 0, x0 = 0, y0 = 0, lx = 0, ly = 0, s = '', e = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2])) * W.e, vira = M[0] * M[3] - M[1] * M[2] < 0, fino = Math.abs(M[0]) < .95 && M[0] !== 0 && Math.abs(M[1]) < .1 && Math.abs(M[0]) < .7;
  function f(px, py) { var q = W.f(M[0] * px + M[2] * py + M[4], M[1] * px + M[3] * py + M[5]); return W.meio && !fino ? [Math.round(q[0] * 2) / 2, Math.round(q[1] * 2) / 2] : q; }
  while (i < tk.length) {
    if (/[a-zA-Z]/.test(tk[i])) cmd = tk[i++];
    var C = cmd.toUpperCase(), rel = cmd !== C, k = QUANTOS[C], v = [], j;
    for (j = 0; j < k; j++) v.push(+tk[i++]);
    if (C === 'Z') { s += 'Z'; x = x0; y = y0; continue; }
    if (rel) for (j = 0; j < k; j++) { if (C === 'H') v[j] += x; else if (C === 'V') v[j] += y; else if (C === 'A') { if (j > 4) v[j] += j === 5 ? x : y; } else v[j] += j % 2 ? y : x; }
    if (C === 'H') { v = [v[0], y]; C = 'L'; } else if (C === 'V') { v = [x, v[0]]; C = 'L'; }
    var nx = v[v.length - 2], ny = v[v.length - 1];
    if (C === 'M') { s += 'M' + nums(f(nx, ny)); x0 = nx; y0 = ny; cmd = rel ? 'l' : 'L'; }
    else if (C === 'L') {
      var dist = Math.abs(nx - x) + Math.abs(ny - y);
      if (dist < .3) s += 'h.1';
      else if (dist > 22 && !W.reta) s += 'C' + nums(f(x + (nx - x) / 3, y + (ny - y) / 3).concat(f(x + (nx - x) * 2 / 3, y + (ny - y) * 2 / 3), f(nx, ny)));
      else s += 'L' + nums(f(nx, ny));
    } else if (C === 'C') { s += 'C' + nums(f(v[0], v[1]).concat(f(v[2], v[3]), f(nx, ny))); lx = v[2]; ly = v[3]; }
    else if (C === 'S') { s += 'C' + nums(f(2 * x - lx, 2 * y - ly).concat(f(v[0], v[1]), f(nx, ny))); lx = v[0]; ly = v[1]; }
    else if (C === 'Q') { s += 'Q' + nums(f(v[0], v[1]).concat(f(nx, ny))); lx = v[0]; ly = v[1]; }
    else if (C === 'T') { lx = 2 * x - lx; ly = 2 * y - ly; s += 'Q' + nums(f(lx, ly).concat(f(nx, ny))); }
    else if (C === 'A') s += 'A' + n(v[0] * e) + ' ' + n(v[1] * e) + ' 0 ' + v[3] + ' ' + (vira ? 1 - v[4] : v[4]) + ' ' + nums(f(nx, ny));
    x = nx; y = ny;
    if (C !== 'C' && C !== 'S' && C !== 'Q' && C !== 'T') { lx = x; ly = y; }
  }
  return s;
}
/* reescreve um pedaço de SVG inteiro (grupos, traçados, elipses, retângulos e recortes) */
function dobra(T, txt, W, M0) {
  if (!txt) return '';
  var M = M0 || UM, pilha = [];
  return txt.replace(/<(\/?)(\w+)([^<>]*?)(\/?)>/g, function (tudo, fecha, tag, at, so) {
    if (fecha) { var p = pilha.pop(); M = p[0]; return p[1] ? '</' + tag + '>' : ''; }
    var a = {}, re = /([\w:-]+)="([^"]*)"/g, q, k, resto = '';
    while ((q = re.exec(at))) a[q[1]] = q[2];
    var leve = tag === 'path' && /^translate\((-?[\d.]{1,3}) (-?[\d.]{1,3})\)$/.exec(a.transform || ''), m = a.transform && !leve ? mult(M, matriz(a.transform)) : M;
    if (!leve) delete a.transform; delete a['data-peca'];
    if (a['clip-path']) a['clip-path'] = 'url(#' + recorta(T, a['clip-path'].slice(5, -1), W, m) + ')';
    if (tag === 'g') {
      for (k in a) resto += ' ' + k + '="' + a[k] + '"';
      pilha.push([M, !!resto]); M = m;
      return resto ? '<g' + resto + '>' : '';
    }
    if (a['stroke-width']) a['stroke-width'] = n(a['stroke-width'] * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) * W.e);
    if (tag === 'rect') {
      var x = +a.x, y = +a.y, w = +a.width, h = +a.height, r = +(a.rx || 0);
      a.d = r ? 'M' + (x + r) + ' ' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + 'V' + (y + h - r) + 'Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + 'H' + (x + r) + 'Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + 'V' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z' : 'M' + x + ' ' + y + 'H' + (x + w) + 'V' + (y + h) + 'H' + x + 'Z';
      delete a.x; delete a.y; delete a.width; delete a.height; delete a.rx; tag = 'path';
    }
    if (tag === 'path') a.d = caminho(a.d, m, W);
    else {
      var cx = +a.cx, cy = +a.cy, rx = +(a.rx || a.r), ry = +(a.ry || a.r), f = function (u, v) { return W.f(m[0] * u + m[2] * v + m[4], m[1] * u + m[3] * v + m[5]); };
      var e = f(cx - rx, cy), d = f(cx + rx, cy), c = f(cx, cy - ry), b = f(cx, cy + ry), g = Math.atan2(d[1] - e[1], d[0] - e[0]) * 180 / Math.PI;
      if (g > 90) g -= 180; if (g < -90) g += 180;
      a.cx = n((e[0] + d[0] + c[0] + b[0]) / 4); a.cy = n((e[1] + d[1] + c[1] + b[1]) / 4);
      a.rx = n(Math.hypot(d[0] - e[0], d[1] - e[1]) / 2); a.ry = n(Math.hypot(b[0] - c[0], b[1] - c[1]) / 2);
      delete a.r; tag = 'ellipse';
      if (Math.abs(g) > 4 && Math.abs(a.rx / a.ry - 1) > .12) a.transform = 'rotate(' + n(g) + ' ' + a.cx + ' ' + a.cy + ')';
    }
    for (k in a) resto += ' ' + k + '="' + a[k] + '"';
    return '<' + tag + resto + '/>';
  });
}
function recorta(T, id, W, m) {
  var ch = id + '|' + W.id + '|' + m.join(), novo = T.feitos[ch];
  if (!novo) { novo = T.feitos[ch] = T.id(); T.recortes += '<clipPath id="' + novo + '">' + dobra(T, T.clips[id], W, m) + '</clipPath>'; }
  return novo;
}
function suave(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
var PLANO = {id: 'p', e: 1, meio: true, reta: true, f: function (x, y) { return [x, y]; }};

/* curva do tronco */
function curvaCorpo(g) {
  var sy = g.sy, col = g.pesc + 9, om = g.sw + 3, pt = g.peito + 4, cn = g.cin + 4;
  function larg(y) {
    if (y < 190) return col + (om - col) * suave(158, 188, y);
    if (y < 238) return om + (pt - om) * suave(196, 232, y);
    if (y < g.ycin) return pt + (cn - pt) * suave(242, g.ycin - 2, y);
    return lado(g, y) + 5 + Math.max(0, y - 318) * .07;
  }
  return {id: 'tr', e: 1, meio: true, larg: larg, f: function (x, y) {
    var w = larg(y), u = (x - 200) / w, q = u > -1 && u < 1 ? 1 - u * u : 0, X = (u + .36 * q) * w, b, c;
    X *= X < 0 ? .95 : .9;
    if (u > 0) {
      b = (y - 243) / 15; c = (y - g.ycin - 12) / 24;
      X += Math.min(1, u) * ((g.fem ? 5 : 1.5 + 2 * g.m) * Math.exp(-b * b) + Math.max(0, g.p - .4) * 14 * Math.exp(-c * c));
    } else { b = (y - 236) / 24; X *= 1 - .13 * Math.exp(-b * b); c = (y - 326) / 20; X -= Math.min(1, -u) * (2 + 3 * g.p) * Math.exp(-c * c); }
    return [200 + X, 579 - (579 - y - 4 * q * suave(175, 205, y) + X * .05 * suave(160, 190, y)) * sy];
  }};
}
/* curvas da cabeça: c contorno, cabelo e barba; t cabelo de trás; r feições (gira de verdade); n sem curva */
function curvaCabeca(modo, w, ox, oy, ex) {
  return {id: modo, e: 1.13, reta: modo === 'n', meio: modo !== 'r', f: function (x, y) {
    var X = x - 200, u = X / w, a = Math.abs(u);
    if (modo === 'r') { X = w * Math.sin(Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, u))) + .38)) + (a > 1 ? X - (u < 0 ? -w : w) : 0); y += 1.5; }
    else if (modo !== 'n') {
      if (a < 1) X += .33 * w * (1 - u * u) * (1 - suave(138, 168, y)) * (.5 + .5 * suave(44, 84, y));
      if (u < 0) { a = Math.min(1, a); X += 9 * suave(98, 126, y) * (1 - suave(150, 175, y)) * a - 3 * a * a * (1 - suave(100, 118, y)); }
      if (modo === 't') X -= 6 * suave(100, 140, y);
    }
    return [ox + X * ex, oy + (y - 150) * 1.13];
  }};
}

/* grupo com junta: o ponto de giro vira o (0, 0) do grupo, então o CSS só precisa de transform */
function junta(classe, p, s) { return '<g transform="translate(' + n(p[0]) + ' ' + n(p[1]) + ')"><g class="' + classe + '"><g transform="translate(' + n(-p[0]) + ' ' + n(-p[1]) + ')">' + s + '</g></g></g>'; }

/* pedaço de braço ou perna, de A a B, com pontas redondas; reto = ponta de baixo cortada (barra, punho) */
function membro(A, B, r1, r2, bojo, reto, inv) {
  var L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, vx = (B[0] - A[0]) / L, vy = (B[1] - A[1]) / L;
  function p(t, s, r) { return [A[0] + vx * L * t - vy * s * r, A[1] + vy * L * t + vx * s * r]; }
  function l(s) { return [0, .4, .75, 1].map(function (t, i) { return p(t, s, r1 + (r2 - r1) * t + [0, 1, .5, 0][i] * (bojo || 0)); }); }
  var e = l(1), d = l(-1).reverse(), topo = p(-r1 / L, 0, 0), ce = curva(e), fim = reto ? 'L' + n(d[0][0]) + ' ' + n(d[0][1]) : 'A' + n(r2) + ' ' + n(r2) + ' 0 0 0 ' + n(d[0][0]) + ' ' + n(d[0][1]);
  function semM(s) { return s.replace(/^M[^C]*/, ''); }
  return {d: ce + fim + semM(curva(d)) + 'A' + n(r1) + ' ' + n(r1) + ' 0 0 0 ' + n(e[0][0]) + ' ' + n(e[0][1]) + 'Z',
    lados: ce + (reto ? fim : 'M' + n(d[0][0]) + ' ' + n(d[0][1])) + semM(curva(d)),
    volta: ce + fim + semM(curva(d)),
    direita: curva(d),
    ombro: inv ? curva(e.slice(1)) + fim + semM(curva(d)) + 'A' + n(r1) + ' ' + n(r1) + ' 0 0 0 ' + n(topo[0]) + ' ' + n(topo[1]) : 'M' + n(topo[0]) + ' ' + n(topo[1]) + 'A' + n(r1) + ' ' + n(r1) + ' 0 0 0 ' + ce.slice(1) + fim + semM(curva(d.slice(0, 3))),
    p: p};
}
Tela.prototype.recorte = function (d) { var i = this.id(); this.recortes += '<clipPath id="' + i + '"><path d="' + d + '"/></clipPath>'; return 'clip-path="url(#' + i + ')"'; };
/* pinta um membro: cor, sombra por dentro e contorno (o) aberto nas juntas */
function pinta(T, m, linha, cor, o) {
  o = o || {};
  return P(m.d, o.fundo || (o.longe ? cor : T.pano(cor))) + (o.dentro ? '<g ' + T.recorte(m.d) + '>' + o.dentro + '</g>' : '') + S(m.direita, 6, esc(cor, .6), .2, 'transform="translate(-3.5 0)" style="stroke-linecap:butt"') + S(linha, 1.8, o.linha || esc(cor, .68));
}

/* calças na diagonal: f folga, b boca, x enfeite(T, dados da perna, cor) */
function faixaP(m, t0, t1, r, cor, li) { var a = m.p(t0, 1, r), b = m.p(t0, -1, r), c = m.p(t1, -1, r), d = m.p(t1, 1, r); return P('M' + [a, b, c, d].map(function (q) { return nums(q); }).join('L') + 'Z', cor, 'stroke="' + li + '" stroke-width="1.5" stroke-linejoin="round"'); }
function linhaP(m, pts, w, cor, op) { return S('M' + pts.map(function (q) { return nums(m.p(q[0], 1, q[1])); }).join('L'), w, cor, op); }
var CALCA_D = {
  jeans: {f: 1.5, b: 1.5, coxa: function (m, g, c) { return linhaP(m, [[.25, -g.joe * .1], [.8, -g.joe * .1]], n(g.joe * .8), cla(c, .3), .13); }, canela: function (m, g, c) { return linhaP(m, [[.93, g.tor + 1], [.93, -g.tor - 1]], 1.2, cla(c, .45), .9); }},
  social: {f: 2, b: 3, coxa: function (m, g, c) { return linhaP(m, [[.12, -g.joe * .35], [1, -g.joe * .3]], 1.3, cla(c, .35), .75); }, canela: function (m, g, c) { return linhaP(m, [[0, -g.joe * .3], [1, -g.tor * .3]], 1.3, cla(c, .35), .75); }},
  cargo: {f: 4, b: 4, coxa: function (m, g, c) { var r = g.joe + 7, li = esc(c, .65); return P('M' + [m.p(.5, 1, r), m.p(.5, 1, r - g.joe * 1.15), m.p(.86, 1, r - g.joe * 1.1), m.p(.86, 1, r - 1)].map(nums).join('L') + 'Z', esc(c, .08), 'stroke="' + li + '" stroke-width="1.5"') + linhaP(m, [[.6, r], [.6, r - g.joe * 1.13]], 1.4, li); }},
  moletom: {f: 3, b: 1, canela: function (m, g, c) { return faixaP(m, .86, 1, g.tor + 2, esc(c, .2), esc(c, .65)); }},
  jardineira: {f: 3, b: 3.5},
  skinny: {f: .4, b: 0, canela: function (m, g, c) { return linhaP(m, [[.78, 5], [.8, -5]], 1.3, esc(c, .5), .7) + linhaP(m, [[.88, 5], [.9, -5]], 1.3, esc(c, .5), .7); }},
  pantalona: {f: 4, b: 15, canela: function (m, g, c) { return linhaP(m, [[.4, -4], [1, -8]], 1.4, esc(c, .5), .55) + linhaP(m, [[.5, 5], [1, 7]], 1.4, esc(c, .5), .45); }},
  rasgada: {f: 1.5, b: 1.5, rasgo: true, canela: function (m, g, c) { return linhaP(m, [[.93, g.tor + 1], [.93, -g.tor - 1]], 1.2, cla(c, .45), .9); }},
  macacao: {f: 4, b: 4, canela: function (m, g, c) { return faixaP(m, -.06, .3, g.joe * .8, esc(c, .12), esc(c, .65)); }},
  calcaEpoca: {f: 4, b: 6, coxa: function (m, g, c) { return linhaP(m, [[.1, g.joe * .5], [1, g.joe * .5]], .9, cla(c, .35), .55) + linhaP(m, [[.1, -g.joe * .3], [1, -g.joe * .3]], .9, cla(c, .35), .55); }, canela: function (m, g, c) { return linhaP(m, [[0, g.joe * .5], [.85, g.tor * .6]], .9, cla(c, .35), .55) + linhaP(m, [[0, -g.joe * .3], [.85, -g.tor * .3]], .9, cla(c, .35), .55) + faixaP(m, .87, 1, g.tor + 6.5, esc(c, .12), esc(c, .65)); }},
  bermuda: {f: 3, curta: 438}, short: {f: 3, curta: 390}
};
/* saias compridas pedem passo curto */
var PASSO_CURTO = ['saiaLonga', 'saiaFlorida', 'saiaEpoca', 'saiaPregas'];

/* calçado apontando para baixo e para a direita; (0, 0) = chão embaixo do tornozelo */
function sapatoD(T, id, g, c, pele, li, nua) {
  var w = g.tor + 7, l = esc(c, .68), claro = hex2(c)[0] + hex2(c)[1] + hex2(c)[2] > 520, cad = claro ? '#6e4a55' : '#f4f0f5';
  function forma(t, r) { r = r || 0; return 'M' + (-w + 3 + r) + ' ' + t + 'H' + (w - 4 - r) + 'C' + (w - 3) + ' -28 ' + (w + 3) + ' -20 ' + (w + 10) + ' -16C' + (w + 19) + ' -10 ' + (w + 18) + ' -1 ' + (w + 9) + ' 2Q' + (w - 6) + ' 4 2 -1L' + (-w + 4) + ' -7Q' + (-w - 1) + ' -9 ' + (-w) + ' -15C' + (-w) + ' -22 ' + (-w + 3 + r) + ' -26 ' + (-w + 3 + r) + ' ' + t + 'Z'; }
  function sola(cor, h) { return P('M' + (-w - 1) + ' -14L' + (-w + 4) + ' -8L2 -2Q' + (w - 6) + ' 3 ' + (w + 9) + ' 1Q' + (w + 16) + ' -1 ' + (w + 16) + ' -7Q' + (w + 19) + ' ' + (h - 2) + ' ' + (w + 9) + ' ' + (h + 1) + 'Q' + (w - 6) + ' ' + (h + 3) + ' 1 ' + (h - 2) + 'L' + (-w + 2) + ' ' + (h - 8) + 'Q' + (-w - 2) + ' ' + (h - 10) + ' ' + (-w - 1) + ' -14Z', cor, 'stroke="' + l + '" stroke-width="1.5" stroke-linejoin="round"'); }
  function cadarco(t, k, cor) { var d = ''; for (var i = 0; i < k; i++) { var q = k > 1 ? i / (k - 1) : 0; d += 'M' + n(-2 + (w - 1) * q * q) + ' ' + n(t + 7 + (-23 - t) * q) + 'l10 1.5'; } return S(d, 1.8, cor); }
  var bico = 'M' + (w - 4) + ' 2Q' + (w - 2) + ' -12 ' + (w + 10) + ' -15C' + (w + 19) + ' -10 ' + (w + 18) + ' -1 ' + (w + 9) + ' 2Q' + w + ' 4 ' + (w - 4) + ' 2Z';
  var luz = T.lin(170, 520, 250, 592, [[0, cla(c, .18)], [.5, c], [1, esc(c, .14)]]), pe = peca(T, forma(-44, 3), pele, {fundo: pele, linha: li, sw: 5}), dedos = S('M' + (w + 6) + ' -1l3-3M' + (w + 10) + ' -2l3-3', 1.1, li);
  function baixo(y) { return 'M' + (-w + 1) + ' ' + y + 'Q0 ' + (y + 9) + ' ' + (w + 3) + ' ' + (y - 1) + 'C' + (w + 10) + ' -17 ' + (w + 19) + ' -11 ' + (w + 17) + ' -3Q' + (w + 14) + ' 2 ' + (w + 9) + ' 2Q' + (w - 6) + ' 4 2 -1L' + (-w + 4) + ' -7Q' + (-w - 2) + ' -10 ' + (-w + 1) + ' ' + y + 'Z'; }
  switch (id) {
    case 'tenis': return peca(T, forma(-38), c, {fundo: luz, sw: 5}) + P(bico, cla(c, .3), 'stroke="' + l + '" stroke-width="1.2"') + cadarco(-37, 3, cad) + sola('#f1ebe2', 5);
    case 'canoAlto': return peca(T, forma(nua ? -56 : -44), c, {fundo: luz, sw: 5}) + P(bico, '#f1ebe2', 'stroke="' + l + '" stroke-width="1.2"') + cadarco(nua ? -54 : -42, nua ? 6 : 4, cad) + sola('#f1ebe2', 5) + (nua ? S('M' + (-w + 3) + ' -50H' + (w - 4), 2.6, '#f1ebe2') : '');
    case 'corrida': return peca(T, forma(-38), c, {fundo: luz, sw: 5}) + S('M' + (-w + 3) + ' -14Q2 -26 ' + (w + 2) + ' -5', 3.4, cla(c, .7)) + cadarco(-37, 3, cad) + sola('#f5c400', 6) + S('M' + (-w + 2) + ' -4L2 2Q' + (w - 4) + ' 7 ' + (w + 12) + ' 5', 2.6, '#f1ebe2');
    case 'bota': return peca(T, forma(nua ? -60 : -48), c, {fundo: luz, sw: 6}) + S('M' + (w - 6) + ' 1Q' + (w - 6) + ' -14 ' + (w + 8) + ' -17', 1.5, l) + cadarco(nua ? -54 : -46, nua ? 6 : 5, '#f5c400') + (nua ? P('M' + (-w + 2) + ' -61H' + (w - 3) + 'V-54H' + (-w + 2) + 'Z', esc(c, .3)) : '') + sola('#2a1c18', 6);
    case 'coturno': return peca(T, forma(nua ? -78 : -48), c, {fundo: luz, sw: 6}) + S('M' + (w - 6) + ' 1Q' + (w - 6) + ' -14 ' + (w + 8) + ' -17', 1.5, l) + cadarco(nua ? -76 : -46, nua ? 9 : 5, '#c9ccd4') + sola('#17101c', 7) + S('M' + (-w + 1) + ' -11L2 -2Q' + (w - 6) + ' 3 ' + (w + 12) + ' 0', 1.4, '#f5c400');
    case 'galocha': return peca(T, forma(nua ? -90 : -48), c, {fundo: luz, sw: 7}) + (nua ? P('M' + (-w + 1) + ' -92H' + (w - 2) + 'V-83H' + (-w + 1) + 'Z', cla(c, .3), 'stroke="' + l + '" stroke-width="1.4"') : '') + S('M' + (-w + 9) + ' ' + (nua ? -76 : -44) + 'V-24', 3.6, '#fff', .45) + sola(esc(c, .35), 5);
    case 'social': return peca(T, forma(-34), c, {fundo: luz, sw: 5}) + S('M' + (w - 8) + ' 0Q' + (w - 8) + ' -13 ' + (w + 5) + ' -17', 1.4, cla(c, .35)) + E(w + 10, -9, 4, 2, '#fff', 'opacity=".45"') + sola(esc(c, .5), 3);
    case 'sapatilha': return pe + peca(T, baixo(-17), c, {fundo: luz, sw: 5}) + S('M' + (w + 3) + ' -10l7 3M' + (w + 9) + ' -12l-5 6', 1.7, cla(c, .4));
    case 'mocassim': return pe + peca(T, baixo(-24), c, {fundo: luz, sw: 5}) + P('M' + (w - 5) + ' -16L' + (w + 6) + ' -19L' + (w + 9) + ' -13L' + (w - 2) + ' -9Z', cla(c, .25), 'stroke="' + l + '" stroke-width="1.2"') + sola(esc(c, .5), 3);
    case 'alpargata': return pe + peca(T, baixo(-25), c, {fundo: luz, sw: 5}) + sola('#d8b777', 5) + S('M' + (-w + 4) + ' -8l3 4M' + (-w + 11) + ' -5l3 4M4 -1l3 4M12 1l3 4M' + (w + 2) + ' 2l3 3', 1.1, '#8a6a3a');
    case 'sandalia': return pe + dedos + S('M' + (-w + 6) + ' -36Q0 -30 ' + (w - 7) + ' -36M0 -3Q' + (w - 6) + ' -14 ' + (w + 9) + ' -16M' + (w - 8) + ' -34Q' + (w - 4) + ' -20 ' + (w + 2) + ' -11', 4, c) + E(-3, -32, 2, 2, '#e8c35a') + sola(esc(c, .3), 4);
    default: return pe + dedos + S('M1 -4Q' + (w - 6) + ' -18 ' + (w + 9) + ' -7M' + (w + 3) + ' -19Q' + (w + 8) + ' -14 ' + (w + 9) + ' -7', 3.4, c) + sola(c, 4);
  }
}

/* chapéus com aba para a frente têm desenho próprio na diagonal */
var ABA_D = 'M172 74Q206 57 241 64Q263 72 267 84Q262 93 246 87Q212 75 180 86Q168 83 172 74Z';
var COPA_D = 'M152 82C145 44 166 25 198 25C230 25 250 40 247 68Q214 58 180 74Q166 82 152 82Z';
var CHAPEU_D = {
  bone: function (T, c) { return peca(T, COPA_D, c) + S('M203 26Q222 40 227 63M203 26Q186 44 184 73M203 26Q166 34 157 78', 1.2, esc(c, .5), .8) + peca(T, ABA_D, esc(c, .14), {sw: 5}) + E(203, 26, 5, 3, esc(c, .2)); },
  viseira: function (T, c) { return peca(T, 'M152 82Q150 70 153 62Q168 62 184 54Q214 44 244 52L247 68Q214 58 180 74Q166 82 152 82Z', cla(c, .12), {sw: 5}) + peca(T, ABA_D, esc(c, .16), {sw: 5}); },
  capacete: function (T, c) {
    return peca(T, 'M150 80C144 38 166 21 198 21C232 21 252 38 249 68Q214 58 180 74Q166 82 150 80Z', c) + peca(T, 'M190 22Q199 18 209 22Q230 38 236 63L212 65Q208 38 190 22Z', cla(c, .12), {sw: 4}) +
      peca(T, 'M144 82Q170 84 186 72Q216 55 246 63Q268 72 271 84Q266 93 250 87Q218 76 192 87Q166 97 146 92Q136 87 144 82Z', c, {sw: 5}) + S('M160 58q1-18 16-26', 4, '#fff', .55);
  },
  boinaEpoca: function (T, c) {
    return peca(T, 'M146 82C134 44 162 27 200 27C238 27 264 42 250 66Q216 56 182 73Q164 84 146 82Z', c) + S('M203 29Q184 44 180 72M203 29Q222 42 232 60M203 29Q164 36 152 74', 1.2, esc(c, .5), .8) + E(203, 29, 4.5, 3, esc(c, .2), 'stroke="' + esc(c, .65) + '" stroke-width="1"') +
      peca(T, 'M176 75Q208 57 240 63Q258 69 262 79Q258 87 244 82Q212 73 184 84Q172 82 176 75Z', esc(c, .14), {sw: 5});
  }
};
var ESPELHADOS = ['bandana', 'faixa'];                           /* nó atrás, do lado de perto */

/* cabeça na diagonal: devolve {tras, frente} já nas coordenadas finais */
function cabecaD(T, c, R, o, cab, ox, oy, ex) {
  var W = {}, w = R.w, k42 = w / 42, pele = o.pele, li = o.li, som = o.som, acs = c.acessorios, corDe = o.corDe, chapeu = o.chapeu;
  ['c', 't', 'r', 'n'].forEach(function (m) { W[m] = curvaCabeca(m, w, ox, oy, ex); });
  function H(s, m) { return dobra(T, s, W[m]); }
  function aj(s) { return s ? '<g transform="' + o.ajuste + '">' + s + '</g>' : ''; }
  function cabelos(s) { return cortaCabelo(T, s, chapeu, o.ajuste); }
  function vira(s) { return '<g transform="matrix(-1 0 0 1 400 0)">' + s + '</g>'; }
  var ox0 = n(200 - w * .7), rosto = meia(R.m), h = '';
  /* nuca, rosto, sombra */
  h += H(aj(P('M218 46L200 45.6C166 43 150 62 150.5 90C151 112 160 124 174 132L200 126Z', o.luzPele, 'stroke="' + li + '" stroke-width="1.8" stroke-linejoin="round"')), 'n');
  h += H(P(rosto, T.lin(165, 55, 250, 150, [[0, mix(pele, '#ffe3c4', .28)], [.55, pele], [1, mix(pele, som, .4)]])), 'c');
  var maq = c.maquiagem, mc = c.maquiagemCor, full = maq === 'completa', lat = 'M' + (200 + w) + ' 66Q' + (200 + w - 2) + ' 130 204 ' + (R.q + 4);
  var bc = maq === 'blush' || full ? mc : '#ff5a6e', bo = maq === 'blush' || full ? .7 : .34, rec = T.clip(rosto);
  h += H('<g ' + rec + '>' + S(lat, 18, som, .16) + '</g>', 'c');
  h += '<g clip-path="url(#' + recorta(T, rec.slice(15, -2), W.c, UM) + ')">' + H(T.mancha(200 - w * .62, 118, 10, 7, bc, bo) + T.mancha(200 + w * .55, 118, 10, 7, bc, bo), 'r') + '</g>';
  var pd = R.m.map(function (q) { return [200 + q[0], q[1]]; }), pe = R.m.slice(1, -1).reverse().filter(function (q) { return q[1] > 106; }).map(function (q) { return [200 - q[0], q[1]]; });
  h += H(S(curva(pd.concat(pe)), 1.8, li, .85), 'c');
  /* barba e boca */
  var bb = c.barba === 'nenhum' ? null : barba(T, c.barba, R, c.barbaCor);
  if (bb && bb.baixo) h += H(bb.baixo, 'c');
  var bk = labios(maq, mc, pele), escuro = mix(li, '#2b0a14', .3);
  h += H(boca(R, bk.cor, escuro, bk.pintada, maq), 'r');
  h += H('<g class="bd-boca" opacity="0">' + P('M' + (200 - R.boca * .85) + ' 131Q200 128 ' + (200 + R.boca * .85) + ' 131Q' + (200 + R.boca * .8) + ' 145 200 145.5Q' + (200 - R.boca * .8) + ' 145 ' + (200 - R.boca * .85) + ' 131Z', '#4a0f1c', 'stroke="' + bk.cor + '" stroke-width="2.4" stroke-linejoin="round"') + P('M' + (200 - R.boca * .6) + ' 132H' + (200 + R.boca * .6) + 'V135Q200 137 ' + (200 - R.boca * .6) + ' 135Z', '#fff') + E(200, 142, R.boca * .45, 2.4, '#d8566e') + '</g>', 'r');
  if (bb && bb.bigode) h += H(bb.bigode, 'r');
  /* olhos, sobrancelhas e pintura */
  h += H(olhosDe(T, R, pele, c.olhosCor, li, maq, mc) + '<g class="bd-pisca" opacity="0">' + [-1, 1].map(function (l) { var x = 200 + l * R.olho[0], a = R.olho[1], b = R.olho[2]; return E(x, OY - .5, a + .8, b * 1.12, mix(pele, som, .12)) + S('M' + n(x - a) + ' ' + (OY + 1) + 'Q' + x + ' ' + n(OY + b * 1.2) + ' ' + n(x + a) + ' ' + (OY + 1), 2.2, '#1b0610'); }).join('') + '</g>' + sobrancelhas(R, mix(c.cabeloCor, '#1b0a10', .35)) + pinturas(maq, R, pele, mc), 'r');
  /* nariz de três quartos */
  var nx = 200 + w * .37, v = R.nariz;
  h += H(S('M' + n(nx - 3) + ' 101Q' + n(nx + 1) + ' 109 ' + n(nx + v * .62) + ' 115.5', 1.4, li, .5) + S('M' + n(nx + v * .62) + ' 115.5Q' + n(nx + v * 1.05) + ' 119.5 ' + n(nx + v * .5) + ' 122.5Q' + n(nx) + ' 125 ' + n(nx - v * .35) + ' 123Q' + n(nx - v * .85) + ' 122 ' + n(nx - v * .6) + ' 118', 1.8, li) + E(nx + v * .1, 115.5, 2, 3.2, '#fff', 'opacity=".25"'), 'n');
  if (acs.nariz === 'piercing') h += H(S('M' + n(nx - v * .55) + ' 119.5a2.6 2.6 0 1 0 3.4 2', 1.7, corDe('piercing')), 'n');
  else if (acs.nariz === 'pontinho') h += H(E(nx - v * .45, 120, 1.9, 1.9, corDe('pontinho'), 'stroke="#fff6e6" stroke-width=".7"'), 'n');
  else if (acs.nariz) h += H(noNariz(acs.nariz, R, corDe(acs.nariz), n(nx + 1), 1), 'n');
  /* cabelo: calota, lado de perto, orelha e mechas soltas */
  var orelha = E(ox0, 106.5, 8.2, 12.8, o.luzPele, 'stroke="' + li + '" stroke-width="1.6"') + S('M' + n(ox0 - 4.5) + ' 100q5.5 -4 7.5 2q1 5-3 7.5q.5 3.5-3 3.5', 1.3, li, .75);
  var perto = H(cabelos(ladoD(T, cab, pele)), 'n'), calota = H(cabelos(cab.frente), 'c');
  h += (cab.lado === 'rente' ? perto + calota : calota + perto) + H(orelha, 'n');
  if (cab.solto) h += H(cabelos(cab.solto), 'c');
  /* acessórios */
  if (acs.orelha && BRINCO[acs.orelha]) h += H(acs.orelha === 'lapis' ? lapis(n(+ox0 + 2), 92, corDe('lapis'), -1) : BRINCO[acs.orelha](T, n(ox0 - 1), 119, corDe(acs.orelha)), 'n');
  if (acs.cabeca === 'faixa') h += H(vira(aj(faixa(T, corDe('faixa')))), 'c');
  if (acs.olhos) {
    var id = acs.olhos, a0 = W.r.f(200 - R.olho[0] - (id === 'protecao' ? 16 : 13.5), OY - (id === 'leitura' ? -2 : 4)), a1 = W.n.f(ox0 + 5, OY - 4);
    h += S('M' + nums(a0) + 'L' + nums(a1), id === 'protecao' ? 5 : 2.8, id === 'aviador' ? corDe(id) : esc(corDe(id), .35)) + H(oculos(id, R, corDe(id), true), 'r');
  }
  if (chapeu && chapeu !== 'faixa') {
    var proprio = CHAPEU_D[chapeu], d = (proprio || CHAPEUS[chapeu].d)(T, corDe(chapeu));
    if (ESPELHADOS.indexOf(chapeu) >= 0) d = vira(d);
    h += H(aj('<g transform="translate(0 -5)">' + d + '</g>'), proprio ? 'n' : 'c');
  }
  if (acs.orelha === 'fones') {
    var f = corDe('fones');
    h += H(aj(S('M169 98C151 54 174 33 204 33C230 34 241 48 243.5 74', 6, esc(f, .3))) + E(ox0 - 1, 106, 10.5, 16, f, 'stroke="#1b0a10" stroke-width="1.8"') + E(ox0 - 2, 105, 5.5, 10, cla(f, .22)), 'n');
  }
  var tras = cab.tras ? H(c.cabelo === 'rabo' ? '<g transform="translate(-10 0)">' + vira(cabelos(cab.tras)) + '</g>' : cabelos(cab.tras), 't') : '';
  return {tras: tras, frente: h};
}
/* cabelo do lado de perto: cobre a nuca e desce na frente da orelha */
function ladoD(T, cab, pele) {
  var linha = 'stroke="' + cab.li + '" stroke-width="1.6"', nuca = 'M157 62C148 72 148 92 150 106C152 118 159 126 168 131Q176 133 177 126', cost = 'M176 108L178.5 109Q181.5 98 178 86', d = 'M176 60C158 58 148 74 149 100C151 117 158 126 168 131Q176 133 177 126C171 119 168 113 168 104L178.5 109Q181.5 98 178 84Q178 70 184 60Z', s;
  if (!cab.lado) return '';
  if (cab.lado === 'nuvem') return nuvem(T, [[165, 66, 11], [157, 78, 11], [172, 80, 8], [154, 93, 11], [174, 92, 6.5], [156, 108, 10], [163, 120, 9], [175, 101, 5]], cab.cor, cab.li, 3);
  if (cab.lado === 'rente') {
    var r = semente(5), t = '';
    d = 'M243.5 98C243 88 240 80 236 74C226 67 214 65 203 66C190 67 182 73 178 84Q181.5 98 178.5 109L168 104C168 113 171 119 176 125L170 131.5C158 126 151 117 150 100C147 64 168 45 203 45C234 45 249 62 243.5 98Z';
    for (var i = 0; i < 170; i++) t += 'M' + Math.round(148 + r() * 98) + ' ' + Math.round(46 + r() * 84) + 'h.1';
    return P(d, cab.cor, 'opacity=".5"') + '<g ' + T.clip(d) + '>' + S(t, 1.5, cab.cor, .85) + '</g>';
  }
  if (cab.lado === 'atras') return P('M204 44C160 43 146 72 149 104C151 119 160 128 171 132L176 124L170 110L171 84Z', cab.F);
  s = P(d, cab.F) + S(nuca + cost, 1.6, cab.li);
  if (cab.lado === 'nago') s += S('M178 76Q162 82 151 92M180 90Q164 94 152 104M167 104Q160 108 154 114', 2.4, mix(pele, cab.cor, .35), .9);
  else s += S('M171 68Q158 78 156 98M176 74Q165 80 162 92', 1.6, cla(cab.cor, .3), .5);
  return s;
}

function diagonal(c, opcoes, T, R, g) {
  T.diag = true; T.recortes = ''; T.feitos = {}; T.p = 'd' + cont.toString(36) + Math.floor(Math.random() * 46656).toString(36) + '-';
  c.barbaCor = c.barbaCor || c.cabeloCor;
  var sy = g.sy = .88 + .24 * c.altura, Y = function (y) { return 579 - (579 - y) * sy; };
  var pele = PELES[c.pele], li = mix(pele, '#2b0a14', .6), som = mix(pele, '#4a0f28', .4), peleL = mix(pele, som, .28);
  var luzPele = T.lin(150, 60, 262, 190, [[0, mix(pele, '#ffe3c4', .28)], [.5, pele], [1, mix(pele, som, .35)]]);
  g.pele = pele; g.luzPele = luzPele; g.li = li; g.nua = PERNA_NUA.indexOf(c.calca) >= 0;
  var acs = c.acessorios, corDe = function (id) { return c.acessoriosCor[id] || ACESSORIO[id].corPadrao; };
  var blusa = BLUSA[c.blusa], pal = PALETO[c.paleto], sob = SOBRETUDO[c.sobretudo], mg = mangas(c), W = curvaCorpo(g);
  function B(s) { return dobra(T, s, W); }

  /* ---- pernas */
  var cp = CALCA_D[c.calca], saiaC = !cp, corP = c.calcaCor;
  function perna(l) {
    var longe = l > 0, cor = longe ? esc(corP, .16) : corP, pl = longe ? peleL : pele, chao = longe ? 570 : 581;
    var rt = g.qd * .5 + (saiaC ? 0 : cp.f * .6), lateral_ = W.f(200 + l * (g.qd + (saiaC ? 0 : cp.f)), 330), A = [lateral_[0] - l * (rt + .6), Y(longe ? 318 : 322)], C = [longe ? 200 + g.ax * .8 + 6 : 200 - g.ax * .78 + 1, chao - 38];
    var K = [A[0] + (C[0] - A[0]) * .56 + 3, A[1] + (C[1] - A[1]) * .56], s, sh, m, f, o = {longe: longe};
    sh = dobra(T, sapatoD(T, c.tenis, g, longe ? esc(c.tenisCor, .1) : c.tenisCor, pl, li, g.nua), PLANO, [1, 0, 0, 1, C[0], chao]);
    if (saiaC || cp.curta) {
      var ps = {fundo: longe ? pl : null, linha: li, longe: longe};
      m = membro(A, K, rt - 3, g.joe - 1, 0); s = pinta(T, m, m.volta, pl, ps);
      m = membro(K, [C[0], C[1] + 4], g.joe - 1.2, g.tor - 2, 1.5 + 1.5 * g.m);
      sh = pinta(T, m, m.lados, pl, ps) + S('M' + nums([K[0] - 4, K[1] + 1]) + 'q5 4 10 0', 1.4, li, .6) + sh;
      s += junta(longe ? 'bd-canela-t' : 'bd-canela-f', K, sh);
      if (cp) { var t = (Y(cp.curta) - A[1]) / (K[1] - A[1]); m = membro(A, [A[0] + (K[0] - A[0]) * t, Y(cp.curta)], rt + 1, rt + (g.joe - rt) * t + 5, 0, true); s += pinta(T, m, m.lados, cor, o) + linhaP(m, [[.92, rt + (g.joe - rt) * t + 5], [.92, -(rt + (g.joe - rt) * t + 5)]], 1.3, esc(cor, .55), .8); }
    } else {
      f = cp.f;
      m = membro(A, K, rt, g.joe + f, 0); s = pinta(T, m, m.volta, cor, o) + (cp.coxa ? cp.coxa(m, g, cor) : '');
      if (cp.rasgo) s += rasgo(m, .62, g.joe * .5, pl, cor);
      m = membro(K, [C[0] + (cp.b > 9 ? 2 : 0), chao - 27], g.joe + f - .5, g.tor + cp.b + 1, 0, true);
      s += junta(longe ? 'bd-canela-t' : 'bd-canela-f', K, sh + pinta(T, m, m.lados, cor, o) + S('M' + nums([K[0] - g.joe * .3, K[1] + 2]) + 'q' + n(g.joe * .4) + ' 4 ' + n(g.joe * .9) + ' 0', 1.4, esc(cor, .55), .6) + (cp.canela ? cp.canela(m, g, cor) : '') + (cp.rasgo ? rasgo(m, -.02, g.joe * .72, pl, cor) + rasgo(m, .14, g.joe * .55, pl, cor) : ''));
    }
    return junta((longe ? 'bd-perna-t' : 'bd-perna-f') + (PASSO_CURTO.indexOf(c.calca) >= 0 ? ' curto' : ''), A, s);
  }
  function rasgo(m, t, r, pl, cor) { var a = m.p(t, 1, r), b = m.p(t, -1, r), e = m.p(t + .07, -1, r * .8), d = m.p(t + .07, 1, r * .85); return P('M' + nums(a) + 'Q' + nums(m.p(t - .03, 0, 0).concat(b)) + 'L' + nums(e) + 'Q' + nums(m.p(t + .1, 0, 0).concat(d)) + 'Z', pl, 'stroke="' + cla(cor, .6) + '" stroke-width="1.8" stroke-linejoin="round"'); }

  /* ---- braços */
  var juntas = [];
  function bracoG(l) {
    var longe = l > 0, A = W.f(200 + l * g.sx, longe ? 195 : 194), a1 = g.a1, a2 = g.a2, a3 = g.a3, BB, C, pl = longe ? peleL : pele;
    if (longe) {
      A[0] -= 6; BB = [Math.max(A[0] + 5, W.f(200 + W.larg(262) - 5, 262)[0] - 1), A[1] + 69 * sy];
      C = [Math.max(BB[0] + 5, W.f(200 + g.qd, 318)[0] + a3 + (sob ? 7 : pal ? 4 : 0)), BB[1] + 64 * sy];
    } else { BB = [A[0] - 5, A[1] + 69 * sy]; C = [BB[0] + 9, BB[1] + 64 * sy]; }
    juntas[longe ? 1 : 0] = [A, BB, C];
    var s = '', an = '', m, mc = mg.mc && longe ? esc(mg.mc, .16) : mg.mc, f = mg.f, o = {longe: longe}, op = {longe: longe, linha: li, fundo: longe ? pl : null};
    var em = n(Math.min(1.2, .55 + a3 * .05)), item = !longe && acs.mao, aberta = dobra(T, mao(T, g, -1, pl, li), PLANO, [1, 0, 0, 1, C[0] - 200 + g.wx, C[1] - 328]);
    var fechada = dobra(T, maoFechada(T, pl, li), PLANO, [em, 0, 0, em, C[0], C[1]]);
    if (longe) an = '<g class="bd-aberta">' + aberta + '</g><g class="bd-fechada" opacity="0">' + fechada + '</g>';
    else if (!item) an = aberta;
    if (mg.manga === 'longa') {
      m = membro(A, BB, a1 + f, a2 + f, 2.5 * g.m, false, longe); o.dentro = tecido(m, 0); s = pinta(T, m, m.ombro, mc, o);
      m = membro(BB, [C[0], C[1] + 1], a2 + f - .4, a3 + f + (mg.larga || 0), 1.2 * g.m, true); o.dentro = tecido(m, 1); an += pinta(T, m, m.lados, mc, o);
      an += S('M' + nums([BB[0] - a2 * .2, BB[1] + 1]) + 'q' + n(a2 * .6) + ' 1 ' + n(a2 + f - 2) + ' -4', 1.4, esc(mc, .55), .6);
      if (mg.punho && mg.punho !== 'nada') an += faixaP(m, .85, 1.03, a3 + f + 1, longe ? esc(mg.punho, .16) : mg.punho, esc(mg.punho, .6));
      else if (!mg.punho) an += E(m.p(.86, 1, a3 - 1)[0], m.p(.86, 1, a3 - 1)[1], 2, 2, cla(mc, .45));
    } else {
      m = membro(A, BB, a1, a2, 2.8 * g.m, false, longe); s = pinta(T, m, m.ombro, pl, op);
      m = membro(BB, C, a2 - .4, a3, 1.6 * g.m, true); an += pinta(T, m, m.lados.replace(/L[^C]*C/, function (q) { return q.replace('L', 'M'); }), pl, op) + S('M' + nums([BB[0], BB[1] + 1]) + 'q5 1 ' + n(a2 - 2) + ' -4', 1.3, li, .6);
      if (mg.manga === 'curta') {
        var t = .6; m = membro(A, [A[0] + (BB[0] - A[0]) * t, A[1] + (BB[1] - A[1]) * t], a1 + 2.5, a1 + (a2 - a1) * t + 4.5 + 2 * g.m, 1.5 * g.m, true, longe);
        o.dentro = tecido(m, 0); s += pinta(T, m, m.ombro, mc, o);
        if (blusa.barraManga && mg.daBlusa) s += linhaP(m, [[.93, a2 + 5], [.93, -a2 - 5]], 4.5, blusa.barraManga);
      }
    }
    if (item) an += dobra(T, NA_MAO[item].d(T, corDe(item)), PLANO, [NA_MAO[item].l || 1, 0, 0, 1, C[0], C[1] + 13]) + fechada;
    function tecido(m, baixo) {
      if (mg.xad) return P(m.d, mg.xad(T, mc));
      if (!mg.gomos && !mg.listra) return '';
      var d = '', p = (mg.gomos ? 25 : 22) * sy, y0 = Y(mg.gomos ? 200 : 193), y;
      for (y = y0; y < C[1]; y += p) if (y > m.p(0, 0, 0)[1] - 20 && y < m.p(1, 0, 0)[1] + 8) d += 'M' + nums([BB[0] - 30, y - 3]) + 'q30 8 60 0';
      return mg.gomos ? S(d, 2, esc(mc, .68), .8) : S(d, 8 * sy, longe ? esc(mg.listra, .16) : mg.listra, .92);
    }
    return junta(longe ? 'bd-braco-t' : 'bd-braco-f', A, s + junta(longe ? 'bd-ante-t' : 'bd-ante-f', BB, an));
  }

  /* ---- tronco */
  var b = '', cb = c.blusaCor, ct = blusa.corDoTronco ? blusa.corDoTronco(cb) : cb, pw = g.pesc;
  if (c.blusa === 'moletom' || (sob && sob.capuz)) {
    var cc = sob && sob.capuz ? c.sobretudoCor : cb, w = pw + 22;
    b += '<g transform="translate(-9 0)">' + peca(T, 'M' + n(200 - w) + ' 176C' + n(200 - w - 4) + ' 134 ' + n(200 + w - 2) + ' 136 ' + n(200 + w - 4) + ' 172Z', esc(cc, .22)) + '</g>';
  }
  if (blusa.corta) b += barriga(T, g);
  var bacia = '', porDentro = blusa.barra <= 302;                    /* camisa por dentro da calça: o cós fica por cima */
  if (!saiaC) {
    var q = g.qd + cp.f, wb = g.wb - (blusa.corta || porDentro ? 0 : 4);
    bacia += P('M' + n(200 - wb) + ' 296H' + n(200 + wb) + 'C' + n(200 + wb + 2) + ' 308 ' + n(200 + q - 3) + ' 312 ' + n(200 + q) + ' 322V332C' + n(200 + q * .8) + ' 338 ' + n(200 + q * .4) + ' 344 200 360C' + n(200 - q * .4) + ' 344 ' + n(200 - q * .8) + ' 338 ' + n(200 - q) + ' 332V322C' + n(200 - q) + ' 312 ' + n(200 - wb - 2) + ' 306 ' + n(200 - wb) + ' 296Z', T.pano(corP)) + P('M202 312H' + n(200 + wb + 2) + 'Q' + n(200 + q) + ' 314 ' + n(200 + q) + ' 322V332C' + n(200 + q * .8) + ' 338 ' + n(200 + q * .4) + ' 344 200 360Z', esc(corP, .16)) +
      S('M' + n(200 + wb) + ' 296C' + n(200 + wb + 2) + ' 306 ' + n(200 + q) + ' 312 ' + n(200 + q) + ' 322V332M' + n(200 - wb) + ' 296C' + n(200 - wb - 2) + ' 306 ' + n(200 - q) + ' 312 ' + n(200 - q) + ' 322V332', 1.8, esc(corP, .68)) +
      S('M200 308Q203 330 201 356', 1.6, esc(corP, .6)) + S('M' + n(200 - g.wb + 3) + ' 310Q' + n(200 - g.wb + 9) + ' 331 ' + n(200 - g.wb * .3) + ' 329M' + n(200 + g.wb - 4) + ' 310Q' + n(200 + g.wb - 9) + ' 330 ' + n(200 + g.wb * .4) + ' 329', 1.2, /jeans|rasgada|short|skinny/.test(c.calca) ? cla(corP, .45) : esc(corP, .5), .85);
    if (c.calca === 'moletom') bacia += P('M' + (200 - g.wb - 2) + ' 296H' + (200 + g.wb + 2) + 'V309H' + (200 - g.wb - 2) + 'Z', esc(corP, .2), 'stroke="' + esc(corP, .65) + '" stroke-width="1.5"') + S('M196 308q-3 10-6 18M204 308q2 10 3 20', 1.8, '#f4f0f5');
    else bacia += cos(g, corP);
  }
  if (!porDentro) b += bacia;
  if (c.blusa === 'regata') b += peca(T, tronco(g, 0, 300, pw, 8), pele, {fundo: luzPele, linha: li});
  b += peca(T, 'M' + n(200 - pw + 1) + ' 120L' + n(200 - pw) + ' 160Q' + n(200 - pw - 3) + ' 170 ' + n(200 - pw - 14) + ' 176Q200 206 ' + n(200 + pw + 14) + ' 176Q' + n(200 + pw + 3) + ' 170 ' + n(200 + pw) + ' 160L' + n(200 + pw - 1) + ' 120Z', pele, {fundo: luzPele, linha: li, semLinha: c.blusa === 'regata', dentro: T.mancha(200, 150, pw + 12, 11, som, .9)});
  var gb = g;
  if (porDentro) { gb = Object.create(g); gb.qd = g.wb - 2; }        /* some dentro do cós, sem sobrar no quadril */
  b += blusaTronco(T, gb, ct, blusa) + (c.blusa !== 'regata' && !blusa.corta ? dobrasTronco(g, ct) : '') + (blusa.cima ? blusa.cima(T, g, cb) : '');
  var antesSaia = '';
  if (porDentro) { if (saiaC) { antesSaia = B(b); b = ''; } else b += bacia; }
  if (c.calca === 'jardineira' && !blusa.semPeitilho) b += peitilho(T, g, corP);
  if (c.calca === 'macacao') { var wc = g.wb + 5; b += P('M' + n(200 - wc) + ' 296H' + n(200 + wc) + 'L' + n(200 + wc + 1) + ' 311H' + n(200 - wc - 1) + 'Z', esc(corP, .2), 'stroke="' + esc(corP, .65) + '" stroke-width="1.5"') + P('M193 296h14v15h-14Z', 'none', 'stroke="#c9ccd4" stroke-width="2.6"'); }
  if (temCinto(c, sob, pal)) b += P('M' + n(200 - g.wb - 1) + ' 297H' + n(200 + g.wb + 1) + 'V307H' + n(200 - g.wb - 1) + 'Z', '#3a2418', 'stroke="#1b0a10" stroke-width="1.4"') + P('M193 296h14v12h-14Z', 'none', 'stroke="#e8c35a" stroke-width="2.6"');
  if (pal && !pal.porCima) b += pal.corpo(T, g, c.paletoCor);
  if (sob) b += sob.corpo(T, g, c.sobretudoCor);
  var adorno = '';
  if (acs.pescoco) adorno += PESCOCO[acs.pescoco](T, g, corDe(acs.pescoco));
  if (acs.peito) adorno += noPeito(T, g, acs.peito, corDe(acs.peito));
  var xale = pal && pal.porCima && !sob ? B(pal.corpo(T, g, c.paletoCor)) : '';

  /* ---- cabeça */
  var dyTopo = R.m[0][1] - 46, sx = n3(R.w / 42), pes = [204, Y(156)];
  var ajuste = 'translate(200 ' + dyTopo + ') scale(' + sx + ' 1) translate(-200 0)', chapeu = acs.cabeca && CHAPEUS[acs.cabeca] ? acs.cabeca : acs.cabeca === 'faixa' ? 'faixa' : null;
  var cb_ = cabecaD(T, c, R, {pele: pele, li: li, som: som, luzPele: luzPele, corDe: corDe, chapeu: chapeu, ajuste: ajuste}, cabelo(T, c.cabelo, c.cabeloCor, pele), 206, Y(150) + 1, n3(1.13 * (.98 + .07 * c.peso)));

  /* ---- montagem, de trás para a frente */
  var chaoP = [200, 579], cintura = [202, Y(312)];
  function tr(s) { return s ? junta('bd-tronco', cintura, s) : ''; }
  var s = tr((cb_.tras ? junta('bd-cabeca', pes, cb_.tras) : '') + bracoG(1)) + perna(1) + perna(-1);
  s += tr(antesSaia + (saiaC ? junta('bd-saia', cintura, B(CALCA[c.calca](T, g, corP))) : '') + B(b) + (xale ? '' : B(adorno)) + bracoG(-1) + xale + (xale ? B(adorno) : '') + junta('bd-cabeca', pes, cb_.frente));
  s = junta('bd-corpo', chaoP, s);
  if (opcoes.sombra !== false) s = junta('bd-sombra', chaoP, E(202, 579, n(g.qd + 42), 10, '#1b0a25', 'opacity=".18"')) + s;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + VIEWBOX.join(' ') + '" style="' + palmas(juntas, [W.f(200 + W.larg(236) * .9, 236)[0] + 9, Y(236)]) + '" stroke-linecap="round" stroke-linejoin="round">' + reusa(T, '<defs>' + T.defs + T.recortes + '</defs>' + s).replace(/ stroke-line(cap|join)="round"/g, '') + '</svg>';
}
/* ângulos para as mãos se encontrarem na frente do peito (bater palmas): dependem do corpo, então vão como variáveis de CSS */
function palmas(j, P) {
  function ang(a, b) { return Math.atan2(a[0] - b[0], b[1] - a[1]); }
  return [0, 1].map(function (i) {
    var A = j[i][0], B = j[i][1], C = j[i][2], a = Math.hypot(B[0] - A[0], B[1] - A[1]), b = Math.hypot(C[0] - B[0], C[1] - B[1]) + 16;
    var d = Math.max(Math.abs(a - b) + 3, Math.min(a + b - 3, Math.hypot(P[0] - A[0], P[1] - A[1])));
    var t = ang(A, P) + Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), E_ = [A[0] - Math.sin(t) * a, A[1] + Math.cos(t) * a], g = 180 / Math.PI;
    return '--b' + i + ':' + Math.round((t - ang(A, B)) * g) + 'deg;--a' + i + ':' + Math.round((ang(E_, P) - t - ang(B, C) + ang(A, B)) * g) + 'deg';
  }).join(';');
}
/* cada traçado comprido que aparece mais de uma vez (cor, sombra, recorte, contorno) é escrito uma vez só */
function reusa(T, s) {
  var vezes = {}, nomes = {}, formas = '';
  s.replace(/<path d="([^"]{70,})"/g, function (t, d) { vezes[d] = (vezes[d] || 0) + 1; return t; });
  s = s.replace(/<path d="([^"]{70,})"/g, function (t, d) {
    if (vezes[d] < 2) return t;
    if (!nomes[d]) { nomes[d] = T.id(); formas += '<path id="' + nomes[d] + '" d="' + d + '"/>'; }
    return '<use href="#' + nomes[d] + '"';
  });
  return s.replace('<defs>', '<defs>' + formas);
}

function um(a) { return a[Math.floor(Math.random() * a.length)]; }
/* sortear(): tudo. sortear(conf): mantém gênero, medidas, tom de pele, rosto e cor dos olhos. */
function sortear(conf) {
  var base = migrar(conf), c = {};
  var meio = function () { return Math.round((Math.random() + Math.random()) * 50) / 100; };
  c.genero = um(['feminino', 'masculino']);
  c.peso = meio(); c.musculos = meio(); c.altura = meio();
  c.pele = um(daCategoria('pele').itens).id;
  c.rosto = um(daCategoria('rosto').itens).id;
  c.olhosCor = um(CORES_OLHO);
  if (base) FIXOS.forEach(function (k) { c[k] = base[k]; });
  var chance = {barba: .25, maquiagem: .35, paleto: .3, sobretudo: .18};
  CATEGORIAS.forEach(function (x) {
    if (x.fixo || x.multi) return;
    c[x.id] = chance[x.id] != null && Math.random() > chance[x.id] ? 'nenhum' : um(x.itens).id;
    if (x.cores && x.id !== 'barba') c[x.id + 'Cor'] = um(x.id === 'cabelo' && Math.random() < .8 ? x.cores.slice(0, 8) : x.cores);
  });
  c.acessorios = {}; c.acessoriosCor = {};
  var k = um([0, 1, 1, 2, 2]);
  for (var i = 0; i < k; i++) {
    var a = um(ACESSORIOS);
    c.acessorios[a.lugar] = a.id;
    if (a.cor && Math.random() < .5) c.acessoriosCor[a.id] = um(CORES_ACESSORIO);
  }
  return c;
}

/* Peças EXTRAS da loja (revoluções e autores). NÃO está no jogo: só entra depois do sim do gerente.
   Este arquivo é colado dentro do boneco.js do jogo (por monta_boneco.js), porque usa as mesmas medidas do corpo e o mesmo traço. */

/* ================================================================ ajudas */
function est(x, y, r, c, ex) { var d = ''; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .4 : r; d += (i ? 'L' : 'M') + n(x + Math.cos(a) * q) + ' ' + n(y + Math.sin(a) * q); } return P(d + 'Z', c, ex); }
function bordado(d, w, a, b) { return S(d, w, a) + S(d, n(w * .5), b, 1, 'stroke-dasharray=".5 ' + n(w * .95) + '"'); }
function losangos(x0, x1, y, r, c, k) { var s = ''; for (var i = 0; i < k; i++) { var x = x0 + (x1 - x0) * (i + .5) / k; s += 'M' + n(x) + ' ' + n(y - r) + 'l' + n(r * .8) + ' ' + r + 'l' + n(-r * .8) + ' ' + r + 'l' + n(-r * .8) + ' ' + (-r) + 'Z'; } return P(s, c); }
function petala(x, y, r, l, giro, c, li) { return '<path d="M0 0C' + r + ' ' + n(-l * .35) + ' ' + n(r * .8) + ' ' + n(-l * .85) + ' 0 ' + -l + 'C' + n(-r * .8) + ' ' + n(-l * .85) + ' ' + -r + ' ' + n(-l * .35) + ' 0 0Z" fill="' + c + '" stroke="' + li + '" stroke-width="1.1" transform="translate(' + n(x) + ' ' + n(y) + ') rotate(' + giro + ')"/>'; }
function lotus(x, y, e, c) { var li = esc(c, .45), s = ''; [[-78, 13], [78, 13], [-52, 16], [52, 16], [-26, 18], [26, 18], [0, 19]].forEach(function (q, i) { s += petala(x, y, 6 * e, q[1] * e, q[0], i < 2 ? cla(c, .1) : i < 6 ? cla(c, .3) : cla(c, .5), li); }); return s + E(x, y + 1, 4 * e, 2 * e, '#f5c400'); }
function florBranca(x, y, e, miolo, k) { var s = ''; for (var i = 0; i < (k || 6); i++) s += petala(x, y, 8.5 * e, 13.5 * e, i * 360 / (k || 6), i % 2 ? '#ffffff' : '#fff6e6', '#b9a98a'); return s + E(x, y, 4 * e, 4 * e, miolo) + S('M' + n(x - 2 * e) + ' ' + y + 'h.1M' + n(x + 2 * e) + ' ' + n(y - e) + 'h.1M' + x + ' ' + n(y + 2 * e) + 'h.1', 1.4 * e, '#f5c400'); }
function listrasFaso(T, c) {                                                         /* tiras tecidas à mão e costuradas uma na outra */
  var i = T.id(), a = cla(c, .75), b = esc(c, .55);
  T.defs += '<pattern id="' + i + '" patternUnits="userSpaceOnUse" x="189" width="22" height="26"><path d="M0 0V26" stroke="' + b + '" stroke-width="1.6"/><path d="M5 0V26M17 0V26" stroke="' + a + '" stroke-width="2.4"/><path d="M11 0V26" stroke="' + b + '" stroke-width="4"/><path d="M8.500 4h5M8.500 9h5M8.500 14h5" stroke="#f5c400" stroke-width="2"/></pattern>';
  return 'url(#' + i + ')';
}
function xadrezVichy(T, c) {
  var i = T.id();
  T.defs += '<pattern id="' + i + '" patternUnits="userSpaceOnUse" width="8" height="8"><rect width="8" height="8" fill="#f4f0f5"/><path d="M0 2H8M2 0V8" stroke="' + c + '" stroke-width="3.6" opacity=".78"/></pattern>';
  return 'url(#' + i + ')';
}

/* ================================================================ blusas */
BLUSA.kosovorotka = {manga: 'longa', barra: 340, fundo: 6, folga: 4, punho: 1, semPeitilho: true, dentro: function (T, g, c) {
  var q = g.qd + 12, y = 333; return S('M' + n(200 - q) + ' ' + y + 'Q200 ' + (y + 6) + ' ' + n(200 + q) + ' ' + y, 12, '#9b1228') + losangos(200 - q, 200 + q, y + 3, 4.5, '#fff3bd', 13);
}, cima: function (T, g, c) {
  var w = g.pesc + 2, x = 200 - w * .62, li = esc(c, .5), cin = g.ycin + 4, q = lado(g, cin) + 5;
  var s = P('M' + n(x - 6) + ' 162L' + n(x + 6) + ' 165V232H' + n(x - 6) + 'Z', '#9b1228', 'stroke="' + li + '" stroke-width="1.3"') + S('M' + n(x) + ' 172V228', 3, '#fff3bd', 1, 'stroke-dasharray=".5 7"');
  s += peca(T, 'M' + n(200 - w) + ' 147Q200 155 ' + n(200 + w) + ' 147L' + n(200 + w + 3) + ' 165Q200 178 ' + n(200 - w - 3) + ' 165Z', '#9b1228', {sw: 4}) + S('M' + n(200 - w) + ' 157Q200 167 ' + n(200 + w) + ' 157', 2.6, '#fff3bd', 1, 'stroke-dasharray=".5 6"');
  /* cordão na cintura, com franja */
  s += S('M' + n(200 - q) + ' ' + cin + 'Q200 ' + (cin + 8) + ' ' + n(200 + q) + ' ' + cin, 6.5, '#4f0f1c') + S('M' + n(200 - q) + ' ' + cin + 'Q200 ' + (cin + 8) + ' ' + n(200 + q) + ' ' + cin, 4.4, '#c4233f', 1, 'stroke-dasharray="4 3"');
  [0, 9].forEach(function (k, i) { var y1 = cin + 40 + i * 9; s += S('M' + (222 + k * .3) + ' ' + (cin + 4) + 'Q' + (226 + k) + ' ' + (cin + 20) + ' ' + (224 + k) + ' ' + y1, 4, '#4f0f1c') + S('M' + (222 + k * .3) + ' ' + (cin + 4) + 'Q' + (226 + k) + ' ' + (cin + 20) + ' ' + (224 + k) + ' ' + y1, 2.4, '#c4233f') + P('M' + (220 + k) + ' ' + y1 + 'h8l2 13h-12Z', '#f5c400', 'stroke="#7a5600" stroke-width="1"'); });
  return s;
}};
BLUSA.aoBaBa = {manga: 'longa', barra: 332, fundo: 8, folga: 4, punho: null, semPeitilho: true, cima: function (T, g, c) {
  var li = esc(c, .6), w = g.pesc + 3, x = Math.min(g.cin * .58, 34), k = Math.min(g.cin * .5, 27), s = S('M200 178V338', 1.5, li);
  s += ribana(g, c, w, 8, 5) + botoes(186, 322, cla(c, .55));
  s += espelho(P('M' + n(200 + x - k / 2) + ' 292H' + n(200 + x + k / 2) + 'V322Q' + n(200 + x) + ' 327 ' + n(200 + x - k / 2) + ' 322Z', cla(c, .06), 'stroke="' + li + '" stroke-width="1.4"') + S('M' + n(200 + x - k / 2) + ' 299H' + n(200 + x + k / 2), 1.3, li) + S('M' + n(200 + g.qd + 2) + ' 306V334', 2.6, li));
  return s;
}};
BLUSA.guayabera = {manga: 'curta', barra: 332, fundo: 8, folga: 3.5, semPeitilho: true, cima: function (T, g, c) {
  var li = esc(c, .42), x = g.peito * .56, k = Math.min(g.peito * .5, 26), s = '';
  [-3, 0, 3].forEach(function (d) { s += 'M' + n(200 + x + d) + ' 178V332'; });
  s = espelho(S(s, 1, li, .8) + [214, 292].map(function (y) { return P('M' + n(200 + x - k / 2) + ' ' + y + 'H' + n(200 + x + k / 2) + 'V' + (y + 22) + 'L' + n(200 + x) + ' ' + (y + 27) + 'L' + n(200 + x - k / 2) + ' ' + (y + 22) + 'Z', cla(c, .1), 'stroke="' + li + '" stroke-width="1.4"') + S('M' + n(200 + x - k / 2) + ' ' + (y + 6) + 'H' + n(200 + x + k / 2), 1.1, li) + E(200 + x, y + 3, 1.6, 1.6, '#fff', 'stroke="' + li + '" stroke-width=".8"'); }).join(''));
  return s + S('M200 172V336', 1.4, li) + botoes(194, 326, '#ffffff') + golaCamisa(g, c);
}};
BLUSA.fasoTunica = {manga: 'curta', barra: 344, fundo: 12, folga: 6, semPeitilho: true, estampa: listrasFaso, cima: function (T, g, c) {
  var k = g.pesc + 3, d = 'M' + n(200 - k) + ' 159L200 214L' + n(200 + k) + ' 159';
  return P('M' + n(200 - k) + ' 156L200 206L' + n(200 + k) + ' 156Q200 176 ' + n(200 - k) + ' 156Z', g.luzPele) + S(d, 11, esc(c, .7)) + S(d, 8, '#f5c400') + S(d, 3.4, esc(c, .5), 1, 'stroke-dasharray="1 6"') + S('M200 214V240', 5, '#f5c400') + S('M200 214V240', 2, esc(c, .5), 1, 'stroke-dasharray="1 5"');
}};
BLUSA.jeogori = {manga: 'longa', barra: 300, fundo: 10, folga: 4, punho: 1, semPeitilho: true, cima: function (T, g, c) {
  var k = g.pesc + 3, li = esc(c, .5), v = 216;
  var gola = 'M' + n(200 - k) + ' 157Q' + n(200 - k + 4) + ' 190 ' + n(200 + 12) + ' ' + v, outra = 'M' + n(200 + k) + ' 157Q' + n(200 + k - 2) + ' 186 ' + n(200 + 3) + ' 206';
  return P('M' + n(200 - k + 2) + ' 156L200 200L' + n(200 + k - 2) + ' 156Q200 176 ' + n(200 - k + 2) + ' 156Z', g.luzPele) + S(outra, 12, li) + S(outra, 9.4, c) + S(outra, 4, '#ffffff', 1, 'transform="translate(-3 -1)"') + S(gola, 12, li) + S(gola, 9.4, c) + S(gola, 4, '#ffffff', 1, 'transform="translate(3.4 -1.500)"');
}};
BLUSA.brigadista = {manga: 'longa', barra: 302, fundo: 8, punho: 1, semPeitilho: true, cima: function (T, g, c) {
  var li = esc(c, .6), x = g.peito * .5, k = Math.min(g.peito * .52, 27);
  return S('M200 172V298', 1.4, li) + botoes(196, 292, cla(c, .6)) + espelho(P('M' + n(200 + x - k / 2) + ' 212H' + n(200 + x + k / 2) + 'V236L' + n(200 + x) + ' 242L' + n(200 + x - k / 2) + ' 236Z', cla(c, .06), 'stroke="' + li + '" stroke-width="1.4"') + S('M' + n(200 + x - k / 2) + ' 219H' + n(200 + x + k / 2), 1.2, li) + S('M' + n(200 + g.sw * .5) + ' 172L' + n(200 + g.sw * .82) + ' 181', 6, esc(c, .2))) + golaCamisa(g, c);
}};
BLUSA.blusaRosa = {manga: 'longa', barra: 302, fundo: 4, folga: 4.5, punho: 1, semPeitilho: true, cima: function (T, g, c) {
  var w = g.pesc + 2, li = esc(c, .4), s = '';
  [6, 13, 20, 27].forEach(function (k) { s += 'M' + n(200 + k * .9) + ' ' + (178 + k * .2) + 'L' + n(200 + k * .75) + ' 298'; });
  s = espelho(S(s, 1, li, .8) + S('M' + n(200 + w + 3) + ' 170Q' + n(200 + g.sw * .5) + ' 214 200 224', 5, cla(c, .5)) + S('M' + n(200 + w + 3) + ' 170Q' + n(200 + g.sw * .5) + ' 214 200 224', 2.4, li, .8, 'stroke-dasharray=".5 5"'));
  s += peca(T, 'M' + n(200 - w) + ' 140Q200 147 ' + n(200 + w) + ' 140L' + n(200 + w + 2) + ' 166Q200 178 ' + n(200 - w - 2) + ' 166Z', c, {sw: 4}) + S('M' + n(200 - w) + ' 141Q200 148 ' + n(200 + w) + ' 141', 3, cla(c, .6), 1, 'stroke-dasharray="3 3"') + S('M' + n(200 - w) + ' 153Q200 162 ' + n(200 + w) + ' 153', 1.4, li);
  return s + botoes(196, 292, '#8a6a4a') + E(200, 171, 7.5, 9, '#e8b423', 'stroke="#7a5600" stroke-width="1.3"') + E(200, 171, 5, 6.3, '#9b1228') + E(200, 169.5, 2, 2.4, '#fff6e6') + P('M196.500 175q3.500-5 7 0Z', '#fff6e6');
}};
BLUSA.camisaAlbanesa = {manga: 'longa', barra: 326, fundo: 8, folga: 6, punho: 1, semPeitilho: true, cima: function (T, g, c) {
  var w = g.pesc + 2;
  return S('M200 176V238', 7, '#9b1228') + S('M200 178V236', 2.6, '#f5c400', 1, 'stroke-dasharray=".5 6"') + peca(T, 'M' + n(200 - w) + ' 152Q200 161 ' + n(200 + w) + ' 152L' + n(200 + w + 3) + ' 166Q200 178 ' + n(200 - w - 3) + ' 166Z', c, {sw: 4}) + S('M' + n(200 - w) + ' 160Q200 170 ' + n(200 + w) + ' 160', 2.8, '#9b1228', 1, 'stroke-dasharray=".5 5"');
}};

/* ================================================================ paletós, coletes e casacos */
function quatroBolsos(g, c, li) {
  var x = g.peito * .5, k = Math.min(g.peito * .5, 27), s = '';
  [[214, 26, x, k], [284, 38, Math.min(g.cin * .58, 40), k * 1.2]].forEach(function (q) { var a = 200 + q[2] - q[3] / 2, b = 200 + q[2] + q[3] / 2; s += P('M' + n(a) + ' ' + q[0] + 'H' + n(b) + 'V' + (q[0] + q[1]) + 'H' + n(a) + 'Z', esc(c, .05), 'stroke="' + li + '" stroke-width="1.4"') + P('M' + n(a - 1) + ' ' + q[0] + 'H' + n(b + 1) + 'V' + (q[0] + 7) + 'L' + n(200 + q[2]) + ' ' + (q[0] + 13) + 'L' + n(a - 1) + ' ' + (q[0] + 7) + 'Z', cla(c, .08), 'stroke="' + li + '" stroke-width="1.3" stroke-linejoin="round"') + E(200 + q[2], q[0] + 8, 1.8, 1.8, cla(c, .5)); });
  return espelho(s);
}
PALETO.zhongshan = {manga: true, corpo: function (T, g, c) {
  var li = esc(c, .68), w = g.pesc + 3, x = 200 + g.peito * .5;
  var s = peca(T, tronco(g, 5, 342, w, 6), c, {dentro: volume(g, c)}) + quatroBolsos(g, c, li) + S('M200 172V346', 1.8, li) + botoes(192, 336, cla(c, .5));
  s += espelho(peca(T, 'M200 168Q' + n(200 + w * .7) + ' 164 ' + n(200 + w) + ' 147L' + n(200 + w + 6) + ' 163Q' + n(200 + w * .8) + ' 184 203 186Z', cla(c, .1), {sw: 4}));
  return s + S('M' + n(x + 5) + ' 206V218', 3.2, '#2b0a14') + S('M' + n(x + 5) + ' 206V217', 1.8, '#c9ccd4');
}};
PALETO.acolchoada = {manga: true, corpo: function (T, g, c) {
  var li = esc(c, .68), w = g.pesc + 4, t = '', y;
  for (var x = -96; x <= 96; x += 12) t += 'M' + (200 + x) + ' 160V344';
  var s = peca(T, tronco(g, 8, 334, w, 6), c, {dentro: S(t, 5, cla(c, .4), .18, 'transform="translate(5 0)"') + S(t, 1.4, li, .75) + volume(g, c)});
  s += peca(T, 'M' + n(200 - w) + ' 145Q200 154 ' + n(200 + w) + ' 145L' + n(200 + w + 4) + ' 167Q200 182 ' + n(200 - w - 4) + ' 167Z', cla(c, .08), {sw: 5}) + S('M200 172V340', 2, li);
  for (y = 186; y <= 324; y += 27) s += S('M188 ' + y + 'H212', 5, li) + S('M188 ' + y + 'H212', 2.8, cla(c, .35)) + E(200, y, 3.4, 3.4, cla(c, .45), 'stroke="' + li + '" stroke-width="1"');
  return s + espelho(S('M' + n(200 + g.cin * .4) + ' 300l' + n(g.cin * .42) + ' 12', 3, li));
}};
PALETO.casacoLenin = {manga: true, corpo: function (T, g, c) {
  var li = esc(c, .68), x = Math.min(16, g.cin * .36), cin = g.ycin + 6, q = lado(g, cin) + 6;
  var s = casaco(T, g, c, {f: 6, fim: 356, v: 238, lapela: 1, aba: 5}) + S('M200 238L' + n(200 - x - 8) + ' 252V358', 1.8, li) + botoes(256, 340, cla(c, .5), 200 - x) + botoes(256, 340, cla(c, .5), 200 + x);
  s += P('M' + n(200 - q) + ' ' + (cin - 7) + 'Q200 ' + cin + ' ' + n(200 + q) + ' ' + (cin - 7) + 'V' + (cin + 7) + 'Q200 ' + (cin + 14) + ' ' + n(200 - q) + ' ' + (cin + 7) + 'Z', esc(c, .2), 'stroke="' + li + '" stroke-width="1.6"') + P('M192 ' + (cin - 4) + 'h16v14h-16Z', 'none', 'stroke="' + cla(c, .5) + '" stroke-width="2.6"');
  return s + espelho(S('M' + n(200 + g.cin * .4) + ' 318h' + n(g.cin * .46), 5, li) + S('M' + n(200 + g.cin * .4) + ' 317h' + n(g.cin * .46), 2.6, cla(c, .1)));
}};
PALETO.xhamadan = {manga: false, corpo: function (T, g, c) {
  var nk = g.pesc + 3, om = Math.max(nk + 12, g.sx - 1), cava = g.sw - g.a1 - 3, li = esc(c, .68), ouro = '#f5c400', ab = Math.min(g.cin * .34, 17);
  var frente = 'M' + n(200 + nk) + ' 150V160Q' + n(200 + nk) + ' 200 ' + n(200 + ab) + ' 226V306H340V232L' + n(200 + g.sw - 2) + ' 226C' + n(200 + cava) + ' 218 ' + n(200 + om - 6) + ' 205 ' + n(200 + om) + ' 172V150Z';
  var id = T.id(); T.clips[id] = '<path d="' + frente + '"/><path d="' + frente + '" transform="matrix(-1 0 0 1 400 0)"/>';
  var s = '<g clip-path="url(#' + id + ')">' + peca(T, tronco(g, 5, 330, nk, 4), c, {dentro: volume(g, c)}) + '</g>';
  var bd = 'M' + n(200 + nk + 1) + ' 160Q' + n(200 + nk + 2) + ' 202 ' + n(200 + ab + 3) + ' 228V303', arm = 'M' + n(200 + om - 1) + ' 172C' + n(200 + om - 7) + ' 205 ' + n(200 + cava - 1) + ' 218 ' + n(200 + g.sw - 4) + ' 226';
  var caracol = function (x, y, r) { return S('M' + n(x) + ' ' + y + 'q' + r + ' ' + (-r) + ' ' + r + ' ' + n(r * .4) + 't' + n(-r * 1.2) + ' ' + n(r * .3), 2.2, ouro); };
  s += espelho(S(bd, 8, li) + S(bd, 5.6, '#1c1214') + S(bd, 2, ouro, 1, 'stroke-dasharray="3 3"') + S(arm, 5, li) + S(arm, 2.4, ouro) + caracol(200 + ab + 9, 238, 10) + caracol(200 + ab + 9, 262, 10) + caracol(200 + ab + 9, 286, 10) + S('M' + n(200 + ab) + ' 304H' + n(200 + g.qd + 5), 4.4, ouro));
  /* faixa de pano na cintura */
  var q = lado(g, 296) + 6; s = P('M' + n(200 - q) + ' 280Q200 288 ' + n(200 + q) + ' 280V310Q200 319 ' + n(200 - q) + ' 310Z', '#9b1228', 'stroke="#4f0f1c" stroke-width="1.6"') + S('M' + n(200 - q) + ' 290Q200 298 ' + n(200 + q) + ' 290M' + n(200 - q) + ' 300Q200 309 ' + n(200 + q) + ' 300', 1.6, '#f5c400', .9) + s;
  return s;
}};
PALETO.verdeOliva = {manga: true, corpo: function (T, g, c) {
  var li = esc(c, .68), w = g.pesc + 4, x = g.peito * .5, k = Math.min(g.peito * .54, 28), cin = 300, q = lado(g, cin) + 6;
  var s = peca(T, tronco(g, 5, 330, w, 10), c, {dentro: volume(g, c)}) + P('M' + n(200 - w) + ' 155L200 200L' + n(200 + w) + ' 155Q200 176 ' + n(200 - w) + ' 155Z', '#f4f0f5') + S('M200 200V332', 1.6, li) + botoes(212, 288, cla(c, .4));
  s += espelho(P('M' + n(200 + w - 2) + ' 153L' + n(200 + w + 13) + ' 172L' + n(200 + 13) + ' 200L200 198Q' + n(200 + w - 6) + ' 180 ' + n(200 + w - 2) + ' 153Z', cla(c, .12), 'stroke="' + li + '" stroke-width="1.6" stroke-linejoin="round"') + P('M' + n(200 + x - k / 2) + ' 216H' + n(200 + x + k / 2) + 'V244H' + n(200 + x - k / 2) + 'Z', esc(c, .05), 'stroke="' + li + '" stroke-width="1.4"') + P('M' + n(200 + x - k / 2 - 1) + ' 215H' + n(200 + x + k / 2 + 1) + 'V223L' + n(200 + x) + ' 229L' + n(200 + x - k / 2 - 1) + ' 223Z', cla(c, .08), 'stroke="' + li + '" stroke-width="1.3" stroke-linejoin="round"') + S('M' + n(200 + g.sw * .5) + ' 171L' + n(200 + g.sw * .84) + ' 181', 7, li) + S('M' + n(200 + g.sw * .5) + ' 171L' + n(200 + g.sw * .84) + ' 181', 4.6, cla(c, .1)));
  return s + P('M' + n(200 - q) + ' 293Q200 300 ' + n(200 + q) + ' 293V306Q200 313 ' + n(200 - q) + ' 306Z', '#4a2f1c', 'stroke="#1b0a10" stroke-width="1.5"') + P('M192 295h16v14h-16Z', 'none', 'stroke="#e8c35a" stroke-width="2.6"');
}};
SOBRETUDO.sobrecasaca = {manga: true, corpo: function (T, g, c) {
  var li = esc(c, .7), nk = g.pesc + 4, s = casaco(T, g, c, {f: 6.5, fim: 446, v: 252, lapela: 1, fenda: 20, aba: 8}), lw = Math.min(26, g.sw * .36);
  s += espelho(P('M' + n(200 + nk - 1) + ' 157L' + n(200 + nk + lw * .8) + ' 184L' + n(200 + nk + lw * .4) + ' 192Q' + n(200 + nk - 2) + ' 180 ' + n(200 + nk - 1) + ' 157Z', esc(c, .45), 'stroke="' + li + '" stroke-width="1.4"') + S('M' + n(200 + g.cin + 4) + ' ' + (g.ycin + 6) + 'Q' + n(200 + g.cin * .5) + ' ' + (g.ycin + 12) + ' 212 ' + (g.ycin + 10), 1.6, li) + S('M' + n(200 + g.cin * .66) + ' 312Q' + n(200 + g.cin * .7) + ' 380 ' + n(200 + g.cin * .86) + ' 440', 1.3, li, .6));
  return s + botoes(258, 282, '#8a6a4a', 191) + botoes(258, 282, '#8a6a4a', 209);
}};
SOBRETUDO.aoDai = {manga: true, folga: 4, semPunho: true, corpo: function (T, g, c) {
  var li = esc(c, .5), w = g.pesc + 3, q = g.qd + 4, b = q + 7, y = g.ycin + 14, id = T.id(), s;
  /* pano da frente com as fendas dos lados a partir da cintura */
  T.clips[id] = '<path d="M60 130H340V' + y + 'H60Z"/><path d="M' + n(200 - q - 2) + ' ' + (y - 2) + 'H' + n(200 + q + 2) + 'L' + n(200 + b * .82) + ' 520H' + n(200 - b * .82) + 'Z"/>';
  s = '<g clip-path="url(#' + id + ')">' + peca(T, tronco(g, 3, 512, w, 4, 7), c, {dentro: volume(g, c)}) + '</g>' + S('M' + n(200 - q - 1) + ' ' + y + 'L' + n(200 - b * .82) + ' 516M' + n(200 + q + 1) + ' ' + y + 'L' + n(200 + b * .82) + ' 516', 1.8, li);
  s += peca(T, 'M' + n(200 - w) + ' 143Q200 151 ' + n(200 + w) + ' 143L' + n(200 + w + 3) + ' 166Q200 179 ' + n(200 - w - 3) + ' 166Z', c, {sw: 4}) + S('M203 172Q' + n(200 + g.sw * .4) + ' 188 ' + n(200 + g.sw * .62) + ' 206', 1.8, li);
  [[.12, 176], [.3, 184], [.48, 194]].forEach(function (k) { s += E(200 + g.sw * k[0] + 4, k[1], 2.4, 2.4, '#f5c400', 'stroke="' + li + '" stroke-width=".8"'); });
  /* ramo de lótus bordado na barra */
  s += S('M184 500Q180 452 196 420M196 456Q214 440 216 408', 2.6, '#1a8d4f') + '<g transform="rotate(-8 196 418)">' + lotus(196, 420, 1.15, '#e0568c') + '</g>' + lotus(216, 408, .8, '#e0568c') + P('M182 470q-22-10-26 4q16 10 26-4Z', '#1a8d4f', 'stroke="#0e4a2a" stroke-width="1"');
  return s;
}};
/* saia coreana: começa no peito, por cima da blusa; as mangas continuam as da blusa */
SOBRETUDO.chima = {manga: false, corpo: function (T, g, c) {
  var li = esc(c, .6), t = g.peito + 6, b = Math.max(g.qd + 34, 84), s = '', d = '';
  var forma = 'M' + n(200 - t) + ' 232Q200 240 ' + n(200 + t) + ' 232C' + n(200 + t + 12) + ' 300 ' + n(200 + b) + ' 380 ' + n(200 + b) + ' 554Q200 574 ' + n(200 - b) + ' 554C' + n(200 - b) + ' 380 ' + n(200 - t - 12) + ' 300 ' + n(200 - t) + ' 232Z';
  [-.8, -.55, -.3, -.08, .14, .36, .6, .82].forEach(function (k) { d += 'M' + n(200 + k * t) + ' 240Q' + n(200 + k * t * 1.25) + ' 380 ' + n(200 + k * b) + ' 560'; });
  s = peca(T, forma, c, {dentro: S(d, 7, cla(c, .4), .14, 'transform="translate(5 0)"') + S(d, 1.6, li, .6) + S('M' + n(200 - b) + ' 538Q200 558 ' + n(200 + b) + ' 538', 15, cla(c, .75)) + S('M' + n(200 - b) + ' 538Q200 558 ' + n(200 + b) + ' 538', 6, '#f5c400', 1, 'stroke-dasharray=".5 14"')});
  /* fita comprida (goreum) */
  var f = '#9b1228'; if (hex2(c)[0] > 130 && hex2(c)[1] < 90) f = '#1d3557';
  s += peca(T, 'M210 214Q224 224 228 262L236 372L222 376L216 268Q214 232 204 222Z', f, {sw: 4}) + peca(T, 'M206 214Q212 230 208 268L206 340L193 338L196 262Q198 232 200 220Z', cla(f, .12), {sw: 4}) + peca(T, 'M204 208Q226 196 238 206Q234 220 208 220Z', f, {sw: 4}) + E(205, 215, 6, 6.5, esc(f, .15), 'stroke="' + esc(f, .7) + '" stroke-width="1.2"');
  return s;
}};

/* ================================================================ calças e saias */
CALCA.xhubleta = function (T, g, c) {
  var w = g.wb + 1, b = Math.max(g.qd + 36, 84), d = 'M' + n(200 - w) + ' 296H' + n(200 + w) + 'C' + n(200 + g.qd + 8) + ' 330 ' + n(200 + b - 26) + ' 400 ' + n(200 + b) + ' 500Q' + n(200 + b * .5) + ' 524 200 518Q' + n(200 - b * .5) + ' 524 ' + n(200 - b) + ' 500C' + n(200 - b + 26) + ' 400 ' + n(200 - g.qd - 8) + ' 330 ' + n(200 - w) + ' 296Z', s = '', y, i = 0;
  for (y = 326; y < 520; y += 13) s += S('M60 ' + y + 'Q200 ' + (y + 20) + ' 340 ' + y, i % 3 === 2 ? 5.500 : 3.2, ['#f4f0f5', '#c9ccd4', '#c4233f'][i++ % 3], .95);
  s += S('M60 498Q200 520 340 498', 9, '#f5c400') + S('M60 498Q200 520 340 498', 4, '#9b1228', 1, 'stroke-dasharray=".5 10"');
  return peca(T, d, c, {dentro: s}) + P('M' + n(200 - w - 1) + ' 294H' + n(200 + w + 1) + 'V309H' + n(200 - w - 1) + 'Z', '#9b1228', 'stroke="#4f0f1c" stroke-width="1.4"') + S('M' + n(200 - w) + ' 301.500H' + n(200 + w), 3, '#f5c400', 1, 'stroke-dasharray=".5 7"');
};
CALCA.pagne = function (T, g, c) {
  var w = g.wb + 1, b = Math.max(g.qd + 4, g.kx + g.joe + 4) + 5;
  return saia(T, g, c, 522, 5, 1, listrasFaso(T, c)) + S('M' + n(200 + w - 12) + ' 304Q' + n(200 + g.qd * .5) + ' 400 ' + n(200 + b * .55) + ' 526', 2.2, esc(c, .6)) + S('M' + n(200 - b + 1) + ' 512Q200 522 ' + n(200 + b - 1) + ' 512', 9, '#f5c400') + S('M' + n(200 - b + 1) + ' 512Q200 522 ' + n(200 + b - 1) + ' 512', 3.4, esc(c, .55), 1, 'stroke-dasharray="4 6"');
};
CALCA.tirq = function (T, g, c) {
  return calcaBase(T, g, c, 2.5, g.tor + 2, espelho(S('M' + n(200 + g.qd * .84) + ' 316Q' + n(200 + g.kx + g.joe + 1) + ' 430 ' + n(200 + g.ax + g.tor - 2) + ' 545', 4.4, '#1c1214') + S('M' + n(200 + g.qd * .28) + ' 322Q' + n(200 + g.qd * .55) + ' 350 ' + n(200 + g.qd * .84) + ' 336', 3, '#1c1214') + S('M' + n(200 + g.ax - g.tor) + ' 536H' + n(200 + g.ax + g.tor), 4.4, '#1c1214')));
};
CALCA.risca = function (T, g, c) {
  return CALCA.social(T, g, c) + espelho(S('M' + n(200 + g.qd * .74) + ' 330L' + n(200 + g.kx + g.joe * .62) + ' 455L' + n(200 + g.ax + g.tor * .7) + ' 545M' + n(200 + g.qd * .2) + ' 350L' + n(200 + g.kx - g.joe * .5) + ' 455L' + n(200 + g.ax - g.tor * .5) + ' 545', 1.1, cla(c, .4), .6));
};
PERNA_NUA.push('xhubleta', 'pagne');

/* ================================================================ calçados */
var calcadoBase = calcado;
var CALCADO_LOJA = {
  pneu: function (T, x, w, c, pele, li, g) {                                       /* sandália de pneu */
    var l = '#0f0a14', s = peca(T, pePele(x, w), pele, {linha: li, sw: 6}) + S('M' + (x - 3) + ' 573v3M' + (x + 3) + ' 573v3M' + (x + 8) + ' 571v4', 1.1, li);
    s += S('M' + (x - w + 2) + ' 571L' + (x + w - 4) + ' 557M' + (x + w + 1) + ' 571L' + (x - w + 5) + ' 557', 7.4, l) + S('M' + (x - w + 2) + ' 571L' + (x + w - 4) + ' 557M' + (x + w + 1) + ' 571L' + (x - w + 5) + ' 557', 5, c);
    return s + P('M' + (x - w - 1) + ' 571H' + (x + w + 4) + 'V580H' + (x - w - 1) + 'Z', c, 'stroke="' + l + '" stroke-width="1.500"') + S('M' + (x - w + 3) + ' 573v6m5-6v6m5-6v6m5-6v6m5-6v6', 1.8, l);
  },
  opinga: function (T, x, w, c, pele, li) {
    var l = esc(c, .6), s = P('M' + (x - w + 4) + ' 536H' + (x + w - 5) + 'V562H' + (x - w + 4) + 'Z', '#f4f0f5', 'stroke="#8c8490" stroke-width="1.3"') + S('M' + (x - w + 5) + ' 543H' + (x + w - 6) + 'M' + (x - w + 5) + ' 550H' + (x + w - 6), 2, '#1c1214', .8);
    s += peca(T, 'M' + (x - w + 2) + ' 557Q' + x + ' 566 ' + (x + w - 2) + ' 556Q' + (x + w + 9) + ' 560 ' + (x + w + 7) + ' 568Q' + (x + w + 2) + ' 579 ' + (x + w - 6) + ' 578H' + (x - w + 4) + 'Q' + (x - w - 3) + ' 576 ' + (x - w + 2) + ' 557Z', c, {sw: 5});
    for (var i = 0; i < 9; i++) { var a = i * 40 * Math.PI / 180; s += E(x + 5 + Math.cos(a) * 5, 562 + Math.sin(a) * 4.600, 3.400, 3.200, '#1c1214'); }
    return s + E(x + 5, 562, 4.500, 4.200, '#3b2f3f') + S('M' + (x - w + 4) + ' 574H' + (x + w), 1.300, l);
  },
  pano: function (T, x, w, c, pele, li) {
    var s = peca(T, pePele(x, w), '#f4f0f5', {linha: '#8c8490', sw: 5});
    s += peca(T, 'M' + (x - w + 1) + ' 556Q' + (x - 6) + ' 570 ' + (x + 8) + ' 565Q' + (x + w - 4) + ' 562 ' + (x + w - 1) + ' 554Q' + (x + w + 6) + ' 576 ' + (x + w - 5) + ' 576H' + (x - w + 4) + 'Q' + (x - w - 2) + ' 576 ' + (x - w + 1) + ' 556Z', c, {sw: 5}) + S('M' + (x - w + 3) + ' 557Q' + x + ' 563 ' + (x + w - 2) + ' 555', 4, c);
    return s + P('M' + (x - w) + ' 574H' + (x + w + 3) + 'V580H' + (x - w) + 'Z', '#fff6e6', 'stroke="#4a3a2a" stroke-width="1.200"');
  },
  feltro: function (T, x, w, c, pele, li, g) {
    var topo = g.nua ? 486 : 540;
    return peca(T, 'M' + (x - w + 1) + ' ' + topo + 'H' + (x + w - 2) + 'V552Q' + (x + w + 8) + ' 558 ' + (x + w + 6) + ' 570Q' + (x + w + 2) + ' 579 ' + (x + w - 6) + ' 579H' + (x - w + 4) + 'Q' + (x - w - 3) + ' 578 ' + (x - w) + ' 562Z', c, {sw: 7}) + S('M' + (x - w + 5) + ' 554Q' + x + ' 560 ' + (x + w - 4) + ' 553', 1.300, esc(c, .5), .7) + S('M' + (x - w + 1) + ' 577H' + (x + w + 3), 3.600, '#3a2418') + (g.nua ? S('M' + (x - w + 2) + ' 494H' + (x + w - 3), 5, '#9b1228') + S('M' + (x - w + 4) + ' 494H' + (x + w - 5), 2.200, '#fff3bd', 1, 'stroke-dasharray=".5 6"') : '');
  },
  gomusin: function (T, x, w, c, pele, li) {
    var s = peca(T, pePele(x, w), '#ffffff', {linha: '#8c8490', sw: 5});
    return s + peca(T, 'M' + (x - w) + ' 556Q' + (x - w + 5) + ' 571 ' + (x + 3) + ' 570Q' + (x + w - 2) + ' 568 ' + (x + w) + ' 554Q' + (x + w + 7) + ' 556 ' + (x + w + 5) + ' 568Q' + (x + w + 1) + ' 580 ' + (x + w - 8) + ' 579H' + (x - w + 5) + 'Q' + (x - w - 3) + ' 577 ' + (x - w) + ' 556Z', c, {sw: 5}) + E(x + 4, 575, 4, 1.500, '#9b1228');
  }
};
calcado = function (id, T, g, c, pele, li) {
  if (!CALCADO_LOJA[id]) return calcadoBase(id, T, g, c, pele, li);
  return espelho(CALCADO_LOJA[id](T, +n(200 + g.ax + 2), +n(g.tor + 7), c, pele, li, g));
};

/* ================================================================ cabelos */
var cabeloBase = cabelo;
var CABELO_LOJA = {
  paraTras: function (a) { return {frente: a.M('M156 104C146 66 158 28 200 26C242 28 254 66 244 104C242 90 240 82 235 76C237 64 228 55 216 58C208 54 192 54 184 58C172 55 163 64 165 76C160 82 158 90 156 104Z') + a.fios('M176 56Q176 40 186 30M188 54Q188 38 194 28M200 53V28M212 54Q212 38 206 28M224 56Q224 40 214 30M160 84Q156 62 168 44M240 84Q244 62 232 44')}; },
  entradas: function (a) { return {frente: a.M('M155 106C142 76 148 44 172 34C188 25 212 25 228 34C252 44 258 76 245 106C243 94 241 86 237 80C240 60 226 49 206 50C202 44 198 44 194 50C174 49 160 60 163 80C159 86 157 94 155 106Z') + a.fios('M200 44V28M190 48Q182 36 170 40M210 48Q218 36 230 40M160 80Q150 64 160 50M240 80Q250 64 240 50')}; },
  ondasTras: function (a) { return {frente: a.M('M156 106C142 88 144 68 151 58C145 42 160 26 176 29C184 13 214 11 222 25C240 20 256 36 250 54C259 66 256 90 244 106C242 92 239 82 233 75C224 63 212 68 203 61C192 69 178 62 168 75C162 82 158 92 156 106Z') + a.fios('M168 66Q160 46 180 38M182 60Q176 38 200 28M196 60Q194 36 218 32M212 62Q212 42 236 40M228 68Q230 52 246 54M156 92Q148 78 154 66M244 92Q253 78 248 66')}; },
  juba: function (a) { var T = a.T; return {tras: nuvem(T, arco(200, 92, 54, 52, 150, 390, 17, 17).concat([[152, 122, 15], [248, 122, 15], [146, 106, 16], [254, 106, 16]]), a.cor, a.li, 3), frente: a.M('M155 106C138 78 148 34 200 26C252 34 262 78 245 106C243 94 240 84 235 78C236 64 224 54 210 57C202 51 194 52 188 57C176 54 164 64 165 78C160 84 157 94 155 106Z') + a.fios('M180 56Q174 40 186 30M192 54Q190 38 198 28M206 54Q208 38 214 29M220 57Q226 42 232 36M160 84Q146 66 158 46M240 84Q254 66 242 46M156 98Q146 88 146 74M244 98Q254 88 254 74')}; },
  jubaSolta: function (a) { var T = a.T; return {tras: nuvem(T, arco(200, 88, 60, 56, 140, 400, 19, 18).concat([[142, 128, 17], [258, 128, 17], [146, 148, 15], [254, 148, 15], [158, 160, 12], [242, 160, 12]]), a.cor, a.li, 4), frente: a.M('M154 110C132 80 138 40 172 26C190 14 226 16 238 32C262 44 264 84 246 110C244 96 242 86 236 78C228 66 214 70 206 58C196 72 176 66 166 80C160 88 156 98 154 110Z') + a.fios('M206 58Q196 40 172 40M206 58Q222 38 244 52M168 74Q150 66 150 50M236 74Q256 70 252 52M156 100Q144 86 144 72M245 100Q258 88 256 72M196 50Q190 32 206 22')}; },
  coqueEpoca: function (a) { return {tras: '', frente: a.atras(E(200, 18, 25, 17, a.F, 'stroke="' + a.li + '" stroke-width="1.6"') + a.fios('M180 18q8-12 22-10M182 24q18 10 34-4M196 30q14 0 24-10')) + a.M('M153 108C130 76 146 26 200 24C254 26 270 76 247 108C246 94 242 84 234 78C224 70 212 72 200 66C188 72 176 70 166 78C158 84 154 94 153 108Z') + a.fios('M200 64Q178 60 162 78M200 64Q222 60 238 78M196 58Q168 48 152 78M204 58Q232 48 248 78M194 46Q172 34 154 56M206 46Q228 34 246 56M200 60V30')}; },
  ondas20: function (a) { return {tras: a.M('M154 84C140 104 144 128 148 140Q170 150 200 140Q230 150 252 140C256 128 260 104 246 84Z'), lado: 'atras', solto: a.M('M190 38C160 34 142 58 152 80C140 92 142 108 152 114C144 124 148 138 160 142C170 142 172 132 166 124C172 114 160 106 166 94C176 88 186 78 190 62C206 78 230 74 234 94C240 106 228 114 234 124C228 132 230 142 240 142C252 138 256 124 248 114C258 108 260 92 248 80C258 58 232 28 190 38Z') + a.fios('M190 44Q168 48 164 70M190 52Q172 60 156 88M196 44Q230 40 240 66M196 54Q222 64 244 78M154 100Q162 106 156 118M246 100Q238 106 244 118')}; },
  trancasFita: function (a) { var s = ''; [-1, 1].forEach(function (l) { s += a.tranca(200 + l * 44, 96, 200 + l * 50, 206, 12, 6.8) + P('M' + (200 + l * 50) + ' 212l-13-9v18Z M' + (200 + l * 50) + ' 212l13-9v18Z', '#c4233f', 'stroke="#4f0f1c" stroke-width="1.3" stroke-linejoin="round"') + E(200 + l * 50, 212, 4, 4, '#9b1228', 'stroke="#4f0f1c" stroke-width="1"') + a.M('M' + (200 + l * 50 - 4) + ' 217h8l2 14h-12Z'); }); return {frente: a.M('M156 106C146 56 168 36 200 36C232 36 254 56 244 106C242 92 239 84 233 80Q216 74 204 58Q200 54 196 58Q184 74 167 80C161 84 158 92 156 106Z') + a.fios('M200 40V56M190 42Q178 58 164 72M210 42Q222 58 236 72'), solto: s}; },
  trancaUnica: function (a) { return {frente: a.M('M156 106C147 56 168 36 200 36C232 36 253 56 244 106C242 92 239 84 232 78Q214 72 200 50Q186 72 168 78C161 84 158 92 156 106Z') + a.fios('M200 40V50M188 42Q176 58 162 76M212 42Q224 58 238 76M178 46Q164 60 158 86M222 46Q236 60 242 86'), solto: a.tranca(240, 100, 246, 226, 14, 7.6) + P('M238 226h16l3 36l-11-7l-11 7Z', '#c4233f', 'stroke="#4f0f1c" stroke-width="1.4" stroke-linejoin="round"') + S('M242 234h8M242 241h8', 2, '#f5c400') + E(246, 226, 7, 5, '#9b1228', 'stroke="#4f0f1c" stroke-width="1.2"')}; },
  coroa: function (a) { var s = ''; for (var i = 0; i <= 12; i++) { var t = Math.PI * (1 + i / 12), x = 200 + Math.cos(t) * 43, y = 76 + Math.sin(t) * 42; s += '<g transform="rotate(' + n(t * 180 / Math.PI + 90 + (i % 2 ? 22 : -22)) + ' ' + n(x) + ' ' + n(y) + ')">' + E(x, y, 9.5, 7, a.F, 'stroke="' + a.li + '" stroke-width="1.4"') + S('M' + n(x - 6) + ' ' + n(y) + 'q6-4 12 0', 1.2, a.luz, .7) + '</g>'; } return {frente: a.M('M156 106C148 58 168 40 200 40C232 40 252 58 244 106C242 92 239 84 232 78C220 66 206 70 190 58C184 70 174 74 167 80C161 86 158 94 156 106Z') + a.fios('M190 58Q188 50 192 44M176 66Q172 58 178 48M216 66Q222 58 216 48') + s}; },
  trancasFio: function (a) {                                      /* mechas enroladas em linha, juntas no alto da cabeça */
    var s = '', f = ''; [-46, 46, -36, 36, -22, 22, -8, 8].forEach(function (x, i) { var y = [92, 72, 54, 46][i >> 1], d = 'M' + (200 + x * .92) + ' ' + y + 'Q' + n(200 + x * 1.75) + ' ' + n(y - 58) + ' ' + n(200 + x * .16) + ' 4'; var m = S(d, 11.5, a.li) + S(d, 9, a.cor) + S(d, 9, a.luz, .9, 'stroke-dasharray="1.2 5"') + S(d, 9, '#f5c400', 1, 'stroke-dasharray="3 27"'); if (i < 4) s += m; else f += m; });
    return {tras: s, frente: a.M(CALOTA) + a.fios('M200 38V64M180 42Q178 54 174 70M220 42Q222 54 226 70') + f + a.atras(E(200, 2, 13, 11, a.F, 'stroke="' + a.li + '" stroke-width="1.6"') + S('M188 6Q200 12 212 6', 4, '#c4233f'))};
  },
  ondasPescoco: function (a) { return {tras: a.M('M154 84C136 108 144 130 138 148C146 166 162 158 170 170Q184 162 200 170Q216 162 230 170C238 158 254 166 262 148C256 130 264 108 246 84Z') + a.fios('M150 112q-8 18 0 36M250 112q8 18 0 36M176 150q-2 10 2 16M224 150q2 10-2 16', .5), frente: a.M('M155 112C138 78 150 32 200 30C250 32 262 78 245 112C243 98 240 88 234 80C222 74 210 74 200 60C190 74 178 74 166 80C160 88 157 98 155 112Z') + a.fios('M200 60Q184 48 164 62M200 60Q216 48 236 62M160 92Q148 76 156 58M240 92Q252 76 244 58')}; },
  lisoTras: function (a) { return {tras: a.M('M154 88C142 130 146 190 142 252Q170 264 200 254Q230 264 258 252C254 190 258 130 246 88Z') + a.fios('M152 140q-3 60-3 104M248 140q3 60 3 104M166 160v88M234 160v88', .4), lado: 'atras', solto: a.M('M200 38C166 36 150 62 153 98C152 112 154 122 158 132C164 126 164 112 166 100C168 84 188 74 200 54C212 74 232 84 234 100C236 112 236 126 242 132C246 122 248 112 247 98C250 62 234 36 200 38Z') + a.fios('M186 48Q164 62 160 92M214 48Q236 62 240 92') + espelho(E(240, 100, 4, 5, '#f5c400', 'stroke="#7a5600" stroke-width="1"'))}; }
};
cabelo = function (T, id, cor, pele) {
  if (!CABELO_LOJA[id]) return cabeloBase(T, id, cor, pele);
  var li = esc(cor, .55), luz = cla(cor, .3), F = T.lin(160, 30, 245, 150, [[0, cla(cor, .16)], [.5, cor], [1, esc(cor, .3)]]);
  var a = {T: T, cor: cor, li: li, luz: luz, F: F, pele: pele, M: function (d) { return P(d, F, 'stroke="' + li + '" stroke-width="1.6" stroke-linejoin="round"'); }, fios: function (d, op) { return S(d, 1.7, luz, op || .65); }, atras: function (x) { return T.diag ? '<g transform="translate(-24 3)">' + x + '</g>' : x; },
    tranca: function (x0, y0, x1, y1, k, r) { var s = '', l = ''; for (var i = 0; i < k; i++) { var t = i / (k - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; s += conta(x, y, r, r * 1.25); l += 'M' + n(x - r * .6) + ' ' + n(y - 2) + 'q' + n(r * .6) + ' 4 ' + n(r * 1.1) + ' 0'; } return '<g fill="' + cor + '" stroke="' + li + '" stroke-width="1.3">' + s + '</g>' + S(l, 1.1, luz, .6); }};
  var r = CABELO_LOJA[id](a);
  return {tras: r.tras || '', frente: r.frente || '', solto: r.solto || '', lado: r.lado || 'cheio', F: F, li: li, cor: cor};
};

/* ================================================================ barbas */
var barbaBase = barba;
var ALTO_BARBA = 'M155 92C157 112 164 123 176 124C185 125 190 121 200 122C210 121 215 125 224 124C236 123 243 112 245 92';
var BARBA_LOJA = {
  profeta: {d: ALTO_BARBA + 'C258 102 262 118 256 128C268 142 262 162 250 166C250 184 234 196 222 194C214 206 186 206 178 194C166 196 150 184 150 166C138 162 132 142 144 128C138 118 142 102 155 92Z', k: 190, y: 204, big: 10, escuro: .62},
  patriarca: {d: ALTO_BARBA + 'C252 112 252 128 246 142C250 160 240 182 226 196C218 212 208 216 200 208C192 216 182 212 174 196C160 182 150 160 154 142C148 128 148 112 155 92Z', k: 170, y: 212, big: 8, meio: 1},
  selvagem: {d: ALTO_BARBA + 'C264 104 256 120 266 132C258 140 266 158 252 164C256 180 238 180 236 190C224 188 222 204 210 198C204 210 192 208 190 198C178 204 176 188 164 190C162 180 144 180 148 164C134 158 142 140 134 132C144 120 136 104 155 92Z', k: 200, y: 200, big: 11},
  ponta: {d: 'M183 139Q200 146 217 139C220 150 214 158 209 163Q200 174 191 163C186 158 180 150 183 139Z', k: 40, y: 164, big: 2, a: 16, y0: 144},
  fiapo: {d: 'M189 143Q200 147 211 143C213 156 208 172 204 190Q200 200 197 190C192 172 187 156 189 143Z', k: 26, y: 188, big: -2, a: 8, y0: 146},
  serrana: {d: ALTO_BARBA + 'C250 110 250 126 244 138C246 150 236 158 228 158C228 172 214 178 208 172C204 184 194 184 192 172C186 178 172 172 172 158C164 158 154 150 156 138C150 126 150 110 155 92Z', k: 130, y: 172, big: 6}
};
barba = function (T, id, R, cor) {
  var q = BARBA_LOJA[id]; if (!q) return barbaBase(T, id, R, cor);
  var li = esc(cor, .45), sx = n(R.w / 42 * 100) / 100, dy = R.q - 149, r = semente(11), t = '', a = q.a || 52, y0 = q.y0 || 126, k = q.big;
  for (var i = 0; i < q.k; i++) t += 'M' + n(200 - a + r() * 2 * a) + ' ' + n(y0 + r() * (q.y - y0)) + 'q1.500 3 .5 7';
  var cb = q.escuro ? mix(cor, '#2a1e1c', q.escuro) : cor;
  var bg = P('M200 125C192 121 ' + (188 - k) + ' 122 ' + (184 - k) + ' ' + (132 + Math.max(0, k * .4)) + 'C190 130 195 131 200 129C205 131 210 130 ' + (216 + k) + ' ' + (132 + Math.max(0, k * .4)) + 'C' + (212 + k) + ' 122 208 121 200 125Z', cb, 'stroke="' + esc(cb, .45) + '" stroke-width="1.4" stroke-linejoin="round"');
  function esq(x) { return '<g transform="translate(200 ' + dy + ') scale(' + sx + ' 1) translate(-200 0)">' + x + '</g>'; }
  return {baixo: esq(P(q.d, cor, 'stroke="' + li + '" stroke-width="1.500" stroke-linejoin="round"') + '<g ' + T.clip(q.d) + '>' + S(t, 1.200, cla(cor, .45), .6) + S(t, 1.200, esc(cor, .35), .35, 'transform="translate(3 4)"') + '</g>' + (q.meio ? S('M200 160V204', 2, li, .6) : '')), bigode: esq(bg)};
};

/* ================================================================ chapéus */
CHAPEUS.nonLa = {aba: 70, d: function (T, c) {
  var li = esc(c, .45), t = '', i;
  for (i = 0; i < 7; i++) { var y = 4 + i * 11, w = (y + 26) * .83; t += 'M' + n(200 - w) + ' ' + y + 'Q200 ' + n(y + w * .2) + ' ' + n(200 + w) + ' ' + y; }
  return S('M156 76Q160 142 186 158M244 76Q240 142 214 158', 3, '#c4233f') + '<g transform="translate(0 -9)">' + peca(T, 'M200 -26Q206 -26 210 -18L290 74Q282 90 200 92Q118 90 110 74L190 -18Q194 -26 200 -26Z', c, {sw: 8, dentro: S(t, 1.3, li, .65) + S('M200 -24L148 88M200 -24L174 91M200 -24V92M200 -24L226 91M200 -24L252 88', 1, li, .5)}) + S('M112 76Q120 88 200 90Q280 88 288 76', 3, esc(c, .25)) + '</g>';
}};
CHAPEUS.boneOperario = {aba: 66, d: function (T, c) {
  return peca(T, 'M150 66C138 50 156 30 200 28C246 28 264 46 252 66Q200 52 150 66Z', c, {sw: 6}) + S('M158 50Q200 34 246 48', 1.3, esc(c, .5), .8) + P('M156 62Q200 48 246 62L245 74Q200 60 157 74Z', esc(c, .3), 'stroke="' + esc(c, .7) + '" stroke-width="1.4"') + peca(T, 'M160 73Q200 58 242 73Q250 88 232 90Q200 78 170 90Q152 88 160 73Z', esc(c, .45), {sw: 5}) + S('M168 82Q200 70 234 82', 1.4, cla(c, .45), .6) + E(162, 70, 2.4, 2.4, '#e8c35a') + E(240, 70, 2.4, 2.4, '#e8c35a');
}};
CHAPEUS.ushanka = {aba: 70, d: function (T, c) {
  var pelo = cla(c, .18), s = peca(T, 'M156 66C152 26 172 12 200 12C228 12 248 26 244 66Z', c), i, r = semente(8), t = '';
  var testa = 'M150 74C146 48 156 38 168 40Q200 28 232 40C244 38 254 48 250 74Q200 60 150 74Z', orelha = 'M242 44C256 40 262 54 260 70C258 84 250 88 244 82Z';
  for (i = 0; i < 90; i++) t += 'M' + n(150 + r() * 100) + ' ' + n(36 + r() * 36) + 'q1.500 2 .5 5';
  s += espelho(peca(T, orelha, pelo, {sw: 5}) + S('M248 52q4 10 2 22M254 52q4 8 2 18', 1.3, esc(c, .4), .7));
  return s + peca(T, testa, pelo, {sw: 6, dentro: S(t, 1.4, cla(c, .55), .8)}) + est(200, 50, 11, '#c4233f', 'stroke="#f5c400" stroke-width="1.8" stroke-linejoin="round"') + S('M186 12Q200 6 214 12', 3, esc(c, .35));
}};
CHAPEUS.lencoNuca = {aba: 0, d: function (T, c) {
  var li = esc(c, .65);
  return P('M242 96C254 104 262 122 258 140L246 132L240 146C236 128 236 110 242 96Z', esc(c, .12), 'stroke="' + li + '" stroke-width="1.500" stroke-linejoin="round"') + peca(T, 'M153 98C140 50 162 24 200 24C238 24 260 50 247 98C245 84 240 74 232 68C222 60 212 57 200 57C188 57 178 60 168 68C160 74 155 84 153 98Z', c, {sw: 7}) + S('M166 66Q180 52 200 51Q220 52 234 66', 3, cla(c, .3), .8) + S('M176 34Q160 48 157 76M224 34Q240 48 243 76M200 27Q198 38 200 48', 1.4, li, .6) + E(245, 98, 6.500, 7, c, 'stroke="' + li + '" stroke-width="1.4"');
}};
CHAPEUS.boinaEstrela = {aba: 64, d: function (T, c) {
  return peca(T, 'M154 72C132 66 138 34 178 24C222 12 272 28 268 54C266 66 250 68 246 72Q200 56 154 72Z', c, {sw: 7}) + S('M154 72Q200 56 246 72', 6, esc(c, .5)) + S('M160 52Q190 34 240 34', 2, cla(c, .35), .5) + est(200, 48, 11.500, '#f5c400', 'stroke="#7a5600" stroke-width="1.3" stroke-linejoin="round"');
}};
CHAPEUS.boinaFaso = {aba: 64, d: function (T, c) {
  return peca(T, 'M156 72C146 62 142 40 162 28C192 12 250 16 264 40C274 60 262 82 250 84Q248 74 244 70Q200 56 156 72Z', c, {sw: 7}) + S('M156 72Q200 55 244 70', 6.500, '#1c1214') + S('M172 38Q200 26 236 32', 2, cla(c, .4), .5) + est(182, 48, 10.500, '#f5c400', 'stroke="#7a5600" stroke-width="1.3" stroke-linejoin="round"');
}};
CHAPEUS.bonePano = {aba: 67, d: function (T, c) {
  return peca(T, 'M152 66C144 44 160 26 200 25C240 26 256 44 248 66Q200 52 152 66Z', c, {sw: 6}) + S('M200 26V50M172 31Q164 42 163 58M228 31Q236 42 237 58', 1.2, esc(c, .5), .7) + P('M153 62Q200 47 247 62L246 76Q200 61 154 76Z', cla(c, .06), 'stroke="' + esc(c, .68) + '" stroke-width="1.500"') + peca(T, 'M158 75Q200 60 242 75Q250 87 234 90Q200 76 166 90Q150 87 158 75Z', esc(c, .12), {sw: 5}) + S('M168 83Q200 71 232 83', 1.200, cla(c, .4), .7) + est(200, 60, 8.500, '#c4233f', 'stroke="#f5c400" stroke-width="1.200" stroke-linejoin="round"');
}};
CHAPEUS.qeleshe = {aba: 60, d: function (T, c) {
  return peca(T, 'M158 68C156 24 176 6 200 6C224 6 244 24 242 68Q200 54 158 68Z', c, {sw: 8}) + S('M160 62Q200 48 240 62', 1.400, esc(c, .3), .6) + S('M174 24Q184 14 196 13', 4, '#fff', .7);
}};
CHAPEUS.yarey = {aba: 70, d: function (T, c) {
  var li = esc(c, .5), t = '', f = '', i;
  for (i = 0; i <= 26; i++) { var a = Math.PI * i / 26, x = 200 - Math.cos(a) * 92, y = 74 + Math.sin(a) * 15; f += 'M' + n(x) + ' ' + n(y) + 'l' + n(-Math.cos(a) * (8 + i % 3 * 3)) + ' ' + (3 + i % 2 * 3); }
  for (i = 0; i < 5; i++) t += 'M156 ' + (30 + i * 8) + 'Q200 ' + (37 + i * 8) + ' 244 ' + (30 + i * 8);
  return S(f, 2.400, c) + peca(T, 'M108 72Q150 52 200 54Q250 52 292 72Q268 90 200 88Q132 90 108 72Z', c, {sw: 7, dentro: S('M120 74Q200 58 280 74M132 80Q200 66 268 80M150 66Q200 58 250 66', 1.200, li, .6)}) + peca(T, 'M160 68C156 32 168 20 184 24Q200 30 216 24C232 20 244 32 240 68Q200 78 160 68Z', c, {sw: 6, dentro: S(t, 1.200, li, .6)}) + P('M159 56Q200 66 241 56L241 67Q200 77 159 67Z', '#1f5f9e', 'stroke="#12304f" stroke-width="1.200"');
}};
CHAPEUS.abaLarga = {aba: 68, d: function (T, c) {
  return peca(T, 'M96 66Q104 50 150 58Q200 66 250 58Q296 50 304 66Q276 90 200 90Q124 90 96 66Z', c, {sw: 8}) + S('M108 66Q200 92 292 66', 1.500, cla(c, .35), .6) + peca(T, 'M156 70C150 22 170 4 190 10Q200 16 210 10C230 4 250 22 244 70Q200 82 156 70Z', c, {sw: 7}) + S('M200 16Q198 30 200 42M176 14Q170 28 172 40M224 14Q230 28 228 40', 1.500, esc(c, .5), .7) + P('M155 56Q200 68 245 56L245 69Q200 82 155 69Z', '#3a2418', 'stroke="#1b0a10" stroke-width="1.200"');
}};
CHAPEUS.chapeuRosa = {aba: 58, d: function (T, c) {
  return peca(T, 'M104 60Q120 38 160 44Q200 50 240 40Q286 32 298 52Q290 78 200 80Q116 82 104 60Z', c, {sw: 8}) + S('M116 62Q200 80 288 54', 1.500, cla(c, .4), .5) + peca(T, 'M156 56C156 24 168 14 200 13C232 12 246 22 246 52Q200 66 156 56Z', c, {sw: 7}) + P('M155 44Q200 54 246 41L247 53Q200 67 156 57Z', '#9b1228', 'stroke="#4f0f1c" stroke-width="1.300"') + folha(236, 46, 1.500, -30) + folha(246, 52, 1.400, 40) + florzinha(238, 44, 2, '#e0568c', '#f5c400') + florzinha(222, 50, 1.500, '#fff3bd', '#e96a2c') + florzinha(252, 38, 1.300, '#c4233f', '#f5c400');
}};
CHAPEUS.lencoFaso = {aba: 70, d: function (T, c) {
  var e = listrasFaso(T, c), li = esc(c, .6), d = 'M153 82C134 60 138 22 168 8Q186 -8 206 -2Q232 -10 244 10C268 26 264 62 247 82Q200 60 153 82Z';
  return peca(T, 'M226 14C236 -14 262 -26 280 -14C278 8 262 26 238 30Z', c, {sw: 6, dentro: estampado(e, 'M200 -40H300V60H200Z')}) + peca(T, d, c, {sw: 8, dentro: estampado(e, 'M120 -20H280V90H120Z')}) + S('M156 72Q176 34 236 18M160 46Q184 14 224 4M246 74Q232 40 188 22', 2, li, .8) + S('M153 82Q200 60 247 82', 6, '#f5c400') + S('M156 80Q200 60 244 80', 2.400, li, 1, 'stroke-dasharray="1 6"');
}};
CHAPEUS.mariposa = {aba: 0, d: function (T, c) { return folha(240, 70, 1.300, 20) + folha(228, 76, 1.100, 160) + florBranca(236, 64, 1.250, '#f5e28a', 5) + florBranca(224, 54, .7, '#f5e28a', 5); }};
CHAPEUS.magnolia = {aba: 0, d: function (T, c) { return folha(242, 74, 1.400, 30) + folha(226, 78, 1.200, 150) + florBranca(236, 66, 1.350, '#c4233f', 7); }};
CHAPEUS.lotusCabelo = {aba: 0, d: function (T, c) { return folha(242, 72, 1.200, 30) + '<g transform="rotate(24 236 72)">' + lotus(236, 74, 1.350, c) + '</g>'; }};
CHAPEUS.verdeBone = {aba: 68, d: function (T, c) {
  return peca(T, 'M154 62C152 34 168 30 200 29C232 30 248 34 246 62Q200 50 154 62Z', c, {sw: 6}) + S('M157 38Q200 26 243 38', 1.500, esc(c, .5), .8) + P('M154 58Q200 45 246 58L246 75Q200 61 154 75Z', esc(c, .1), 'stroke="' + esc(c, .68) + '" stroke-width="1.500"') + peca(T, 'M156 73Q200 58 244 73Q252 88 234 91Q200 77 166 91Q148 88 156 73Z', esc(c, .2), {sw: 5}) + S('M168 84Q200 72 232 84', 1.200, cla(c, .4), .7);
}};
CHAPEUS.feltroEpoca = {aba: 64, d: function (T, c) {
  return peca(T, 'M116 62Q140 46 200 54Q260 46 284 62Q264 86 200 82Q136 86 116 62Z', c, {sw: 7}) + S('M130 66Q200 84 270 66', 1.400, cla(c, .4), .5) + peca(T, 'M158 66C154 26 170 14 188 16Q200 22 212 16C230 14 246 26 242 66Q200 76 158 66Z', c, {sw: 7}) + P('M157 52Q200 62 243 52L243 65Q200 75 157 65Z', esc(c, .55), 'stroke="#1b0a10" stroke-width="1.200"');
}};

/* ================================================================ pescoço, peito, olhos */
PESCOCO.khanRan = function (T, g, c) {
  var w = g.pesc + 6, v = xadrezVichy(T, c), li = esc(c, .6), x = 200 + w * .55;
  function pano(d) { return peca(T, d, '#f4f0f5', {sw: 5, linha: li, dentro: estampado(v, 'M120 130H280V290H120Z')}); }
  return pano('M' + n(x - 12) + ' 168L' + n(x - 15) + ' 262H' + n(x + 8) + 'L' + n(x + 11) + ' 168Z') + S('M' + n(x - 13) + ' 263v9m6-9v9m6-9v9m6-9v9', 2, c) + pano('M' + n(200 - w * .5 - 12) + ' 168L' + n(200 - w * .5 - 16) + ' 234H' + n(200 - w * .5 + 6) + 'L' + n(200 - w * .5 + 11) + ' 168Z') + pano('M' + n(200 - w) + ' 146Q200 163 ' + n(200 + w) + ' 146L' + n(200 + w + 6) + ' 168Q200 198 ' + n(200 - w - 6) + ' 168Z') + S('M' + n(200 - w - 2) + ' 158Q200 180 ' + n(200 + w + 2) + ' 158', 1.500, li, .7);
};
PESCOCO.plastrao = function (T, g, c) { var w = g.pesc + 1; return P('M' + n(200 - w - 1) + ' 144Q200 152 ' + n(200 + w + 1) + ' 144L' + n(200 + w + 2) + ' 166Q200 178 ' + n(200 - w - 2) + ' 166Z', '#fff6e6', 'stroke="#8a7a6a" stroke-width="1.400"') + peca(T, 'M' + n(200 - w - 1) + ' 155Q200 164 ' + n(200 + w + 1) + ' 155V166Q200 178 ' + n(200 - w - 1) + ' 166Z', c, {sw: 4}) + peca(T, 'M191 168L176 182Q178 192 190 188L200 180L210 188Q222 192 224 182L209 168Z', c, {sw: 5}) + peca(T, 'M193 180L184 224L200 232L216 224L207 180Z', c, {sw: 5}) + E(200, 176, 7, 6.500, cla(c, .1), 'stroke="' + esc(c, .7) + '" stroke-width="1.300"') + E(200, 202, 3, 3, '#e8b423', 'stroke="#7a5600" stroke-width="1"'); };
PESCOCO.lavaliere = function (T, g, c) { var w = g.pesc + 1; return P('M' + n(200 - w - 1) + ' 146Q200 154 ' + n(200 + w + 1) + ' 146L' + n(200 + w + 6) + ' 170L200 176L' + n(200 - w - 6) + ' 170Z', '#fff6e6', 'stroke="#8a7a6a" stroke-width="1.400"') + espelho(peca(T, 'M200 176C214 158 236 162 238 176C236 190 214 194 200 180Z', c, {sw: 5}) + peca(T, 'M202 180Q216 204 224 232L210 236Q206 206 199 184Z', c, {sw: 5}) + S('M206 178Q220 172 230 176', 1.300, cla(c, .4), .7)) + E(200, 178, 6.500, 6.500, esc(c, .12), 'stroke="' + esc(c, .7) + '" stroke-width="1.300"'); };
PESCOCO.lencoPioneiro = function (T, g, c) { var w = g.pesc + 4; return espelho(peca(T, 'M200 186Q214 210 220 250L206 244Q202 214 197 192Z', c, {sw: 5})) + espelho(peca(T, 'M200 188Q' + n(200 + w * .8) + ' 176 ' + n(200 + w) + ' 150L' + n(200 + w + 12) + ' 172Q' + n(200 + w * .6) + ' 194 200 198Z', c, {sw: 5})) + E(200, 190, 7, 7, cla(c, .1), 'stroke="' + esc(c, .65) + '" stroke-width="1.400"') + S('M' + n(200 - w - 6) + ' 170Q' + n(200 - w * .4) + ' 188 194 190', 2.400, '#f5c400', .9); };
PESCOCO.contasFaso = function (T, g, c) { var s = '', cs = ['#c4233f', '#f5c400', '#1a8d4f']; [0, 1, 2].forEach(function (f) { var k = g.pesc + 6 + f * 5; for (var i = 0; i <= 12 + f * 2; i++) { var a = Math.PI * i / (12 + f * 2); s += E(200 - Math.cos(a) * k, 162 + Math.sin(a) * (28 + f * 13), 3.600, 3.600, cs[f], 'stroke="' + esc(cs[f], .6) + '" stroke-width=".9"'); } }); return s; };

PEITO.brocheEstrela = function (T, g, c, x) { return est(+x, 222, 12, c, 'stroke="#f5c400" stroke-width="2" stroke-linejoin="round"') + E(+x, 222, 2.600, 2.600, '#f5c400'); };
PEITO.brocheLotus = function (T, g, c, x) { return E(+x, 222, 13, 13, '#fff6e6', 'stroke="#f5c400" stroke-width="2"') + lotus(+x, 230, .72, c); };
PEITO.brocheMagnolia = function (T, g, c, x) { return folha(+x + 4, 230, 1, 30) + florBranca(+x, 222, .85, '#c4233f', 7); };
PEITO.monoculo = function (T, g, c, x) { return S('M' + n(+x - 16) + ' 176Q' + n(+x + 8) + ' 200 ' + x + ' 224', 1.800, '#1c1214') + E(+x, 234, 10, 10, '#dff1f7', 'fill-opacity=".75" stroke="' + c + '" stroke-width="2.600"') + S('M' + n(+x - 4) + ' 236l5-7', 2, '#ffffff', .9); };
PEITO.brocheGato = function (T, g, c, x) { x = +x; return E(x, 222, 13, 13, '#fff3bd', 'stroke="#9b1228" stroke-width="2"') + P('M' + (x - 8) + ' 212l5 4q3-1 6 0l5-4q2 8 1 12q-2 8-9 8t-9-8q-1-4 1-12Z', '#1c1214') + E(x - 3.500, 222, 1.500, 1.900, '#f5c400') + E(x + 3.500, 222, 1.500, 1.900, '#f5c400'); };
PEITO.brocheAguia = function (T, g, c, x) { x = +x; return E(x, 222, 13, 13, '#c4233f', 'stroke="#f5c400" stroke-width="2"') + '<g transform="translate(' + x + ' 222) scale(.2)">' + AGUIA + '</g>'; };
PEITO.brocheMaos = function (T, g, c, x) { x = +x; return E(x, 222, 13, 13, '#c4233f', 'stroke="#f5c400" stroke-width="2"') + P('M' + (x - 11) + ' 219l6-2 7 3 7-3 2 1-1 8-6 2-5 3-5-2-6-1Z', '#fff3bd', 'stroke="#7a4a20" stroke-width="1"') + S('M' + (x - 2) + ' 220q-3 5 2 5l6 2', 1.200, '#7a4a20'); };
/* águia de duas cabeças, desenho próprio, centrada em (0,0), ~100 de lado */
var AGUIA = (function () { var m = 'M0 -30C6 -34 10 -46 22 -48C30 -49 34 -44 40 -44L30 -38C32 -32 26 -28 20 -26C34 -30 46 -34 56 -30L48 -24L58 -18L48 -13L56 -5L45 -3L50 7L38 7L40 17L28 13L26 22C24 28 20 30 16 34L26 40L18 42L20 50L10 44L6 52L0 44Z'; return '<path d="' + m + '" fill="#1c1214"/><path d="' + m + '" fill="#1c1214" transform="scale(-1 1)"/><path d="M24 -42h.1M-24 -42h.1" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'; })();

var oculosBase = oculos;
oculos = function (id, R, c, semHaste) {
  if (id !== 'pincenez' && id !== 'aroFino') return oculosBase(id, R, c, semHaste);
  var dx = R.olho[0], x0 = 200 - dx, y = OY, r = id === 'pincenez' ? 11.500 : 14, ar = esc(c, .2);
  function um(x) { return E(x, y, r, r, '#dff1f7', 'fill-opacity=".22" stroke="' + ar + '" stroke-width="' + (id === 'pincenez' ? 2.200 : 1.900) + '"') + S('M' + n(x - 6) + ' ' + (y - 3) + 'l4-5', 1.600, '#fff', .7); }
  return um(x0) + um(200 + dx) + S('M' + n(x0 + r) + ' ' + (y - 3) + 'Q200 ' + (y - 9) + ' ' + n(200 + dx - r) + ' ' + (y - 3), 2.200, ar) + (id === 'pincenez' ? S('M' + n(200 + dx + r) + ' ' + (y + 2) + 'Q' + n(200 + R.w + 6) + ' ' + (y + 30) + ' ' + n(200 + R.w - 4) + ' 150', 1.300, ar) : semHaste ? '' : espelho(S('M' + n(200 + dx + r) + ' ' + (y - 3) + 'L' + (200 + R.w) + ' ' + (y - 5), 2, ar)));
};

/* ================================================================ na mão: (0,0) = meio da mão fechada; +x = lado de fora */
NA_MAO.lampiao = {l: 1, d: function (T, c) { return S('M-10 12Q0 -10 10 12', 3, '#4a4452') + P('M-11 10H11L14 18H-14Z', c, 'stroke="#2b0a14" stroke-width="1.500"') + P('M-13 18H13Q20 38 13 58H-13Q-20 38 -13 18Z', '#fff3bd', 'fill-opacity=".85" stroke="#2b0a14" stroke-width="1.500"') + P('M0 26C8 38 8 44 0 50C-8 44 -8 38 0 26Z', '#e96a2c') + P('M0 34C4 41 4 45 0 49C-4 45 -4 41 0 34Z', '#f5c400') + S('M-14 18V58M14 18V58', 2.400, '#4a4452') + peca(T, 'M-15 58H15L18 74H-18Z', c, {sw: 5}) + E(9, 66, 3.400, 3.400, '#e8c35a', 'stroke="#2b0a14" stroke-width="1"') + S('M-8 24q-4 14 0 28', 3, '#fff', .6); }};
NA_MAO.lapisGigante = {l: 1, d: function (T, c) { return '<g transform="rotate(7)">' + peca(T, 'M-8 -96H12V104H-8Z', c, {sw: 5}) + S('M-1.500 -96V104M5.500 -96V104', 1.500, esc(c, .4), .8) + P('M-8 -96L2 -132L12 -96Z', '#f1d3a6', 'stroke="#4a2f1c" stroke-width="1.500" stroke-linejoin="round"') + P('M-1.400 -119L2 -132L5.400 -119Z', '#1c1214') + P('M-8 104H12V113H-8Z', '#c9ccd4', 'stroke="#2b0a14" stroke-width="1.300"') + P('M-8 113H12V126Q2 131 -8 126Z', '#e0568c', 'stroke="#7a2a5a" stroke-width="1.300"') + '</g>'; }};
NA_MAO.violao = {l: 1, d: function (T, c) { return '<g transform="rotate(-6)">' + peca(T, 'M0 30C16 28 26 40 20 56C18 64 20 68 26 76C38 96 26 122 0 122C-26 122 -38 96 -26 76C-20 68 -18 64 -20 56C-26 40 -16 28 0 30Z', c, {sw: 7}) + E(0, 74, 9, 9, '#2b0a14', 'stroke="#f5c400" stroke-width="2"') + P('M-12 98H12V104H-12Z', '#3a2418') + P('M-5 -74H5V66H-5Z', '#3a2418', 'stroke="#1b0a10" stroke-width="1.300"') + S('M-5 -50H5M-5 -34H5M-5 22H5M-5 38H5', 1.300, '#c9ccd4') + peca(T, 'M-8 -100H8L6 -72H-6Z', '#6b3f25', {sw: 4}) + S('M-11 -94h4M-11 -84h4M7 -94h4M7 -84h4', 3, '#e8c35a') + S('M-3 -72V100M0 -72V100M3 -72V100', .7, '#fff6e6', .9) + '</g>'; }};
NA_MAO.muda = {l: 1, d: function (T, c) { return S('M8 4Q8 -34 12 -58', 4.600, '#4a2a18') + S('M8 4Q8 -34 12 -58', 2.600, '#8a5a30') + [[10, -20, 1.800, -30], [8, -26, 1.700, 200], [11, -40, 1.900, -40], [10, -44, 1.700, 215], [12, -56, 2, -80], [12, -56, 1.700, -20], [12, -56, 1.700, 220]].map(function (q) { return '<g transform="translate(' + q[0] + ' ' + q[1] + ')">' + folha(0, 0, q[2], q[3]) + '</g>'; }).join('') + peca(T, 'M-8 0H26L22 36H-4Z', c, {sw: 5}) + peca(T, 'M-11 -5H29V4H-11Z', cla(c, .1), {sw: 4}); }};
NA_MAO.canecaEsmalte = {l: 1, d: function (T, c) { return S('M8 -5Q-3 -4 -2 3Q-1 10 9 9', 4.600, '#1f3f6e') + S('M8 -5Q-3 -4 -2 3Q-1 10 9 9', 2.400, '#f4f0f5') + peca(T, 'M7 -18H38V16Q22 21 7 16Z', '#f4f0f5', {sw: 5}) + E(22.500, -18, 15.500, 4.600, '#1f3f6e') + E(22.500, -18, 12.500, 3.200, '#6b3f25') + S('M7 15Q22 21 38 15', 3, '#1f3f6e') + est(22.500, -1, 8, c, 'stroke="#7a1020" stroke-width=".8"') + S('M12 11H33', 2, c); }};
NA_MAO.copoCha = {l: 1, d: function (T, c) { return P('M8 -22H34L32 14H10Z', '#c9772c', 'fill-opacity=".85" stroke="#4a2f1c" stroke-width="1.300"') + E(21, -22, 13, 3.600, '#e8a24c', 'stroke="#4a2f1c" stroke-width="1.200"') + S('M8 -4Q-4 -4 -3 4Q-2 12 10 11', 4.400, '#4a4452') + S('M8 -4Q-4 -4 -3 4Q-2 12 10 11', 2.200, c) + P('M8 -8H34L32 15Q21 19 10 15Z', c, 'stroke="#4a4452" stroke-width="1.400"') + S('M12 -3l4 7 4-7 4 7 4-7 3 6M12 10H31', 1.400, '#4a4452') + S('M16 -30q-4-5 0-10M26 -30q-4-5 0-10', 2, '#fff', .8); }};
NA_MAO.cadernos = {d: function (T, c) { return '<g transform="rotate(-5)">' + ['#6b3f25', '#1d3557', c].map(function (k, i) { return '<g transform="translate(' + (6 - i * 5) + ' ' + (-8 + i * 5) + ') rotate(' + (6 - i * 5) + ')">' + peca(T, 'M-18 -8H18V42H-18Z', k, {sw: 5}) + P('M-18 -8H-10V42H-18Z', esc(k, .45)) + '</g>'; }).join('') + P('M-12 8H16V22H-12Z', '#fff6e6', 'stroke="#4a3a2a" stroke-width="1"') + S('M-8 13H12M-8 18H6', 1.500, '#4a3a2a') + '</g>'; }};
NA_MAO.herbario = {d: function (T, c) { return '<g transform="rotate(-7)">' + peca(T, 'M-26 -16H24V48H-26Z', c, {sw: 6}) + P('M-21 -11H19V43H-21Z', '#fff6e6', 'stroke="#8a7a5a" stroke-width="1.200"') + S('M-1 38Q-4 14 2 -2', 2.200, '#2f7a45') + folha(-2, 26, 1.100, 200) + folha(-1, 20, 1.100, -20) + folha(-1, 10, .9, 200) + florzinha(2, -3, 1.500, '#e0568c') + S('M-15 38H-7', 1.500, '#8a7a5a') + '</g>'; }};
NA_MAO.livroGrosso = {d: function (T, c) { return '<g transform="rotate(-6)">' + P('M-15 -14H24V46H-15Z', '#fff6e6', 'stroke="#4a3a2a" stroke-width="1.300"') + S('M24 -10V45M21 -11V45M18 -12V45', 1, '#b9a98a') + peca(T, 'M-20 -17H18V42H-20Z', c, {sw: 6}) + S('M-14 -17V42', 2, esc(c, .5)) + S('M-20 -6H-14M-20 4H-14M-20 26H-14', 2.400, '#f5c400') + P('M-8 -8H13V20H-8Z', 'none', 'stroke="#f5c400" stroke-width="1.500"') + S('M-4 0H9M-4 6H9M-2 13H7', 2, '#f5c400') + '</g>'; }};
NA_MAO.pincel = {l: 1, d: function (T, c) { return '<g transform="rotate(12)">' + peca(T, 'M-4 -78H6L5 58H-3Z', c, {sw: 4}) + P('M-4 -70H6V-62H-4Z', '#f5c400') + P('M-6 58H8L9 70H-7Z', '#c9ccd4', 'stroke="#2b0a14" stroke-width="1.200"') + P('M-7 70H9C12 84 6 98 1 108C-4 98 -10 84 -7 70Z', '#1c1214', 'stroke="#000" stroke-width="1"') + S('M-2 74Q-5 86 0 98', 1.400, '#8c8490', .8) + S('M1 -78q-6-10 0-16', 2, '#c4233f') + '</g>'; }};
NA_MAO.jornal = {d: function (T, c) { return '<g transform="rotate(-8)">' + peca(T, 'M-22 -14H22V46H-22Z', '#f4ecd8', {sw: 5}) + P('M-18 -9H18V1H-18Z', c) + S('M-13 -4H13', 2.600, '#fff6e6') + S('M-18 8H-2M-18 14H-2M-18 20H-2M-18 26H-2M-18 32H-2M-18 38H-2M3 30H18M3 36H18', 1.500, '#6e6058') + P('M3 7H18V25H3Z', '#b9a98a') + E(10.500, 14, 3, 3.400, '#6e6058') + P('M5 25q5.500-8 11 0Z', '#6e6058') + '</g>'; }};
NA_MAO.cartas = {d: function (T, c) { return [[8, 8], [0, 0], [-7, -7]].map(function (q, i) { return '<g transform="translate(' + (3 - i * 2) + ' ' + (6 + i * 3) + ') rotate(' + q[0] + ')">' + P('M-24 -12H24V20H-24Z', i === 2 ? '#fff6e6' : '#efe2c8', 'stroke="#6b5436" stroke-width="1.300"') + (i === 2 ? S('M-24 -12L0 6L24 -12', 1.400, '#6b5436') + E(0, 6, 5.500, 5.500, c, 'stroke="#4f0f1c" stroke-width="1"') : '') + '</g>'; }).join('') + S('M-24 14L22 5', 2.200, c); }};
NA_MAO.mala = {l: 1, d: function (T, c) { return S('M-11 14V4H11V14', 5, '#3a2418') + S('M-11 14V4H11V14', 2.400, '#8a5a30') + peca(T, 'M-34 14H34Q37 14 37 18V60Q37 64 34 64H-34Q-37 64 -37 60V18Q-37 14 -34 14Z', c, {sw: 7}) + P('M-24 14H-16V64H-24ZM16 14H24V64H16Z', esc(c, .35)) + S('M-23 34h6M17 34h6', 5, '#e8c35a') + P('M-12 26l18-4 4 14-18 4Z', '#fff3bd', 'stroke="#6b5436" stroke-width="1"') + E(8, 50, 7, 5, '#5bb3e0', 'stroke="#12304f" stroke-width="1"') + S('M1 50h14', 1.200, '#12304f'); }};
NA_MAO.urna = {l: 1, d: function (T, c) { return S('M-10 12Q0 -4 10 12', 3.600, '#4a4452') + peca(T, 'M-26 12H28V60H-26Z', c, {sw: 6}) + peca(T, 'M-29 8H31V18H-29Z', cla(c, .12), {sw: 4}) + S('M-8 13H12', 3.400, '#1c1214') + P('M-4 -8L12 -10L13 12L-3 13Z', '#fff6e6', 'stroke="#6b5436" stroke-width="1.200"') + S('M1 0l3 4 6-8', 2, '#c4233f') + E(1, 40, 11, 11, '#fff3bd', 'stroke="#4f0f1c" stroke-width="1.300"') + S('M-5 40l5 5 8-10', 3, '#c4233f'); }};
NA_MAO.lotusMao = {l: -1, d: function (T, c) { return S('M-3 24Q2 -14 14 -44', 4.400, '#17401f') + S('M-3 24Q2 -14 14 -44', 2.600, '#3f9a5a') + '<g transform="rotate(12 14 -44)">' + lotus(14, -42, 2.100, c) + '</g>'; }};

/* ================================================================ de lado (diagonal), para andar */
CALCA_D.risca = {f: 2, b: 3, coxa: function (m, g, c) { return linhaP(m, [[.12, -g.joe * .5], [1, -g.joe * .45]], 1.1, cla(c, .4), .6) + linhaP(m, [[.1, g.joe * .35], [1, g.joe * .3]], 1.1, cla(c, .4), .6); }, canela: function (m, g, c) { return linhaP(m, [[0, -g.joe * .45], [1, -g.tor * .45]], 1.1, cla(c, .4), .6) + linhaP(m, [[0, g.joe * .3], [1, g.tor * .4]], 1.1, cla(c, .4), .6); }};
CALCA_D.tirq = {f: 2.5, b: 2, coxa: function (m, g, c) { return linhaP(m, [[.1, -g.joe * .55], [1, -g.joe * .5]], 4.2, '#1c1214'); }, canela: function (m, g, c) { return linhaP(m, [[0, -g.joe * .5], [.97, -g.tor * .5]], 4.2, '#1c1214') + linhaP(m, [[.95, g.tor + 1], [.95, -g.tor - 1]], 4, '#1c1214'); }};
PASSO_CURTO.push('xhubleta', 'pagne');
var sapatoDBase = sapatoD;
sapatoD = function (T, id, g, c, pele, li, nua) {
  if (!CALCADO_LOJA[id]) return sapatoDBase(T, id, g, c, pele, li, nua);
  var w = g.tor + 7, l = esc(c, .6), W = '#f4f0f5', cz = '#8c8490';
  function sola(cor, h, k) { return P('M' + (-w - 1) + ' -13L' + (-w + 4) + ' -7L2 -1Q' + (w - 6) + ' 3 ' + (w + 9) + ' 1Q' + (w + 16) + ' -1 ' + (w + 16) + ' -7Q' + (w + 19) + ' ' + (h - 2) + ' ' + (w + 9) + ' ' + (h + 1) + 'Q' + (w - 6) + ' ' + (h + 3) + ' 1 ' + (h - 2) + 'L' + (-w + 2) + ' ' + (h - 8) + 'Q' + (-w - 2) + ' ' + (h - 10) + ' ' + (-w - 1) + ' -13Z', cor, 'stroke="' + (k || l) + '" stroke-width="1.5" stroke-linejoin="round"'); }
  if (id === 'pneu') return sapatoDBase(T, 'sandalia', g, c, pele, li, nua) + S('M2 -5Q' + (w - 4) + ' -16 ' + (w + 9) + ' -17M' + (w - 6) + ' -20Q' + (w + 2) + ' -12 ' + (w + 12) + ' -6', 5, c) + sola(c, 6, '#0f0a14') + S('M' + (-w + 5) + ' -5v5M' + (-w + 11) + ' -3v6M2 -0v5M8 2v5M' + (w - 2) + ' 3v5M' + (w + 5) + ' 2v5', 1.8, '#0f0a14');
  if (id === 'feltro') {
    var t = nua ? -92 : -48;
    return peca(T, 'M' + (-w + 3) + ' ' + t + 'H' + (w - 4) + 'C' + (w - 3) + ' -28 ' + (w + 3) + ' -20 ' + (w + 10) + ' -17C' + (w + 20) + ' -10 ' + (w + 18) + ' -1 ' + (w + 9) + ' 2Q' + (w - 6) + ' 4 2 -1L' + (-w + 4) + ' -7Q' + (-w - 1) + ' -9 ' + (-w) + ' -15Z', c, {sw: 6}) + S('M' + (-w + 3) + ' -18Q2 -14 ' + (w + 2) + ' -22', 1.3, esc(c, .5), .7) + sola('#3a2418', 3) +
      (nua ? S('M' + (-w + 4) + ' -84H' + (w - 5), 5, '#9b1228') + S('M' + (-w + 6) + ' -84H' + (w - 7), 2.2, '#fff3bd', 1, 'stroke-dasharray=".5 6"') : '');
  }
  var s = sapatoDBase(T, 'sapatilha', g, c, W, cz, nua).replace(new RegExp('<path[^>]*' + ('M' + (w + 3) + ' -10l7 3').replace(/[.+]/g, '.') + '[^>]*>'), '');
  if (id === 'pano') return s + sola('#fff6e6', 3, '#4a3a2a');
  if (id === 'gomusin') return s + P('M' + (w + 8) + ' -14Q' + (w + 17) + ' -20 ' + (w + 17) + ' -12Q' + (w + 15) + ' -6 ' + (w + 8) + ' -8Z', c, 'stroke="' + l + '" stroke-width="1.6" stroke-linejoin="round"') + E(w + 3, -4, 4, 1.6, '#9b1228');
  for (var i = 0; i < 9; i++) { var a = i * 40 * Math.PI / 180; s += E(w + 8 + Math.cos(a) * 5, -15 + Math.sin(a) * 4.6, 3.4, 3.2, '#1c1214'); }
  return S('M' + (-w + 5) + ' -30H' + (w - 5) + 'M' + (-w + 5) + ' -37H' + (w - 5), 0, 'none') + s + E(w + 8, -15, 4.5, 4.2, '#3b2f3f') + S('M' + (-w + 5) + ' -31H' + (w - 6) + 'M' + (-w + 5) + ' -38H' + (w - 6), 2, '#1c1214', .8);
};

/* ================================================================ registro */
[['blusa', 'kosovorotka aoBaBa guayabera fasoTunica jeogori brigadista blusaRosa camisaAlbanesa camisaEpoca blusaEpoca'], ['paleto', 'zhongshan acolchoada casacoLenin xhamadan verdeOliva coleteEpoca xale'], ['sobretudo', 'sobrecasaca aoDai chima'],
  ['calca', 'xhubleta pagne tirq risca calcaEpoca saiaEpoca'], ['tenis', 'pneu opinga pano feltro gomusin'], ['cabelo', Object.keys(CABELO_LOJA).join(' ')], ['barba', Object.keys(BARBA_LOJA).join(' ')]].forEach(function (q) { SKIN_PECAS[q[0]] = (SKIN_PECAS[q[0]] || []).concat(q[1].split(' ')); });
('nonLa:x:cabeca:#e3c98a|boneOperario:x:cabeca:#3b3540|ushanka:x:cabeca:#7a6a5e|lencoNuca:x:cabeca:#c4233f|boinaEstrela:x:cabeca:#221c28|boinaFaso:x:cabeca:#c4233f|bonePano:x:cabeca:#4a5a78|qeleshe:x:cabeca:#f7f2ea|yarey:x:cabeca:#e8d08e|abaLarga:x:cabeca:#c9a26a|chapeuRosa:x:cabeca:#4a3a52|lencoFaso:x:cabeca:#9b1228|mariposa:x:cabeca:-|magnolia:x:cabeca:-|lotusCabelo:x:cabeca:#e0568c|verdeBone:x:cabeca:#5c6b45|feltroEpoca:x:cabeca:#3a2a24|' +
  'khanRan:x:pescoco:#2a2430|plastrao:x:pescoco:#2a2430|lavaliere:x:pescoco:#2a2430|lencoPioneiro:x:pescoco:#c4233f|contasFaso:x:pescoco:-|' +
  'brocheEstrela:x:peito:#c4233f|brocheLotus:x:peito:#e0568c|brocheMagnolia:x:peito:-|monoculo:x:peito:#e8b423|brocheGato:x:peito:-|brocheAguia:x:peito:-|brocheMaos:x:peito:-|pincenez:x:olhos:#4a4452|aroFino:x:olhos:#4a4452|' +
  'lampiao:x:mao:#c4233f|lapisGigante:x:mao:#f5c400|violao:x:mao:#c9803a|muda:x:mao:#c4784a|canecaEsmalte:x:mao:#c4233f|copoCha:x:mao:#c9ccd4|cadernos:x:mao:#9b1228|herbario:x:mao:#3f5c46|livroGrosso:x:mao:#9b1228|pincel:x:mao:#6b3f25|jornal:x:mao:#c4233f|cartas:x:mao:#c4233f|mala:x:mao:#8a5a30|urna:x:mao:#5a1f82|lotusMao:x:mao:#e0568c').split('|').map(acessorio).forEach(function (a) { ACESSORIO[a.id] = a; });

var Boneco = {CATEGORIAS: CATEGORIAS, SKIN_PECAS: SKIN_PECAS, ACESSORIO: ACESSORIO, LUGARES: LUGARES, SKINS: SKINS, PADRAO: PADRAO, PELES: PELES, VIEWBOX: VIEWBOX, svg: svg, cadeirante: cadeirante, sortear: sortear, migrar: migrar, vestir: vestir};
raiz.Boneco = Boneco;
if (typeof module !== 'undefined' && module.exports) module.exports = Boneco;
})(typeof window !== 'undefined' ? window : globalThis);


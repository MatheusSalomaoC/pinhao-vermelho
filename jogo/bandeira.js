/* Luta de Classes: bandeira do grupo. Modelos, cores e objetos, tudo em SVG (desenho feito de linhas).
   Bandeira = { m: modelo, c: [uma cor por parte], o: [{ i: objeto, c: cor, x, y: posição em %, t: tamanho de 1 a 5 }], p: bandeira pronta da loja (bandeiras.js), que fica no lugar do modelo e das cores } */
var Bandeira = (function () {
  "use strict";
  var L = 300, A = 200;
  var CORES = { vermelho: "#9b1228", rubro: "#d92135", laranja: "#e8721c", amarelo: "#f5c400", creme: "#fff3bd", branco: "#ffffff", verde: "#11663a", folha: "#6fbf4b", ceu: "#5bb3e0", azul: "#1c4f9c", roxo: "#5a1f82", rosa: "#e86a9a", marrom: "#6b3f22", cinza: "#8d8b98", preto: "#1b0a25" };
  var NOMES = { rubro: "vermelho vivo", folha: "verde claro", ceu: "azul claro" };
  var CLARAS = { amarelo: 1, creme: 1, branco: 1, ceu: 1, folha: 1, rosa: 1, laranja: 1 };
  function r(x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; }
  function p(d) { return '<path d="' + d + '"/>'; }
  /* modelo: [nome, [[nome da parte, desenho]...]] */
  var MODELOS = {
    lisa: ["Lisa", [["Fundo", r(0, 0, L, A)]]],
    v2: ["Duas em pé", [["Esquerda", r(0, 0, 150, A)], ["Direita", r(150, 0, 150, A)]]],
    v3: ["Três em pé", [["Esquerda", r(0, 0, 100, A)], ["Meio", r(100, 0, 100, A)], ["Direita", r(200, 0, 100, A)]]],
    h2: ["Duas deitadas", [["Topo", r(0, 0, L, 100)], ["Baixo", r(0, 100, L, 100)]]],
    h3: ["Três deitadas", [["Topo", r(0, 0, L, 67)], ["Meio", r(0, 67, L, 66)], ["Baixo", r(0, 133, L, 67)]]],
    t3: ["Topo e três em pé", [["Topo", r(0, 0, L, 60)], ["Esquerda", r(0, 60, 100, 140)], ["Meio", r(100, 60, 100, 140)], ["Direita", r(200, 60, 100, 140)]]],
    diag: ["Diagonal", [["Topo", p("M0 0H300L0 200z")], ["Baixo", p("M300 0V200H0z")]]],
    faixa: ["Faixa diagonal", [["Topo", p("M0 0H235L0 157z")], ["Faixa", p("M235 0H300V43L65 200H0V157z")], ["Baixo", p("M300 43V200H65z")]]],
    tri: ["Triângulo", [["Topo", r(0, 0, L, 100)], ["Baixo", r(0, 100, L, 100)], ["Triângulo", p("M0 0L140 100L0 200z")]]],
    canto: ["Canto", [["Fundo", r(0, 0, L, A)], ["Canto", r(0, 0, 135, 100)]]],
    cruz: ["Cruz", [["Fundo", r(0, 0, L, A)], ["Cruz", p("M85 0h40v80h175v40H125v80H85v-80H0V80h85z")]]],
    borda: ["Moldura", [["Moldura", r(0, 0, L, A)], ["Centro", r(24, 24, 252, 152)]]],
    quatro: ["Quatro partes", [["Topo esquerdo", r(0, 0, 150, 100)], ["Topo direito", r(150, 0, 150, 100)], ["Baixo esquerdo", r(0, 100, 150, 100)], ["Baixo direito", r(150, 100, 150, 100)]]],
    sol: ["Raios", [["Fundo", r(0, 0, L, A)], ["Raios", p("M150 200L0 70V0h20zM150 200L75 0h45zM150 200L180 0h45zM150 200L280 0h20v70zM150 200L0 135v65zM150 200L300 135v65z")]]]
  };
  var t = ' fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="', f = ' fill="none" stroke="var(--f)" stroke-linecap="round" stroke-linejoin="round" stroke-width="';
  var S = {
    estrela: ["Estrela", '<path d="M50 5l13.200 30.300 33 3.100-24.900 21.800 7.300 32.300L50 75.600 21.400 92.500l7.300-32.300L3.800 38.400l33-3.100z"/>'],
    foicemartelo: ["Foice e martelo", '<path d="M50 6c30 6 46 34 36 58-9 21-36 28-55 14l-6 6 4 4-12 11L4 86l11-12 4 4 9-9 5 1c15 13 34 7 41-8 7-17-3-42-24-56z"/><g transform="rotate(-45 42 44)"><path d="M37 34h11v68a5 5 0 0 1-11 0z"/><path d="M20 14h36l9 11-9 11H20z"/></g>'],
    martelo: ["Martelo", '<g transform="rotate(35 50 50)"><path d="M44 34h13v60a6 6 0 0 1-13 0z"/><path d="M22 8h42l14 14-14 14H22z"/></g>'],
    engrenagem: ["Engrenagem", '<path d="M43 4h14l2 11 9 4 9-7 11 11-7 9 4 9 11 2v14l-11 2-4 9 7 9-11 11-9-7-9 4-2 11H43l-2-11-9-4-9 7-11-11 7-9-4-9-11-2V43l11-2 4-9-7-9 11-11 9 7 9-4z"/><circle cx="50" cy="50" r="17" fill="var(--f)"/>'],
    punho: ["Punho", '<path d="M25 34c0-7 12-7 12 0v-8c0-8 13-8 13 0v1c0-8 13-8 13 0v5c0-7 12-7 12 0v22c0 10-4 15-8 18v24H34V72c-6-5-9-10-9-18z"/><path d="M37 33v13M50 29v17M63 33v13M27 53h27c8 0 8 10 0 10H43"' + f + '4"/>'],
    livro: ["Livro", '<path d="M50 24C39 14 23 12 8 14v60c15-2 31 0 42 11 11-11 27-13 42-11V14c-15-2-31 0-42 10z"/><path d="M50 26v55M18 28c8 0 15 1 21 5M18 41c8 0 15 1 21 5M82 28c-8 0-15 1-21 5M82 41c-8 0-15 1-21 5"' + f + '4"/>'],
    tocha: ["Tocha", '<path d="M52 2c3 15 22 19 19 37-2 9-10 14-21 14s-19-6-20-15c-1-10 6-14 8-24 5 4 7 7 7 13 5-6 8-14 7-25z"/><path d="M32 58h36l-10 39H42z"/>'],
    ancora: ["Âncora", '<circle cx="50" cy="14" r="8"' + t + '7"/><path d="M50 23v66M31 35h38M13 60c2 20 17 30 37 30s35-10 37-30"' + t + '9"/><path d="M4 68l9-18 14 14zM96 68l-9-18-14 14z"/>'],
    navio: ["Navio", '<path d="M4 62h92L82 88H18z"/><path d="M14 42h18v16H14zM35 42h18v16H35zM35 23h18v16H35zM56 42h12v16H56zM72 20h16v38H72z"/><path d="M4 95c8-5 15 5 23 0s15 5 23 0 15 5 23 0 15 5 23 0"' + t + '4"/>'],
    guindaste: ["Guindaste", '<path d="M28 22h11v64h12v10H16V86h12z"/><path d="M8 14h86v10H8z"/><path d="M33 4l45 14M33 4L12 18"' + t + '4"/><path d="M80 24v26"' + t + '4"/><path d="M66 50h28v18H66z"/>'],
    fabrica: ["Fábrica", '<path d="M6 94V52l22-16v16l22-16v16l22-16h4l3-32h11l4 32v58z"/><path d="M18 66h12v12H18zM42 66h12v12H42zM66 66h12v12H66z" fill="var(--f)"/>'],
    capacete: ["Capacete", '<path d="M10 66c0-28 16-46 40-46s40 18 40 46z"/><path d="M2 68h96v9c-20 7-76 7-96 0z"/><path d="M42 21c-3 14-3 28-2 43M58 21c3 14 3 28 2 43"' + f + '4"/>'],
    megafone: ["Megafone", '<path d="M8 40h20L72 14v66L28 56H8z"/><path d="M20 58h16l6 30H28z"/><path d="M82 34c8 7 8 19 0 26"' + t + '7"/>'],
    chave: ["Chave de boca", '<g transform="rotate(45 50 50)"><path d="M43 34h14v32H43z"/><path d="M50 0c-6 0-6 0-7 1v15l7 5 7-5V1c10 3 15 11 15 19 0 12-9 21-22 21S28 32 28 20C28 12 33 4 43 1M50 100c6 0 6 0 7-1V84l-7-5-7 5v15c-10-3-15-11-15-19 0-12 9-21 22-21s22 9 22 21c0 8-5 16-15 19"/></g>'],
    machado: ["Machado", '<path d="M20 92L72 16"' + t + '8"/><path d="M58 6l32 20c2 16-4 28-14 34L62 30z"/>'],
    lapis: ["Lápis", '<path d="M70 6l24 24-60 60-30 6 6-30z"/><path d="M60 16l24 24M12 66l22 22"' + f + '4"/>'],
    trigo: ["Trigo", '<path d="M50 98V30"' + t + '5"/><path d="M50 4c8 8 8 18 0 26-8-8-8-18 0-26zM48 48C34 48 26 40 26 28c14 0 22 8 22 20zM52 48c14 0 22-8 22-20-14 0-22 8-22 20zM48 68C34 68 26 60 26 48c14 0 22 8 22 20zM52 68c14 0 22-8 22-20-14 0-22 8-22 20zM48 88C34 88 26 80 26 68c14 0 22 8 22 20zM52 88c14 0 22-8 22-20-14 0-22 8-22 20z"/>'],
    cafe: ["Café", '<g transform="rotate(-28 40 50)"><ellipse cx="34" cy="48" rx="23" ry="34"/><path d="M36 16c-12 20 10 42-4 64"' + f + '5"/></g><g transform="rotate(24 70 58)"><ellipse cx="72" cy="60" rx="19" ry="28"/><path d="M74 34c-10 16 8 34-4 52"' + f + '5"/></g>'],
    peixe: ["Peixe", '<path d="M4 50c14-24 46-30 66-8l24-18c-5 17-5 35 0 52L70 58C50 80 18 74 4 50z"/><circle cx="22" cy="46" r="4.500" fill="var(--f)"/><path d="M38 34c7 10 7 22 0 32"' + f + '4"/>'],
    montanha: ["Montanha", '<path d="M2 88L34 26l16 26 14-20 34 56z"/><path d="M34 26l-9 18 8-3 6 6 5-6zM64 32l-9 13 7-1 5 5 5-6z" fill="var(--f)"/>'],
    onda: ["Onda", '<path d="M2 92V62C10 26 40 8 68 18c14 5 20 18 16 28-8-12-24-12-30 0-6 14 4 26 20 27 10 0 17-2 24-7v26z"/>'],
    sol: ["Sol", '<circle cx="50" cy="50" r="22"/><path d="M50 4v14M50 82v14M4 50h14M82 50h14M17.500 17.500l10 10M72.500 72.500l10 10M17.500 82.500l10-10M72.500 27.500l10-10"' + t + '8"/>'],
    lua: ["Lua", '<path d="M66 6a46 46 0 1 0 26 62A40 40 0 0 1 66 6z"/>'],
    coracao: ["Coração", '<path d="M50 92C14 66 4 48 6 32 8 12 36 6 50 28 64 6 92 12 94 32c2 16-8 34-44 60z"/>'],
    rosa: ["Rosa", '<path d="M50 58v40M50 82c-10 0-18-5-21-15 11-1 19 5 21 15zM50 90c10 0 18-5 21-15-11-1-19 5-21 15z"' + t + '4"/><path d="M22 18c8 2 12 5 15 9 3-9 8-15 13-19 5 4 10 10 13 19 3-4 7-7 15-9 4 26-8 44-28 44S18 44 22 18z"/><path d="M37 27c1 11 6 17 13 20 7-3 12-9 13-20M50 47v8"' + f + '4"/>'],
    gato: ["Gato preto", '<path d="M16 6l20 14c9-3 19-3 28 0L84 6c4 16 5 30 2 44-4 20-18 34-36 34S18 70 14 50c-3-14-2-28 2-44z"/><path d="M26 40c6-6 14-5 18 2-6 5-13 5-18-2zM74 40c-6-6-14-5-18 2 6 5 13 5 18-2zM45 56h10l-5 6z" fill="var(--f)"/><path d="M50 62v5M40 70c4 3 8 2 10-3 2 5 6 6 10 3M10 54l20 3M8 66l22-3M90 54l-20 3M92 66l-22-3"' + f + '3"/>'],
    letraa: ["A no círculo", '<circle cx="50" cy="52" r="38"' + t + '8"/><path d="M22 92L50 8l28 84M14 62h72"' + t + '9"/>'],
    flechas: ["Três flechas", '<g transform="rotate(45 50 50)"><path d="M18 14h9v52h9L22.500 88 9 66h9zM45.500 6h9v60h9L50 92 36.500 66h9zM73 14h9v52h9L77.500 88 64 66h9z"/></g>'],
    maos: ["Mãos dadas", '<path d="M2 30l20-6 10 34-20 8zM98 30l-20-6-10 34 20 8z"/><path d="M26 28l18-4 10 5 20-3 4 28-24 24c-4 4-9 3-10-1-4 3-9 1-9-4-5 1-8-3-7-7-4 0-7-4-5-8l5-6z"/><path d="M54 29L42 42c2 7 10 7 15 1l19 14M36 66l8-8M44 73l9-9M53 78l9-9"' + f + '4"/>'],
    casa: ["Casa", '<path d="M50 8L4 48h12v44h68V48h12z"/><path d="M41 60h18v32H41z" fill="var(--f)"/>'],
    raio: ["Raio", '<path d="M60 2L14 56h28l-8 42 52-58H56z"/>'],
    circulo: ["Círculo", '<circle cx="50" cy="50" r="46"/>'],
    pinhao: ["Pinhão", '<path d="M50 3c8 16 24 26 24 52 0 22-10 38-24 42-14-4-24-20-24-42C26 29 42 19 50 3z"/><path d="M50 22c-7 12-12 20-12 34"' + f + '5"/>']
  };
  var TAM = [0, 38, 58, 82, 112, 150];
  function cor(c) { return CORES[c] || CORES.vermelho; }
  function detalhe(c) { return CLARAS[c] ? CORES.preto : CORES.creme; }
  function objeto(o) { var d = S[o.i] || S.estrela, t = TAM[o.t] || 82; return '<svg x="' + (o.x * 3 - t / 2) + '" y="' + (o.y * 2 - t / 2) + '" width="' + t + '" height="' + t + '" viewBox="0 0 100 100" fill="currentColor" overflow="visible" style="color:' + cor(o.c) + ";--f:" + detalhe(o.c) + '">' + d[1] + "</svg>"; }
  function partes(b) { return (MODELOS[b.m] || MODELOS.lisa)[1]; }
  function miolo(b) { b = b || { m: "lisa", c: ["vermelho"] }; var pronta = b.p && Bandeira.PRONTAS && Bandeira.PRONTAS[b.p]; return (pronta ? pronta[1] : partes(b).map(function (x, i) { return '<g fill="' + cor(b.c[i]) + '" data-parte="' + i + '">' + x[1] + "</g>"; }).join("")) + (b.o || []).map(objeto).join(""); }
  /* solta: só o pano, sem moldura, para encaixar no cenário */
  function desenho(b, solta) {
    b = b || { m: "lisa", c: ["cinza"], o: [] };
    return '<svg class="bandeira' + (solta ? " solta" : "") + '" viewBox="0 0 300 200" role="img" aria-label="Bandeira do grupo">' + miolo(b) + "</svg>";
  }
  /* Bandeira ao vento: o pano é redesenhado em tirinhas que sobem, descem e se apertam em ondas. Presa no mastro, solta na ponta. */
  function tremular(tela, b, parada) {
    var X = 660, Y = 440, FOLGA = 74, img = new Image(), c = tela.getContext("2d"), t0 = 0; tela.width = X + 24; tela.height = Y + FOLGA * 2;
    function quadro(t) {
      if (!tela.isConnected) return; if (!t0) t0 = t; var s = (t - t0) / 1000, x = 0, passo = 3, luzes = [];
      c.clearRect(0, 0, tela.width, tela.height);
      for (var i = 0; i < X; i += passo) {
        var k = i / X, solto = Math.pow(k, 0.8), f1 = k * 7.4 - s * 3.1, f2 = k * 12.6 - s * 4.7 + 1.3;
        var sobe = solto * (30 * Math.sin(f1) + 10 * Math.sin(f2) + 9 * Math.sin(s * 0.9 + k * 2)) + k * k * 16;                      /* a ponta pesa um pouco */
        var dobra = Math.cos(f1) * 0.75 + Math.cos(f2) * 0.35, largo = passo * (1 - 0.1 * solto * (0.5 + 0.5 * Math.sin(f1 + 0.6))), alto = Y * (1 - 0.035 * solto * (1 + Math.sin(f2)));
        c.drawImage(img, i, 0, passo, Y, x, FOLGA + sobe + (Y - alto) / 2, largo + 0.8, alto);
if (i % 18 === 0) luzes.push([x, dobra * solto]); x += largo;
      }
      /* luz e sombra das dobras, por cima só do pano */
      var g = c.createLinearGradient(0, 0, x, 0); luzes.forEach(function (l) { g.addColorStop(Math.min(1, l[0] / x), l[1] > 0 ? "rgba(20,4,24," + (l[1] * 0.34).toFixed(3) + ")" : "rgba(255,246,220," + (-l[1] * 0.2).toFixed(3) + ")"); });
      c.globalCompositeOperation = "source-atop"; c.fillStyle = g; c.fillRect(0, 0, x, tela.height); c.globalCompositeOperation = "source-over";
      if (!parada) requestAnimationFrame(quadro);
    }
    img.onload = function () { requestAnimationFrame(quadro); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + X + '" height="' + Y + '" viewBox="0 0 300 200">' + miolo(b) + "</svg>");
  }
  function simbolo(i, c) { return '<svg class="obj" viewBox="-4 -4 108 108" fill="currentColor" aria-hidden="true" style="color:' + cor(c || "vermelho") + ";--f:" + detalhe(c || "vermelho") + '">' + (S[i] || S.estrela)[1] + "</svg>"; }
  function nova() { return { m: "v2", c: ["vermelho", "preto"], o: [{ i: "estrela", c: "amarelo", x: 50, y: 50, t: 3 }] }; }
  return { desenho: desenho, tremular: tremular, simbolo: simbolo, partes: partes, nova: nova, MODELOS: MODELOS, OBJETOS: S, CORES: CORES, nomeCor: function (c) { return NOMES[c] || c; } };
})();

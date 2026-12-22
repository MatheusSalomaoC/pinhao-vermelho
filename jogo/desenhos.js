/* Luta de Classes: ícones e símbolos desenhados em SVG (desenho feito de linhas, leve e nítido em qualquer tela). */
var Desenhos = (function () {
  "use strict";
  var T = {
    gente: '<circle cx="9" cy="8" r="4"/><path d="M1.5 21c0-5 3.200-8 7.500-8s7.500 3 7.500 8z"/><circle cx="17.500" cy="9" r="3"/><path d="M18 14c3 .4 4.800 3 4.800 7h-4.300c0-3-.8-5.300-2.300-6.700z"/>',
    moeda: '<circle cx="12" cy="12" r="10"/><path d="M12 5.500v13M15.500 8.500c-1-1.200-6.700-1.500-6.700 1.200 0 3 6.900 1.500 6.900 4.500 0 2.700-5.900 2.500-7.200.9" fill="none" stroke="#1b0a25" stroke-width="2" stroke-linecap="round"/>',
    livro: '<path d="M12 6C9.500 4 5.500 3.500 2 4v14.500c3.500-.5 7.500 0 10 2 2.500-2 6.500-2.500 10-2V4c-3.500-.5-7.500 0-10 2z"/><path d="M12 6v14.500" stroke="#1b0a25" stroke-width="1.600"/>',
    sol: '<circle cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
    lua: '<path d="M20.500 14.500A9 9 0 1 1 9.500 3.500a7.200 7.200 0 0 0 11 11z"/>',
    mapa: '<path d="M2 5l6.500-2.500 7 2.500L22 2.500V19l-6.500 2.500-7-2.500L2 21.500z"/><path d="M8.500 2.500V19M15.500 5v16.500" stroke="#1b0a25" stroke-width="1.500"/>',
    ajuste: '<path d="M10 2h4l.6 2.700 2 .9 2.400-1.500 2.800 2.800-1.500 2.400.9 2L24 12v2l-2.800.7-.9 2 1.500 2.400-2.800 2.800-2.400-1.500-2 .9L14 24h-4l-.6-2.700-2-.9L5 21.900l-2.800-2.800 1.500-2.400-.9-2L0 14v-4l2.800-.7.9-2L2.200 4.900 5 2.100l2.400 1.500 2-.9z" transform="scale(.92) translate(1 .5)"/><circle cx="12" cy="12" r="3.600" fill="#1b0a25"/>',
    volta: '<path d="M14.500 4L6.500 12l8 8M7 12h13" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/>',
    fecha: '<path d="M5 5l14 14M19 5L5 19" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>',
    cadeado: '<rect x="4" y="10" width="16" height="12" rx="2.500"/><path d="M7.500 10V7a4.500 4.500 0 0 1 9 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/>',
    certo: '<path d="M4 12.500l5.500 5.500L20 6.500" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/>',
    relogio: '<circle cx="12" cy="12" r="9.500" fill="none" stroke="currentColor" stroke-width="2.600"/><path d="M12 6.500V12l4 2.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
    raio: '<path d="M13.500 1L3.500 14h7L9 23l11.500-14h-7.500z"/>',
    mural: '<rect x="2" y="4" width="20" height="16" rx="1.500"/><path d="M5 7.500h6v5H5zM13.500 7.500H19V11h-5.500zM13.500 13.500H19v3.500h-5.500zM5 14.500h6V17H5z" fill="#fff3bd"/>',
    caixinha: '<path d="M3 9h18v12H3z"/><path d="M2 5.500h20V9H2z"/><path d="M8.500 7.200h7" stroke="#fff3bd" stroke-width="2" stroke-linecap="round"/><path d="M12 11.500v7M14 13.200c-.8-.9-4-.9-4 .8 0 1.800 4.200.9 4.200 2.700 0 1.600-3.600 1.500-4.400.4" fill="none" stroke="#fff3bd" stroke-width="1.400" stroke-linecap="round"/>',
    estudo: '<path d="M12 3L1 8.500 12 14l11-5.500z"/><path d="M5 12v5c3.500 3.500 10.500 3.500 14 0v-5l-7 3.500z"/><path d="M21.500 9.500V17" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/>',
    canto: '<path d="M2 11h20v3H2z"/><path d="M4.500 14h2.600v7H4.500zM17 14h2.500v7H17z"/><circle cx="6" cy="6.500" r="2.600"/><circle cx="12" cy="5.500" r="2.600"/><circle cx="18" cy="6.500" r="2.600"/>',
    exclusiva: '<path d="M12 1.500l3 6.700 7.300.8-5.400 5 1.500 7.200-6.400-3.700-6.400 3.700 1.500-7.200-5.400-5 7.300-.8z"/>',
    panfleto: '<path d="M5 2h11l4 4v16H5z"/><path d="M8 9h9M8 13h9M8 17h6" stroke="#fff3bd" stroke-width="1.800" stroke-linecap="round"/>',
    rifa: '<path d="M2 6h20v4a2.200 2.200 0 0 0 0 4.500V19H2v-4.500A2.200 2.200 0 0 0 2 10z"/><path d="M15.500 7v11" stroke="#fff3bd" stroke-width="1.700" stroke-dasharray="2.200 2"/>',
    pauta: '<path d="M5 3h14v19H5z"/><path d="M9 1.500h6V5H9z" fill="#f5c400"/><path d="M8 10h8M8 14h8M8 18h5" stroke="#fff3bd" stroke-width="1.800" stroke-linecap="round"/>'
  };
  function icone(n, classe) { return '<svg class="ic ' + (classe || "") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + T[n] + "</svg>"; }
  function rosto(f) {
    var boca = f >= 65 ? "M7 13.500c2 4.500 8 4.500 10 0z" : f >= 45 ? "M7.500 15h9" : "M7.500 17.500c2-3.500 7-3.500 9 0";
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="' + (f >= 65 ? "#6fdc9a" : f >= 45 ? "#f5c400" : "#ff8f7a") +
      '"/><circle cx="8.300" cy="9.500" r="1.600" fill="#1b0a25"/><circle cx="15.700" cy="9.500" r="1.600" fill="#1b0a25"/><path d="' + boca + '" fill="' + (f >= 65 ? "#1b0a25" : "none") + '" stroke="#1b0a25" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var S = {
    estrela: ["Estrela", '<path d="M50 14l10.600 24.500 26.600 2.500-20.100 17.600 5.900 26L50 71 27 84.600l5.900-26L12.800 41l26.600-2.500z"/>'],
    livro: ["Livro", '<path d="M50 30C39 20 24 18 12 20v52c12-2 27 0 38 10 11-10 26-12 38-10V20c-12-2-27 0-38 10z"/><path d="M50 32v46" stroke="var(--f)" stroke-width="5"/>'],
    engrenagem: ["Engrenagem", '<path d="M43 12h14l2 10 8 3.500 8.500-6 10 10-6 8.500 3.500 8 10 2v14l-10 2-3.500 8 6 8.500-10 10-8.500-6-8 3.500-2 10H43l-2-10-8-3.500-8.500 6-10-10 6-8.500-3.500-8-10-2V48l10-2 3.500-8-6-8.500 10-10 8.500 6 8-3.500z" transform="translate(3 -2) scale(.94)"/><circle cx="50" cy="49" r="14" fill="var(--f)"/>'],
    ancora: ["Âncora", '<circle cx="50" cy="21" r="8" fill="none" stroke="currentColor" stroke-width="7"/><path d="M50 30v53M33 40h34M17 57c2 18 15 27 33 27s31-9 33-27" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/><path d="M9 64l8-15 12 11zM91 64l-8-15-12 11z"/>'],
    tocha: ["Tocha", '<path d="M52 8c3 13 20 17 17 33-1.500 8-9 13-19 13s-18-5-19-14c-1-9 6-12 8-21 4 3 6 6 6 11 5-5 8-12 7-22z"/><path d="M35 58h30l-9 34H44z"/>'],
    punho: ["Punho", '<path d="M27 36c0-6 11-6 11 0v-6c0-7 12-7 12 0v1c0-7 12-7 12 0v4c0-6 11-6 11 0v19c0 9-4 14-8 17v19H35V71c-6-5-8-10-8-17z"/><path d="M38 34v13M50 31v16M62 34v13M29 53h25c7 0 7 9 0 9H44" fill="none" stroke="var(--f)" stroke-width="4" stroke-linecap="round"/>']
  };
  var CORES = { vermelho: ["#9b1228", "#fff3bd"], roxo: ["#5a1f82", "#f5c400"], amarelo: ["#f5c400", "#1b0a25"], verde: ["#11663a", "#fff3bd"] };
  function simbolo(s, tam) {
    var c = CORES[s.cor] || CORES.vermelho, d = S[s.forma] || S.estrela;
    return '<svg class="simbolo" style="--f:' + c[0] + ";color:" + c[1] + (tam ? ";width:" + tam + "px" : "") + '" viewBox="-14 -14 128 128" fill="currentColor" role="img" aria-label="Símbolo: ' + d[0] + '"><circle cx="50" cy="50" r="62" fill="' + c[1] + '"/><circle cx="50" cy="50" r="57" fill="' + c[0] + '"/>' + d[1] + "</svg>";
  }
  return { icone: icone, rosto: rosto, simbolo: simbolo, SIMBOLOS: S, CORES: CORES };
})();

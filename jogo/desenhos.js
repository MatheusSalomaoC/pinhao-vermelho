/* Luta de Classes: ícones desenhados em SVG (desenho feito de linhas, leve e nítido em qualquer tela). */
var Desenhos = (function () {
  "use strict";
  var T = {
    gente: '<circle cx="9" cy="8" r="4"/><path d="M1.5 21c0-5 3.200-8 7.500-8s7.500 3 7.500 8z"/><circle cx="17.500" cy="9" r="3"/><path d="M18 14c3 .4 4.800 3 4.800 7h-4.300c0-3-.8-5.300-2.300-6.700z"/>',
    moeda: '<circle cx="12" cy="12" r="10"/><path d="M12 5.500v13M15.500 8.500c-1-1.200-6.700-1.500-6.700 1.200 0 3 6.900 1.500 6.900 4.500 0 2.700-5.900 2.500-7.200.9" fill="none" stroke="var(--furo,#1b0a25)" stroke-width="2" stroke-linecap="round"/>',
    monetka: '<g transform="scale(.25)"><circle cx="48" cy="50.5" r="43" fill="#b8860b" stroke="#2b0a14" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="46" r="43" fill="#f5c400" stroke="#2b0a14" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="46" r="31.5" fill="#ecd88a" stroke="#2b0a14" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 48A29.5 29.5 0 0 0 77.5 48A29.5 26.5 0 0 0 18.5 48z" fill="#fff3bd"/><path d="M13.500 40C16 27 24 17.500 35 13" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M83 54C80.500 66 73 75 63 79.500" fill="none" stroke="#ffe36b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(48 46) scale(1) translate(-48 -46)"><g transform="rotate(24 48 48)"><path d="M48 80C43 78 35.500 62 33 45C31.500 36 32.500 30 35 27C40 23.500 56 23.500 61 27C63.500 30 64.500 36 63 45C60.500 62 53 78 48 80z" fill="#9b1228"/><path d="M50.500 78C55 73 60.500 62 63 45C64.500 36 63.500 30 61 27L54 30C57 46 56 63 50.500 78z" fill="#7a0c1e"/><path d="M48 80C43 78 35.500 62 33 45C31.500 36 32.500 30 35 27C40 23.500 56 23.500 61 27C63.500 30 64.500 36 63 45C60.500 62 53 78 48 80z" fill="none" stroke="#2b0a14" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M35 27.500C36 21 40.500 18.500 45 18.500L48 12L51 18.500C55.500 18.500 60 21 61 27.500C53 32.500 43 32.500 35 27.500z" fill="#e3cc72" stroke="#2b0a14" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 36C51 48 50.500 62 48.500 73" fill="none" stroke="#7a0c1e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M39.500 37C39.500 47 41.500 57 45 66" fill="none" stroke="#ff8296" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></g></g><path d="M78 6L80.42 14.58L89 17L80.42 19.42L78 28L75.58 19.42L67 17L75.58 14.58z" fill="#fff"/></g>',
    livro: '<path d="M12 6C9.500 4 5.500 3.500 2 4v14.500c3.500-.5 7.500 0 10 2 2.500-2 6.500-2.500 10-2V4c-3.500-.5-7.500 0-10 2z"/><path d="M12 6v14.500" stroke="var(--furo,#1b0a25)" stroke-width="1.600"/>',
    mao: '<path d="M7 12.500V6a1.700 1.700 0 0 1 3.400 0v-1.500a1.700 1.700 0 0 1 3.400 0V6a1.700 1.700 0 0 1 3.400 0v2a1.600 1.600 0 0 1 3.200 0v6.500c0 4.500-2.900 7.500-7 7.500-3.300 0-5-1.500-6.600-4.200L3.400 12.900c-.8-1.500 1.300-2.900 2.400-1.600z"/>',
    sol: '<circle cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2.100 2.100M17.300 17.300l2.100 2.100M4.600 19.400l2.100-2.100M17.300 6.700l2.100-2.100" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
    lua: '<path d="M20.500 14.500A9 9 0 1 1 9.500 3.500a7.200 7.200 0 0 0 11 11z"/>',
    mapa: '<path d="M2 5l6.500-2.500 7 2.500L22 2.500V19l-6.500 2.500-7-2.500L2 21.500z"/><path d="M8.500 2.500V19M15.500 5v16.500" stroke="var(--furo,#1b0a25)" stroke-width="1.500"/>',
    ajuste: '<path d="M10 2h4l.6 2.700 2 .9 2.400-1.500 2.800 2.800-1.500 2.400.9 2L24 12v2l-2.800.7-.9 2 1.500 2.400-2.800 2.800-2.400-1.500-2 .9L14 24h-4l-.6-2.700-2-.9L5 21.900l-2.800-2.800 1.500-2.400-.9-2L0 14v-4l2.800-.7.9-2L2.200 4.900 5 2.100l2.400 1.500 2-.9z" transform="scale(.92) translate(1 .5)"/><circle cx="12" cy="12" r="3.600" fill="var(--furo,#1b0a25)"/>',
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
    som: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16 8.500c2 2 2 5 0 7M18.800 5.500c4 4 4 9 0 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>',
    mudo: '<path d="M3 9v6h4l6 5V4L7 9z"/><path d="M16.500 9l5.500 6M22 9l-5.500 6" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>',
    sobe: '<path d="M12 2l9.500 10H16v5H8v-5H2.500z"/><path d="M8 20.500h8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    casa: '<path d="M12 2.500L1.500 12H5v9.500h14V12h3.500z"/><path d="M9.700 14h4.600v7.500H9.700z" fill="var(--furo,#1b0a25)"/>',
    lapis: '<path d="M16.500 2.500l5 5L8 21l-6 1 1-6z"/><path d="M14 5l5 5" stroke="var(--furo,#1b0a25)" stroke-width="1.600"/>',
    porto: '<path d="M6 5h3v14h3v3H3v-3h3z"/><path d="M2 3h20v3H2zM18 6h1.600v5H18z"/><path d="M15 11h7.500v5H15z"/>',
    album: '<rect x="4" y="2.500" width="16" height="19" rx="2.500"/><path d="M12 6.500l1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.800-3.100 1.800.7-3.500-2.600-2.4 3.500-.4z" fill="var(--furo,#1b0a25)"/>',
    quadro: '<rect x="1.500" y="3" width="21" height="17" rx="2"/><path d="M8.500 5.500v12M15.500 5.500v12" stroke="var(--furo,#fff3bd)" stroke-width="1.300"/><circle cx="5" cy="8" r="1.700" fill="#f5c400"/><circle cx="12" cy="8" r="1.700" fill="#f5c400"/><circle cx="12" cy="13" r="1.700" fill="#f5c400"/><circle cx="19" cy="8" r="1.700" fill="#f5c400"/>',
    roupa: '<path d="M8 2.500L1.500 6.500l2.700 5 2.300-1.200V21.500h11V10.300l2.300 1.200 2.700-5L16 2.500c-1 2.400-7 2.400-8 0z"/>',
    video: '<rect x="1.500" y="4" width="21" height="16" rx="4"/><path d="M10 8.500v7l6-3.500z" fill="var(--furo,#fff3bd)"/>',
    jornal: '<path d="M2 4h16v16H5a3 3 0 0 1-3-3z"/><path d="M19 8h3.500v9a3 3 0 0 1-3.500 3z"/><path d="M5 7.500h10v3.500H5zM5 13.500h10M5 16.500h7" fill="var(--furo,#fff3bd)" stroke="var(--furo,#fff3bd)" stroke-width="1.300"/>',
    ideia: '<path d="M2 4h20v13H11l-5 4.500V17H2z"/><path d="M6 8.500h12M6 12.500h8" stroke="var(--furo,#fff3bd)" stroke-width="1.800" stroke-linecap="round"/>',
    lixo: '<path d="M4 7h16l-1.300 15H5.300z"/><path d="M2.500 3.500h6l1-2h5l1 2h6V6h-19z"/><path d="M9.500 10.500v8M14.500 10.500v8" stroke="var(--furo,#fff3bd)" stroke-width="1.600"/>',
    cafe: '<path d="M3 8h14v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z"/><path d="M17 10h2a2.800 2.800 0 0 1 0 5.600h-2.500M7 1.500c-1.500 1.700 1.500 2.500 0 4.500M12 1.500c-1.500 1.700 1.500 2.500 0 4.500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    banca: '<path d="M2.500 3h19l1.500 6a3.200 3.200 0 0 1-5.500 1.500 3.600 3.600 0 0 1-5.500 0 3.600 3.600 0 0 1-5.500 0A3.200 3.200 0 0 1 1 9z"/><path d="M4 13h16v9H4z"/><path d="M7 16h10" stroke="#fff3bd" stroke-width="2" stroke-linecap="round"/>',
    plantio: '<path d="M11 22v-9C6 13 3 10 2.500 5 8 5 11 7.500 12 11c1-4.500 4-7.500 9.500-8 0 6-3 9.500-8 10v9z"/><path d="M4 22h16" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
    saude: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M12 6.500v11M6.500 12h11" stroke="var(--furo,#fff3bd)" stroke-width="3.600" stroke-linecap="round"/>',
    serraria: '<circle cx="12" cy="12" r="7.500"/><path d="M12 1.500l2 4h-4zM12 22.500l-2-4h4zM1.500 12l4-2v4zM22.500 12l-4 2v-4zM4.600 4.600l4.200 1.400L6 8.800zM19.400 19.400l-4.200-1.400 2.800-2.800zM4.600 19.400L6 15.200 8.800 18zM19.400 4.600L18 8.800 15.200 6z"/><circle cx="12" cy="12" r="2.600" fill="var(--furo,#fff3bd)"/>',
    oficina: '<path d="M21.500 6.500l-4 4-4-4 4-4a6.500 6.500 0 0 0-8 8L2 18a2.800 2.800 0 0 0 4 4l7.500-7.500a6.500 6.500 0 0 0 8-8z"/>',
    nucleo: '<path d="M12 1.500a7.500 7.500 0 0 0-4.500 13.500V18h9v-3A7.500 7.500 0 0 0 12 1.500z"/><path d="M8.500 20.500h7" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
    punho: '<path d="M6 8a1.900 1.900 0 0 1 3.300-1.300A1.900 1.900 0 0 1 12.600 6a1.900 1.900 0 0 1 3.200.8A1.900 1.900 0 0 1 19 8v5.500c0 2.200-1 3.500-2.300 4.500V22.500H8V18c-1.600-1-3-2.800-3-5 0-1.300.4-2 1-2.500z"/><path d="M9.300 7.500V11M12.600 7v4M15.800 7.500V11M6.500 12.500h6.500" fill="none" stroke="var(--furo,#fff3bd)" stroke-width="1.300" stroke-linecap="round"/>',
    tamanho: '<path d="M12 1.500L1.500 9V22h21V9z"/><path d="M6 12h4v4H6zM14 12h4v4h-4zM10 18h4v4h-4z" fill="var(--furo,#fff3bd)"/>',
    turmas: '<rect x="1.500" y="3" width="21" height="13" rx="1.500"/><path d="M5 7h9M5 11h6" stroke="var(--furo,#fff3bd)" stroke-width="1.800" stroke-linecap="round"/><path d="M4 22l2-4h12l2 4z"/>',
    movuni: '<path d="M4 2h2.600v20.500H4z"/><path d="M6.600 3h15l-4 5.500 4 5.500h-15z"/>',
    pauta: '<path d="M5 3h14v19H5z"/><path d="M9 1.500h6V5H9z" fill="#f5c400"/><path d="M8 10h8M8 14h8M8 18h5" stroke="#fff3bd" stroke-width="1.800" stroke-linecap="round"/>'
  };
  function icone(n, classe) { return '<svg class="ic ' + (classe || "") + '" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + T[n] + "</svg>"; }
  function rosto(f) {
    var boca = f >= 65 ? "M7 13.500c2 4.500 8 4.500 10 0z" : f >= 45 ? "M7.500 15h9" : "M7.500 17.500c2-3.500 7-3.500 9 0";
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="' + (f >= 65 ? "#6fdc9a" : f >= 45 ? "#f5c400" : "#ff8f7a") +
      '"/><circle cx="8.300" cy="9.500" r="1.600" fill="#1b0a25"/><circle cx="15.700" cy="9.500" r="1.600" fill="#1b0a25"/><path d="' + boca + '" fill="' + (f >= 65 ? "#1b0a25" : "none") + '" stroke="#1b0a25" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  return { icone: icone, rosto: rosto };
})();

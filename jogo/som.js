/* Luta de Classes: som. Música de fundo (nossa), língua inventada das falas e pequenos efeitos.
   A língua é feita na hora pelo navegador: um zumbido com altura de voz passa por três filtros que imitam a boca (vogais).
   Nada toca antes do primeiro toque na tela: é regra dos navegadores. */
var Som = (function () {
  "use strict";
  var ctx = null, gMus, gVoz, gEfe, trilhas = {}, atual = "", pedida = "dia", vozes = [], VERSAO = "?v=1", pausada = false;
  var cfg = { musica: 0.6, voz: 0.7, efeito: 0.7, mudo: false };
  var DUR = { dia: 128, noite: 90 }, SOBRA = 0.5;                    /* o arquivo tem meio segundo de sobra em cada ponta */
  /* altura da voz (Hz), tamanho da boca (1 = voz grave comum), ritmo e aspereza */
  var GENTE = {
    salomao: [176, 1.1, 1, 0.05], marx: [142, 1.04, 0.9, 0.12], engels: [164, 1.08, 1.05, 0.07], estivadora: [252, 1.2, 1.1, 0.05], operador: [150, 1.05, 0.95, 0.1],
    conferente: [166, 1.07, 0.86, 0.14], analista: [272, 1.23, 1.05, 0.03], bibliotecaria: [236, 1.19, 0.92, 0.04], estudante: [292, 1.27, 1.16, 0.03], cozinheira: [214, 1.15, 0.9, 0.09], motorista: [134, 1.02, 0.98, 0.13], vigia: [204, 1.16, 1.12, 0.04], voce: [222, 1.16, 1.1, 0.04], bakunin: [146, 1.04, 0.95, 0.12],
    f0: [244, 1.19, 1.02, 0.05], f1: [226, 1.17, 0.94, 0.07], f2: [262, 1.22, 1.1, 0.03], f3: [206, 1.15, 0.9, 0.09], m0: [152, 1.05, 1, 0.09], m1: [138, 1.03, 0.92, 0.12], m2: [170, 1.09, 1.08, 0.06], m3: [126, 1.01, 0.96, 0.13]
  };
  var VOGAL = { a: [760, 1250, 2500, 2], e: [500, 1850, 2550, 1], i: [300, 2250, 2950, 1], o: [520, 880, 2450, 3], u: [330, 780, 2300, 3] }, VS = "aaaeeioou";

  function vol(g, v) { if (g) g.gain.setTargetAtTime(v, ctx.currentTime, 0.08); }
  function aplicar() { if (!ctx) return; vol(gMus, cfg.mudo || pausada ? 0 : cfg.musica * 0.75); vol(gVoz, cfg.mudo ? 0 : cfg.voz * 0.8); vol(gEfe, cfg.mudo ? 0 : cfg.efeito * 0.6); }
  /* modo "tocador": em alguns aparelhos o som direto não sai; aí ele passa por um tocador comum de áudio. Fica guardado neste aparelho. */
  var modo = "direto", ponte = null, seguro = false; try { modo = localStorage.getItem("pv-som") || "direto"; } catch (e) {}
  function cria() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC(modo === "tocador" ? { latencyHint: "playback" } : undefined); } catch (e) { ctx = null; return false; }
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}   /* iPhone: toca mesmo com a chave no silencioso */
    var fim = ctx.createDynamicsCompressor(); ponte = null;
    if (modo === "tocador" && ctx.createMediaStreamDestination) { var d = ctx.createMediaStreamDestination(); fim.connect(d); ponte = new Audio(); ponte.srcObject = d.stream; ponte.setAttribute("playsinline", ""); }
    else fim.connect(ctx.destination);
    gMus = ctx.createGain(); gVoz = ctx.createGain(); gEfe = ctx.createGain(); falar.onda = falar.ruido = null;
    [gMus, gVoz, gEfe].forEach(function (g) { g.gain.value = 0; g.connect(fim); });
    ctx.onstatechange = function () { if (ctx && ctx.state === "running") aplicar(); };
    atual = ""; trilhas = {}; seguro = false; return true;
  }
  /* O navegador só libera o áudio dentro de um toque completo. Encostar o dedo ainda não vale: vale quando ele sai da tela.
     Por isso o som nasce no fim do toque, e cada toque seguinte tenta de novo até o áudio estar mesmo andando. */
  function ligar(e) {
    if (ctx && ctx.state === "closed") ctx = null;
    if (!ctx) { if (e && e.type === "pointerdown" && e.pointerType !== "mouse") return; if (!cria()) return; aplicar(); trilha(pedida); }
    if (ctx.state !== "running") { var r = ctx.resume(); if (r && r.then) r.then(aplicar, function () {}); }
    if (ponte && ponte.paused) { var q = ponte.play(); if (q && q.catch) q.catch(function () {}); }
    if (!seguro) { var m = ctx.createBufferSource(); m.buffer = ctx.createBuffer(1, 1, 22050); m.connect(ctx.destination); m.start(0); if (ctx.state === "running") seguro = true; }   /* um silêncio curtinho destrava alguns aparelhos */
  }
  function refaz(m) { calar(); var velho = ctx; ctx = null; modo = m; if (ponte) { ponte.pause(); ponte.srcObject = null; } if (velho) try { velho.close(); } catch (e) {} ligar(); }
  var marca = [0, 0];
  /* Teste de som, chamado dentro de um toque: 1 = como está; 2 = pelo outro jeito; 3 = tocador comum, sem o motor de som do jogo */
  function testar(n) {
    if (n === 2) refaz(modo === "tocador" ? "direto" : "tocador"); else if (n === 1) ligar();
    if (n === 3) { var a = new Audio("som/musica-dia.mp3" + VERSAO); a.volume = 1; var q = a.play(); if (q && q.catch) q.catch(function () {}); setTimeout(function () { a.pause(); }, 6000); return; }
    if (!ctx) return; marca = [ctx.currentTime, performance.now()];
    var toca = function () { var v = cfg.efeito; if (v < 0.5) vol(gEfe, 0.5); notas([[523, 0.05, 0.35, 0.5, "triangle"], [659, 0.4, 0.35, 0.5, "triangle"], [784, 0.75, 0.6, 0.5, "triangle"]]); setTimeout(aplicar, 1600); };
    if (ctx.state === "running") toca(); else { var r = ctx.resume(); if (r && r.then) r.then(toca, function () {}); }
  }
  function relato() { return { estado: ctx ? ctx.state : "sem áudio", anda: !!ctx && ctx.currentTime > marca[0] + 0.05, taxa: ctx ? ctx.sampleRate : 0, modo: modo, musica: cfg.musica, voz: cfg.voz, efeito: cfg.efeito, mudo: cfg.mudo }; }
  function guardaModo() { try { localStorage.setItem("pv-som", modo); } catch (e) {} }
  /* Troca de trilha com passagem suave. Só baixa a da noite quando a noite chega. */
  function trilha(qual) {
    pedida = qual; if (!ctx || atual === qual) return;
    if (!trilhas[qual]) {
      trilhas[qual] = { pronta: false }; var meu = ctx;
      fetch("som/musica-" + qual + ".mp3" + VERSAO).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
        .then(function (b) { return new Promise(function (sim, nao) { ctx.decodeAudioData(b, sim, nao); }); })
        .then(function (buf) { if (meu !== ctx) return; trilhas[qual] = { pronta: true, buf: buf }; if (pedida === qual) trilha(qual); })
        .catch(function () { delete trilhas[qual]; setTimeout(function () { if (pedida === qual) trilha(qual); }, 15000); });   /* sem internet: a música atual continua */
      return;
    }
    if (!trilhas[qual].pronta) return;
    var t = ctx.currentTime, x = trilhas[qual], velha = trilhas[atual];
    if (velha && velha.g) { velha.g.gain.setTargetAtTime(0, t, 1.2); velha.f.stop(t + 7); }
    x.f = ctx.createBufferSource(); x.f.buffer = x.buf; x.f.loop = true; x.f.loopStart = SOBRA; x.f.loopEnd = SOBRA + DUR[qual];
    x.g = ctx.createGain(); x.g.gain.value = 0; x.g.gain.setTargetAtTime(1, t, 1.2); x.f.connect(x.g); x.g.connect(gMus); x.f.start(t, SOBRA); atual = qual;
  }

  /* Inventa a fala: devolve [{t, d, b}] = começo, duração e desenho da boca (0 fechada a 3 redonda). */
  function silabas(txt, ritmo) {
    var n = Math.max(5, Math.min(26, Math.round(txt.length / 5))), l = [], t = 0.05, resta = 0;
    for (var i = 0; i < n; i++) {
      if (!resta) { resta = 1 + Math.floor(Math.random() * 3.4); if (i) t += (Math.random() < 0.22 ? 0.26 : 0.07) / ritmo; }
      var v = VS[Math.floor(Math.random() * VS.length)], d = (0.12 + Math.random() * 0.07) / ritmo * (resta === 1 ? 1.3 : 1);
      l.push({ t: t, d: d, v: v, b: VOGAL[v][3], c: "ptkbdgmnlsrv"[Math.floor(Math.random() * 12)], forte: resta === 1 }); t += d; resta--;
    }
    return l;
  }
  function calar() { vozes.forEach(function (v) { try { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); v.fontes.forEach(function (f) { f.stop(ctx.currentTime + 0.15); }); } catch (e) {} }); vozes = []; if (ctx) { gMus.gain.cancelScheduledValues(ctx.currentTime); aplicar(); } }
  function falar(quem, txt) {
    var q = GENTE[quem] || GENTE.salomao, l = silabas(txt, q[2]), fim = l[l.length - 1].t + l[l.length - 1].d;
    calar();
    if (!ctx || ctx.state !== "running" || cfg.mudo || !cfg.voz) return { silabas: l, fim: fim };
    var t0 = ctx.currentTime + 0.12, g = ctx.createGain(), osc = ctx.createOscillator(), osc2 = ctx.createOscillator(), ar = ctx.createBufferSource(), gAr = ctx.createGain(), fAr = ctx.createBiquadFilter(), corpo = ctx.createGain();
    var F = [0, 1, 2].map(function (i) { var f = ctx.createBiquadFilter(), a = ctx.createGain(); f.type = "bandpass"; f.Q.value = [3.5, 6, 7][i]; a.gain.value = [1, 0.55, 0.22][i]; corpo.connect(f); f.connect(a); a.connect(g); return f; });
    var grave = ctx.createBiquadFilter(), gr = ctx.createGain(); grave.type = "lowpass"; grave.frequency.value = 620; gr.gain.value = 0.5; corpo.connect(grave); grave.connect(gr); gr.connect(g);
    /* onda mais macia que a serrilhada, com um leve tremor na altura, como numa voz de gente */
    if (!falar.onda) { var re = new Float32Array(24), im = new Float32Array(24); for (var h = 1; h < 24; h++) im[h] = 1 / Math.pow(h, 1.55); falar.onda = ctx.createPeriodicWave(re, im); }
    osc.setPeriodicWave(falar.onda); osc2.type = "sine"; osc.connect(corpo); osc2.connect(corpo); corpo.gain.value = 0;
    var tremor = ctx.createOscillator(), quanto = ctx.createGain(); tremor.frequency.value = 5.3; quanto.gain.value = q[0] * 0.018; tremor.connect(quanto); quanto.connect(osc.frequency); quanto.connect(osc2.frequency);
    if (!falar.ruido) { var b = falar.ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), x = b.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    ar.buffer = falar.ruido; ar.loop = true; fAr.type = "bandpass"; fAr.Q.value = 0.9; gAr.gain.value = 0; ar.connect(fAr); fAr.connect(gAr); gAr.connect(g);
    var pergunta = /\?\s*$/.test(txt);
    l.forEach(function (s, i) {
      var t = t0 + s.t, k = i / l.length, V = VOGAL[s.v];
      var alt = q[0] * (1.12 - 0.2 * k + (s.forte ? 0.1 : 0) + (Math.random() - 0.5) * 0.16 + (pergunta && k > 0.75 ? 0.5 * (k - 0.7) * 3 : 0));
      [osc, osc2].forEach(function (o) { o.frequency.setTargetAtTime(alt, t, 0.025); o.frequency.setTargetAtTime(alt * (pergunta && i === l.length - 1 ? 1.25 : 0.94), t + s.d * 0.5, 0.05); });
      F.forEach(function (f, j) { f.frequency.setTargetAtTime(V[j] * q[1] * ("mnl".indexOf(s.c) >= 0 ? 0.7 : 1), t - 0.02, 0.012); f.frequency.setTargetAtTime(V[j] * q[1], t + 0.035, 0.02); });
      corpo.gain.setTargetAtTime("mnlrv".indexOf(s.c) >= 0 ? 0.35 : 0.0001, t - 0.03, 0.01); corpo.gain.setTargetAtTime(s.forte ? 1 : 0.75, t + 0.025, 0.014); corpo.gain.setTargetAtTime(0.0001, t + s.d * 0.82, 0.022);
      var chia = "sv".indexOf(s.c) >= 0, estala = "ptkbdg".indexOf(s.c) >= 0;
      if (chia || estala) { fAr.frequency.setValueAtTime(s.c === "s" ? 5200 : "td".indexOf(s.c) >= 0 ? 3600 : s.c === "k" || s.c === "g" ? 1900 : 1100, t - 0.03); gAr.gain.setTargetAtTime(chia ? 0.07 : 0.12, t - (chia ? 0.04 : 0.008), 0.006); }
      gAr.gain.setTargetAtTime(q[3] * 0.09, t + 0.022, 0.012); gAr.gain.setTargetAtTime(0, t + s.d * 0.8, 0.02);
    });
    g.gain.value = 0.9; var macio = ctx.createBiquadFilter(); macio.type = "lowpass"; macio.frequency.value = 4200; g.connect(macio); macio.connect(gVoz);
    [osc, osc2, ar, tremor].forEach(function (f) { f.start(t0 - 0.05); f.stop(t0 + fim + 0.4); });
    vozes.push({ g: g, fontes: [osc, osc2, ar, tremor] });
    gMus.gain.setTargetAtTime(cfg.musica * 0.75 * 0.45, t0, 0.15); gMus.gain.setTargetAtTime(cfg.musica * 0.75, t0 + fim, 0.6);   /* a música abaixa enquanto alguém fala */
    return { silabas: l, fim: fim };
  }

  /* Efeitos: notas curtas. [frequência, começo, duração, volume, tipo] */
  var NOTAS = {
    toque: [[520, 0, 0.05, 0.12, "triangle"]], moeda: [[1318, 0, 0.09, 0.2, "triangle"], [1760, 0.07, 0.28, 0.2, "triangle"]], gente: [[523, 0, 0.12, 0.2, "sine"], [659, 0.09, 0.12, 0.2, "sine"], [784, 0.18, 0.28, 0.22, "sine"]],
    melhoria: [[392, 0, 0.14, 0.2, "triangle"], [523, 0.1, 0.14, 0.2, "triangle"], [659, 0.2, 0.14, 0.2, "triangle"], [1046, 0.3, 0.5, 0.22, "triangle"]], certo: [[659, 0, 0.1, 0.2, "sine"], [988, 0.1, 0.3, 0.2, "sine"]],
    errado: [[262, 0, 0.16, 0.2, "triangle"], [208, 0.14, 0.3, 0.2, "triangle"]], manha: [[587, 0, 0.3, 0.13, "sine"], [740, 0.18, 0.3, 0.13, "sine"], [880, 0.36, 0.3, 0.13, "sine"], [1175, 0.54, 0.7, 0.13, "sine"]], noite: [[587, 0, 0.4, 0.12, "sine"], [494, 0.3, 0.4, 0.12, "sine"], [392, 0.6, 0.8, 0.12, "sine"]],
    cheio: [[330, 0, 0.14, 0.18, "triangle"], [330, 0.2, 0.2, 0.18, "triangle"]]
  };
  function efeito(n) {
    if (!ctx || ctx.state !== "running" || cfg.mudo || !cfg.efeito || !NOTAS[n]) return;
    notas(NOTAS[n]);
  }
  function notas(l) {
    l.forEach(function (x) { var t = ctx.currentTime + 0.01 + x[1], o = ctx.createOscillator(), g = ctx.createGain(); o.type = x[4]; o.frequency.value = x[0]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(x[3], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0005, t + x[2]); o.connect(g); g.connect(gEfe); o.start(t); o.stop(t + x[2] + 0.02); });
  }
  /* Festa ao ganhar carta: cresce com a raridade. Comum é um estalo; mítica é fanfarra com tambor. */
  function premio(raridade) {
    if (!ctx || ctx.state !== "running" || cfg.mudo || !cfg.efeito) return;
    var n = { comum: 1, rara: 2, epica: 3, lendaria: 4, mitica: 5 }[raridade] || 1, l = [], k = 0.13 + n * 0.022, passo = 0.13;
    [523, 659, 784, 1046, 1318].slice(0, 2 + n).forEach(function (f, i) { l.push([f, i * 0.09, 0.3 + n * 0.08, k, "triangle"]); });
    if (n >= 3) [523, 659, 784].forEach(function (f) { l.push([f, 0.55, 1.1 + n * 0.2, k * 0.7, "triangle"]); });
    if (n >= 4) [[392, 494, 587], [440, 554, 659], [523, 659, 784, 1046]].forEach(function (a, i) { a.forEach(function (f) { l.push([f, 1.3 + i * 0.5, i === 2 ? 2.2 : 0.55, k * 0.62, "sawtooth"], [f / 2, 1.3 + i * 0.5, i === 2 ? 2.2 : 0.5, k * 0.6, "triangle"]); }); });
    if (n === 5) {
      [784, 784, 784, 1046, 988, 1046, 1318, 1568].forEach(function (f, i) { l.push([f, 2.9 + [0, 1, 2, 3, 5, 6, 7, 9][i] * passo, i === 7 ? 2 : 0.26, k, "triangle"], [f / 2, 2.9 + [0, 1, 2, 3, 5, 6, 7, 9][i] * passo, i === 7 ? 2 : 0.24, k * 0.6, "sawtooth"]); });
      [262, 330, 392, 523].forEach(function (f) { l.push([f, 4.07, 2.4, k * 0.6, "sawtooth"]); });
    }
    notas(l);
    if (n >= 4) for (var i = 0; i < (n === 5 ? 12 : 5); i++) tambor(i * 0.42, n === 5 ? 0.6 : 0.4);
    gMus.gain.setTargetAtTime(cfg.musica * 0.12, ctx.currentTime, 0.1); gMus.gain.setTargetAtTime(cfg.musica * 0.75, ctx.currentTime + 1 + n * 1.1, 0.8);
  }
  function toca_() { return ctx && ctx.state === "running" && !cfg.mudo && cfg.efeito; }
  function tambor(em, forca) { var t = ctx.currentTime + 0.02 + em, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.2); g.gain.setValueAtTime(forca, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.34); o.connect(g); g.connect(gEfe); o.start(t); o.stop(t + 0.36); }
  ["pointerdown", "pointerup", "touchend", "click", "keydown"].forEach(function (e) { document.addEventListener(e, ligar, { passive: true, capture: true }); });
  document.addEventListener("visibilitychange", function () { if (!ctx) return; if (document.hidden) ctx.suspend(); else { ctx.resume(); if (ponte) ponte.play().catch(function () {}); } });
  return { testar: testar, relato: relato, guardaModo: guardaModo, ajustar: function (c) { Object.keys(c).forEach(function (k) { cfg[k] = c[k]; }); aplicar(); }, cfg: cfg, trilha: trilha, falar: falar, calar: calar, efeito: efeito, premio: premio, notas: function (l) { if (toca_()) notas(l); }, tambor: function (em, forca) { if (toca_()) tambor(em, forca); }, pausar: function (sim) { if (pausada !== sim) { pausada = sim; aplicar(); } }, estado: function () { return { ctx: ctx && ctx.state, atual: atual, ctxObj: ctx, saida: gVoz, musica: gMus }; } };
})();
